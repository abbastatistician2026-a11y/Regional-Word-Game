// Shared UI helpers used by the app shell and every game.
export const $ = (id) => document.getElementById(id);

const storeListeners = [];
/** Get told whenever a saved key changes (used by cloud sync). */
export const onStoreChange = (fn) => storeListeners.push(fn);
const changed = (key) => storeListeners.forEach((fn) => fn(key));

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      changed(key);
    } catch { /* storage full or blocked: the game still works for this visit */ }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
      changed(key);
    } catch { /* ignore */ }
  },
};

let toastTimer = null;
export function toast(msg, ms = 1800) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** One word with its pronunciation guide, meaning and a speak button. */
export function wordRow(e) {
  const roman = e.roman ? `<span class="r">${esc(e.roman)}</span>` : '';
  const gloss = e.gloss ? `<div class="g">${esc(e.gloss)}</div>` : '';
  const say = `<button class="say-btn small" data-say="${esc(e.word)}" data-lang="${e.lang}" aria-label="Hear ${esc(e.word)}"><svg><use href="#i-speaker"/></svg></button>`;
  return `<div class="learn-row"><div><span class="w" style='font-family:${e.font}' dir="${e.dir}">${esc(e.word)}</span>${roman}</div>${gloss}${say}</div>`;
}

export function statCells(items) {
  return `<div class="stat-row">${items.map(([v, l]) => `<div><b>${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
}

export function showHelp(title, html) {
  $('help-title').textContent = title;
  $('help-body').innerHTML = html;
  $('dlg-help').showModal();
}

export function showStats(html) {
  $('stats-body').innerHTML = html;
  $('dlg-stats').showModal();
}

export function showList(title, html) {
  $('list-title').textContent = title;
  $('list-body').innerHTML = html;
  $('dlg-list').showModal();
}

let countdownTimer = null;
let current = null;

/**
 * opts: { title, answer, answerDir, answerFont, gloss, notes[], stats[[v,l]], shareText(), nextLabel, onNext, countdown }
 */
export function showResult(opts) {
  hideNextBar();
  current = opts;
  $('result-title').textContent = opts.title;
  const ans = $('result-answer');
  ans.hidden = !opts.answer;
  ans.textContent = opts.answer || '';
  ans.dir = opts.answerDir || 'ltr';
  ans.style.fontFamily = opts.answerFont || '';
  $('result-gloss').textContent = opts.gloss ? `“${opts.gloss}”` : '';
  $('result-roman').textContent = opts.roman || '';
  const say = $('result-say');
  say.hidden = !opts.say;
  if (opts.say) {
    say.dataset.say = opts.answer;
    say.dataset.lang = opts.say;
  }
  const list = $('result-words');
  list.hidden = !(opts.words && opts.words.length);
  list.innerHTML = opts.words ? opts.words.map(wordRow).join('') : '';
  const badge = $('result-badge');
  badge.hidden = !(opts.notes && opts.notes.length);
  badge.textContent = (opts.notes || []).join('\n');
  $('result-stats').outerHTML = statCells(opts.stats || []).replace('class="stat-row"', 'class="stat-row" id="result-stats"');
  $('btn-next').textContent = opts.nextLabel || 'Next level ▶';
  const cd = $('result-countdown');
  clearInterval(countdownTimer);
  cd.hidden = !opts.countdown;
  if (opts.countdown) {
    const tick = () => { cd.textContent = `Next daily word in ${timeToMidnight()}`; };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }
  $('dlg-result').showModal();
}

// If the win card is closed without pressing Next, a quiet "Next level" button stays at the
// bottom of the game, so the player is never stuck on a finished puzzle.
let nextBar = null;
export function hideNextBar() { if (nextBar) nextBar.hidden = true; }
function showNextBar(opts) {
  if (!nextBar) {
    nextBar = document.createElement('button');
    nextBar.className = 'primary next-bar';
    nextBar.id = 'next-bar';
    nextBar.addEventListener('click', () => {
      const o = nextBar.opts;
      hideNextBar();
      if (o && o.onNext) o.onNext();
    });
    document.body.appendChild(nextBar);
  }
  nextBar.opts = opts;
  nextBar.textContent = opts.nextLabel || 'Next level ▶';
  nextBar.hidden = false;
}

export function bindResultDialog() {
  let pressedNext = false;
  $('dlg-result').addEventListener('close', () => {
    clearInterval(countdownTimer);
    if (!pressedNext && current && current.onNext) showNextBar(current);
    pressedNext = false;
  });
  $('dlg-result').addEventListener('cancel', () => { pressedNext = false; });
  window.addEventListener('hashchange', hideNextBar);
  $('btn-share').addEventListener('click', () => current && share(current.shareText()));
  $('btn-whatsapp').addEventListener('click', () => {
    if (current) window.open(`https://wa.me/?text=${encodeURIComponent(current.shareText())}`, '_blank', 'noopener');
  });
  $('btn-next').addEventListener('click', () => {
    pressedNext = true;
    hideNextBar();
    $('dlg-result').close();
    if (current && current.onNext) current.onNext();
  });
}

async function share(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied! Paste it in any chat.');
  } catch {
    toast('Could not copy. Try the WhatsApp button.');
  }
}

export function timeToMidnight() {
  const now = new Date();
  const mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  const s = Math.floor((mid - now) / 1000);
  const p = (x) => String(x).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

export function gameUrl(langId) {
  const url = new URL(location.href);
  url.search = `?lang=${langId}`;
  url.hash = '';
  return url.toString();
}

/**
 * Each difficulty is its own track of levels with its own progress and hints.
 * Medium keeps the original key, so existing progress carries over.
 */
export function progressKey(langId, game, diff = getDifficulty()) {
  return diff === 'medium' ? `rwg:${langId}:${game}:progress` : `rwg:${langId}:${game}:${diff}:progress`;
}

/** Simple per-game progress for level-based games (search, connect, memory). */
export function levelProgress(langId, game, diff = getDifficulty()) {
  const key = progressKey(langId, game, diff);
  const p = { level: 1, hints: 3, completed: 0, found: [], revealed: [], bonus: [], ...store.get(key, {}) };
  p.save = () => {
    const { save, ...data } = p;
    store.set(key, data);
  };
  return p;
}

/**
 * A stand-in progress object for replaying an earlier level: the real level never moves back,
 * and hints spent during the replay still count.
 */
export function replayProgress(real, level) {
  const t = { ...real, level, found: [], revealed: [], bonus: [], replay: true };
  t.save = () => { real.hints = t.hints; real.save(); };
  return t;
}

/** Win card for a replayed level: back to the player's own level. */
export function finishReplay({ level, words, notes = [], onBack, delay = 700 }) {
  setTimeout(() => showResult({
    title: `Level ${level} done again!`,
    notes,
    words,
    stats: [],
    shareText: () => `Word Games India · I replayed level ${level}`,
    nextLabel: 'Back to my level ▶',
    onNext: onBack,
  }), delay);
}

// ---------------- Difficulty ----------------
export const DIFFS = ['easy', 'medium', 'hard'];
const DIFF_LABEL = { easy: '🌱 Easy', medium: '⚖️ Medium', hard: '🔥 Hard' };

export function getDifficulty() {
  const s = store.get('rwg:settings', {});
  return DIFFS.includes(s.difficulty) ? s.difficulty : 'medium';
}

/** A chip in a game's top bar: shows the difficulty, tap to switch, calls onChange(newDiff). */
const chipPainters = [];
/** Redraw every difficulty chip (after the difficulty was changed somewhere else). */
export function repaintDifficulty() { chipPainters.forEach((f) => f()); }
export function setDifficulty(d) {
  if (!DIFFS.includes(d)) return;
  store.set('rwg:settings', { ...store.get('rwg:settings', {}), difficulty: d });
  repaintDifficulty();
}

export function bindDifficultyChip(el, onChange) {
  const paint = () => { el.textContent = DIFF_LABEL[getDifficulty()]; };
  chipPainters.push(paint);
  paint();
  el.addEventListener('click', () => {
    const s = store.get('rwg:settings', {});
    const next = DIFFS[(DIFFS.indexOf(getDifficulty()) + 1) % DIFFS.length];
    store.set('rwg:settings', { ...s, difficulty: next });
    paint();
    hideNextBar();
    toast(`${DIFF_LABEL[next]} levels`, 1200);
    onChange(next);
  });
  return paint;
}

// ---------------- Short how-to-play cards ----------------
/** lines: [[emoji, short text], ...] — three lines at most. */
export function quickHelp(title, lines) {
  showHelp(title, `<div class="qh">${lines.map(([e, t]) => `<div class="qh-row"><span class="qh-e">${e}</span><span>${t}</span></div>`).join('')}</div>`);
}

// ---------------- Vibration ----------------
export function haptic(kind) {
  if (store.get('rwg:settings', {}).sounds === false || !navigator.vibrate) return;
  try { navigator.vibrate(kind === 'wrong' ? [25, 40, 25] : 12); } catch { /* not supported */ }
}

// ---------------- Coach marks (tour and tutorial tips) ----------------
/** steps: [{ el: Element|selector|null, text }]. Resolves when finished or skipped. */
export function coach(steps) {
  return new Promise((resolve) => {
    const box = $('coach');
    let i = 0;
    const end = () => {
      box.hidden = true;
      window.removeEventListener('resize', show);
      resolve();
    };
    const show = () => {
      const st = steps[i];
      if (!st) return end();
      const el = typeof st.el === 'string' ? document.querySelector(st.el) : st.el;
      const hole = $('coach-hole');
      const tip = $('coach-tip');
      $('coach-text').textContent = st.text;
      $('coach-next').textContent = i === steps.length - 1 ? 'Got it' : 'Next';
      box.hidden = false;
      if (el && el.offsetParent !== null) {
        const r = el.getBoundingClientRect();
        const pad = 6;
        Object.assign(hole.style, { display: 'block', left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
        const below = r.bottom + 140 < window.innerHeight;
        tip.style.top = below ? `${r.bottom + 16}px` : 'auto';
        tip.style.bottom = below ? 'auto' : `${window.innerHeight - r.top + 16}px`;
      } else {
        hole.style.display = 'none';
        tip.style.top = '40%';
        tip.style.bottom = 'auto';
      }
    };
    $('coach-next').onclick = () => { i++; show(); };
    $('coach-skip').onclick = end;
    window.addEventListener('resize', show);
    show();
  });
}

/** Show a game's first-time tips once. */
// Tutorials are shown once per game, whatever the language. They are kept under their own
// key so that saving other settings can never bring them back.
const TUT_KEY = 'rwg:tutorials';
export function tutorialSeen(id) {
  const t = store.get(TUT_KEY, null);
  if (t) return !!t[id];
  return !!(store.get('rwg:settings', {}).tips || {})[id]; // older saves
}
export function markTutorial(id) {
  const legacy = store.get('rwg:settings', {}).tips || {};
  store.set(TUT_KEY, { ...legacy, ...store.get(TUT_KEY, {}), [id]: true });
}

export function tipsOnce(id, steps) {
  if (tutorialSeen(id)) return Promise.resolve();
  markTutorial(id);
  return new Promise((r) => setTimeout(() => coach(steps).then(r), 450));
}
