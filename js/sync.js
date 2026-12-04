// Cloud sync engine. It does not know about Firebase: it talks to an "adapter"
// (see js/firebase-adapter.js, or a fake one in tests) with this shape:
//
//   adapter.onUser(cb)          cb(user | null) whenever sign-in state changes
//   adapter.signIn()            starts Google sign-in
//   adapter.sendEmailCode(email), adapter.verifyEmailCode(email, code)   6-digit email code
//   adapter.signOut()
//   adapter.load(uid)           -> { data: {key: value}, times: {key: ms} } | null
//   adapter.save(uid, doc)      writes the whole document
//   adapter.watch(uid, cb)      cb(doc) when another device changes it; returns unsubscribe
//   adapter.remove(uid)         deletes the user's cloud data (and account if possible)
//
// Every saved game key (prefix "rwg:") is synced. Each key carries the time it was
// last changed, and the newer copy wins when two devices disagree.

export const PREFIX = 'rwg:';
const META = 'rwg-sync:times';
const PUSH_DELAY = 2000;

/** Merge two docs key by key: the newer change wins. Returns { data, times }. */
export function mergeDocs(a, b) {
  const data = { ...a.data };
  const times = { ...a.times };
  for (const [k, t] of Object.entries(b.times)) {
    if (!(k in times) || t > times[k]) {
      times[k] = t;
      if (b.data[k] === undefined) delete data[k];
      else data[k] = b.data[k];
    }
  }
  return { data, times };
}

/** Short summary of progress in a doc, for the "which progress to keep?" question. */
export function summarize(doc) {
  let best = 0;
  let levels = 0;
  for (const [k, v] of Object.entries(doc.data)) {
    if (v === undefined) continue;
    let val;
    try { val = JSON.parse(v); } catch { continue; }
    if (k === 'rwg:streaks' && val && val.overall) best = Math.max(best, val.overall.best || 0);
    if (/^rwg:[a-z]+:(guess|search|connect|memory|lantern):((easy|hard):)?progress$/.test(k) && val && val.level) levels += val.level - 1;
  }
  return { levels, bestStreak: best };
}

const hasProgress = (doc) => {
  const s = summarize(doc);
  return s.levels > 0 || s.bestStreak > 0;
};

export function createSync({ adapter, storage = globalThis.localStorage, now = () => Date.now(), onChange = () => {}, onStatus = () => {}, askConflict }) {
  let user = null;
  let timer = null;
  let unwatch = null;
  let applying = false;
  let lastSynced = null;

  const readTimes = () => {
    try { return JSON.parse(storage.getItem(META) || '{}'); } catch { return {}; }
  };
  const writeTimes = (t) => storage.setItem(META, JSON.stringify(t));

  function localDoc() {
    const data = {};
    const times = readTimes();
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(PREFIX)) {
        data[k] = storage.getItem(k);
        if (!(k in times)) times[k] = 0; // existed before sync was set up
      }
    }
    for (const k of Object.keys(times)) if (!(k in data)) data[k] = undefined;
    return { data, times };
  }

  /** Write a doc into local storage. Returns true if anything changed. */
  function applyLocal(doc) {
    applying = true;
    let changed = false;
    try {
      for (const [k, v] of Object.entries(doc.data)) {
        if (!k.startsWith(PREFIX)) continue;
        if (v === undefined || v === null) {
          if (storage.getItem(k) !== null) { storage.removeItem(k); changed = true; }
        } else if (storage.getItem(k) !== v) {
          storage.setItem(k, v);
          changed = true;
        }
      }
      writeTimes({ ...readTimes(), ...doc.times });
    } finally {
      applying = false;
    }
    return changed;
  }

  const cloudSafe = (doc) => {
    // Firestore cannot store undefined: deleted keys are stored as null.
    const data = {};
    for (const [k, v] of Object.entries(doc.data)) data[k] = v === undefined ? null : v;
    return { data, times: doc.times };
  };
  const fromCloud = (doc) => {
    if (!doc) return null;
    const data = {};
    for (const [k, v] of Object.entries(doc.data || {})) data[k] = v === null ? undefined : v;
    return { data, times: doc.times || {} };
  };

  async function push() {
    clearTimeout(timer);
    timer = null;
    if (!user) return;
    onStatus('saving');
    try {
      const remote = fromCloud(await adapter.load(user.uid)) || { data: {}, times: {} };
      const merged = mergeDocs(remote, localDoc());
      if (applyLocal(merged)) onChange();
      await adapter.save(user.uid, cloudSafe(merged));
      lastSynced = now();
      onStatus('saved');
    } catch (e) {
      onStatus('error', e);
    }
  }

  /** Call whenever a game key changes locally. */
  function touched(key) {
    if (applying || !key.startsWith(PREFIX)) return;
    const times = readTimes();
    times[key] = now();
    writeTimes(times);
    if (user) {
      clearTimeout(timer);
      timer = setTimeout(push, PUSH_DELAY);
      onStatus('pending');
    }
  }

  async function connect(u) {
    user = u;
    onStatus('saving');
    try {
      const remote = fromCloud(await adapter.load(u.uid));
      const local = localDoc();
      let result;
      if (!remote || !Object.keys(remote.times).length) {
        result = local; // first sign-in ever: upload this phone's progress
      } else if (hasProgress(local) && hasProgress(remote) && !storage.getItem(`rwg-sync:linked:${u.uid}`) && askConflict) {
        // Both this phone and the account have progress, and this phone was never linked: ask.
        const choice = await askConflict({ local: summarize(local), cloud: summarize(remote) });
        // Stamp the chosen copy newer than anything in the cloud, even if this phone's clock is behind.
        const stamp = Math.max(now(), ...Object.values(remote.times), ...Object.values(local.times)) + 1;
        const keys = new Set([...Object.keys(local.data), ...Object.keys(remote.data)]);
        const keep = choice === 'local' ? local : remote;
        result = { data: {}, times: {} };
        for (const k of keys) {
          result.data[k] = keep.data[k];
          result.times[k] = stamp;
        }
      } else {
        result = mergeDocs(remote, local);
      }
      storage.setItem(`rwg-sync:linked:${u.uid}`, '1');
      const changed = applyLocal(result);
      await adapter.save(u.uid, cloudSafe(result));
      lastSynced = now();
      onStatus('saved');
      if (changed) onChange();
      if (unwatch) unwatch();
      unwatch = adapter.watch(u.uid, (doc) => {
        const incoming = fromCloud(doc);
        if (!incoming) return;
        const merged = mergeDocs(localDoc(), incoming);
        if (applyLocal(merged)) {
          lastSynced = now();
          onChange();
        }
      });
    } catch (e) {
      onStatus('error', e);
    }
  }

  function disconnect() {
    user = null;
    clearTimeout(timer);
    if (unwatch) unwatch();
    unwatch = null;
    onStatus('signed-out');
  }

  return {
    start() {
      adapter.onUser((u) => (u ? connect(u) : disconnect()));
    },
    touched,
    pushNow: push,
    get user() { return user; },
    get lastSynced() { return lastSynced; },
    signIn: () => adapter.signIn(),
    sendEmailCode: (email) => adapter.sendEmailCode(email),
    verifyEmailCode: (email, code) => adapter.verifyEmailCode(email, code),
    async signOut() {
      if (timer) await push();
      await adapter.signOut();
    },
    async deleteCloud() {
      if (!user) return;
      const uid = user.uid;
      clearTimeout(timer);
      if (unwatch) unwatch();
      unwatch = null;
      await adapter.remove(uid);
      storage.removeItem(`rwg-sync:linked:${uid}`);
    },
  };
}
