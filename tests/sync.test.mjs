import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSync, mergeDocs } from '../js/sync.js';

// Minimal localStorage stand-in.
class MemStorage {
  constructor() { this.m = new Map(); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}

// In-memory "cloud" shared by several fake phones.
function fakeCloud() {
  const docs = new Map();
  const watchers = new Map();
  return {
    docs,
    adapterFor(user) {
      let userCb = null;
      return {
        onUser(cb) { userCb = cb; },
        signIn() { userCb(user); },
        signOut() { userCb(null); },
        async load(uid) { return docs.has(uid) ? structuredClone(docs.get(uid)) : null; },
        async save(uid, d) {
          docs.set(uid, structuredClone(d));
          for (const cb of watchers.get(uid) || []) cb(structuredClone(d));
        },
        watch(uid, cb) {
          const list = watchers.get(uid) || [];
          list.push(cb);
          watchers.set(uid, list);
          return () => list.splice(list.indexOf(cb), 1);
        },
        async remove(uid) { docs.delete(uid); userCb(null); },
      };
    },
  };
}

const tick = () => new Promise((r) => setTimeout(r, 0));
const progress = (level) => JSON.stringify({ level, hints: 3 });

function phone(cloud, user, opts = {}) {
  const storage = new MemStorage();
  let clock = opts.start || 1000;
  const sync = createSync({
    adapter: cloud.adapterFor(user),
    storage,
    now: () => clock++,
    askConflict: opts.askConflict,
  });
  const set = (k, v) => { storage.setItem(k, v); sync.touched(k); };
  sync.start();
  return { storage, sync, set };
}

const user = { uid: 'u1', name: 'Test' };

test('mergeDocs keeps the newer copy of each key', () => {
  const a = { data: { x: '1', y: '1' }, times: { x: 5, y: 1 } };
  const b = { data: { x: '2', y: '2' }, times: { x: 3, y: 9 } };
  assert.deepEqual(mergeDocs(a, b).data, { x: '1', y: '2' });
});

test('first sign-in uploads this phone, a new phone downloads it', async () => {
  const cloud = fakeCloud();
  const a = phone(cloud, user);
  a.set('rwg:kn:guess:progress', progress(12));
  a.storage.setItem('unrelated', 'x');
  await a.sync.signIn();
  await tick();
  assert.equal(JSON.parse(cloud.docs.get('u1').data['rwg:kn:guess:progress']).level, 12);
  assert.ok(!('unrelated' in cloud.docs.get('u1').data), 'only game keys are synced');

  const b = phone(cloud, user, { start: 5000 });
  await b.sync.signIn();
  await tick();
  assert.equal(JSON.parse(b.storage.getItem('rwg:kn:guess:progress')).level, 12);
});

test('changes reach other signed-in phones', async () => {
  const cloud = fakeCloud();
  const a = phone(cloud, user);
  const b = phone(cloud, user, { start: 2000 });
  await a.sync.signIn();
  await b.sync.signIn();
  await tick();
  b.set('rwg:en:search:progress', progress(7));
  await b.sync.pushNow();
  await tick();
  assert.equal(JSON.parse(a.storage.getItem('rwg:en:search:progress')).level, 7);
});

test('asks which progress to keep when both have progress', async () => {
  const cloud = fakeCloud();
  const a = phone(cloud, user);
  a.set('rwg:kn:guess:progress', progress(30));
  await a.sync.signIn();
  await tick();

  let asked = null;
  const b = phone(cloud, user, { start: 9000, askConflict: async (info) => { asked = info; return 'cloud'; } });
  b.set('rwg:kn:guess:progress', progress(3));
  b.set('rwg:ta:guess:progress', progress(2));
  await b.sync.signIn();
  await tick();
  assert.deepEqual(asked, { local: { levels: 3, bestStreak: 0 }, cloud: { levels: 29, bestStreak: 0 } });
  assert.equal(JSON.parse(b.storage.getItem('rwg:kn:guess:progress')).level, 30);
  assert.equal(b.storage.getItem('rwg:ta:guess:progress'), null, 'phone-only progress dropped when cloud chosen');
});

test('choosing this phone replaces the cloud copy', async () => {
  const cloud = fakeCloud();
  const a = phone(cloud, user);
  a.set('rwg:kn:guess:progress', progress(30));
  await a.sync.signIn();
  await tick();
  const b = phone(cloud, user, { start: 1, askConflict: async () => 'local' });
  b.set('rwg:kn:guess:progress', progress(5));
  await b.sync.signIn();
  await tick();
  assert.equal(JSON.parse(cloud.docs.get('u1').data['rwg:kn:guess:progress']).level, 5);
  assert.equal(JSON.parse(a.storage.getItem('rwg:kn:guess:progress')).level, 5, 'other phone follows');
});

test('delete removes the cloud copy and signs out', async () => {
  const cloud = fakeCloud();
  const a = phone(cloud, user);
  a.set('rwg:kn:guess:progress', progress(4));
  await a.sync.signIn();
  await tick();
  await a.sync.deleteCloud();
  assert.equal(cloud.docs.has('u1'), false);
  assert.equal(a.sync.user, null);
  assert.equal(JSON.parse(a.storage.getItem('rwg:kn:guess:progress')).level, 4, 'phone keeps its progress');
});
