import {
  createScript, evaluate, keyStates, buildWordList, tierFor, pickWord, dailyEntry, dailyNumber,
  localDateKey, shareGrid, BADGES, CORRECT,
} from './engine.js';
import kn from './lang/kn.js';
import ta from './lang/ta.js';
import ur from './lang/ur.js';

const LANGS = { kn, ta, ur };
const HINTS_START = 3;
const WINS_PER_HINT = 3;
const DAILY_HINT_REWARD = 2;
const FLIP_MS = 250;

const $ = (id) => document.getElementById(id);
const S = {
  settings: {},
  cfg: null,
  script: null,
  entries: [],
  progress: null,
  game: null,
  mode: 'level',
  panel: 'main',
  busy: false,
};

// ---------- storage ----------
const store = {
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
    } catch { /* storage full or blocked: game still works for this visit */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};
const progressKey = () => `rwg:${S.cfg.id}:progress`;
const gameKey = (mode) => `rwg:${S.cfg.id}:game:${mode}`;

function freshProgress() {
  return {
    level: 1,
    used: [],
    hints: HINTS_START,
    badges: [],
    stats: { played: 0, won: 0, streak: 0, best: 0, dist: {} },
  };
}
const saveProgress = () => store.set(progressKey(), S.progress);
const saveGame = () => store.set(gameKey(S.game.mode), S.game);
const saveSettings = () => store.set('rwg:settings', S.settings);

// ---------- setup ----------
function init() {
  S.settings = store.get('rwg:settings', { lang: null, dark: null, contrast: false, seenHelp: false });
  const urlLang = new URLSearchParams(location.search).get('lang');
  if (urlLang && LANGS[urlLang]) S.settings.lang = urlLang;
  applyTheme();
  bindUi();
  buildLangButtons();
  if (S.settings.lang && LANGS[S.settings.lang]) {
    loadLanguage(S.settings.lang);
  } else {
    $('dlg-lang').showModal();
  }
  window.addEventListener('resize', sizeBoard);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

function applyTheme() {
  const dark = S.settings.dark ?? window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('contrast', !!S.settings.contrast);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#121213' : '#ffffff';
  $('set-dark').checked = dark;
  $('set-contrast').checked = !!S.settings.contrast;
}

function buildLangButtons() {
  const make = (container, withEnglish) => {
    container.innerHTML = '';
    for (const cfg of Object.values(LANGS)) {
      const b = document.createElement('button');
      b.dataset.lang = cfg.id;
      b.style.fontFamily = cfg.font;
      b.innerHTML = withEnglish ? `${cfg.nativeName}<small>${cfg.name}</small>` : cfg.nativeName;
      b.addEventListener('click', () => setLanguage(cfg.id));
      container.appendChild(b);
    }
  };
  make($('lang-buttons'), true);
  make($('settings-lang'), false);
}

function setLanguage(id) {
  S.settings.lang = id;
  saveSettings();
  const url = new URL(location.href);
  url.searchParams.set('lang', id);
  history.replaceState(null, '', url);
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  loadLanguage(id);
  if (!S.settings.seenHelp) {
    S.settings.seenHelp = true;
    saveSettings();
    openHelp();
  }
}

function loadLanguage(id) {
  const cfg = LANGS[id];
  S.cfg = cfg;
  S.script = createScript(cfg.script);
  S.entries = buildWordList(cfg, S.script);
  S.progress = { ...freshProgress(), ...store.get(progressKey(), {}) };
  S.panel = 'main';
  S.mode = 'level';
  document.documentElement.lang = id;
  document.documentElement.style.setProperty('--game-font', cfg.font);
  $('title').textContent = cfg.title;
  document.title = `${cfg.name} Word Game – ${cfg.title}`;
  $('board').dir = cfg.dir;
  $('keyboard').dir = cfg.dir;
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === id));
  startLevelGame();
}

// ---------- games ----------
function newGame(entry, tries, mode, extra = {}) {
  return {
    mode,
    word: entry.word,
    units: entry.units,
    cat: entry.cat,
    gloss: entry.gloss,
    tries,
    guesses: [],
    evals: [],
    current: '',
    revealed: [],
    over: false,
    won: false,
    ...extra,
  };
}

function startLevelGame(forceNew = false) {
  S.mode = 'level';
  const saved = store.get(gameKey('level'), null);
  if (!forceNew && saved && !saved.over && saved.level === S.progress.level) {
    S.game = saved;
  } else {
    const tier = tierFor(S.progress.level, S.cfg.tiers);
    const { entry, used } = pickWord(S.entries, tier, S.progress.used);
    S.progress.used = used;
    saveProgress();
    S.game = newGame(entry, tier.tries, 'level', { level: S.progress.level });
    saveGame();
  }
  renderAll();
}

function startDailyGame() {
  const date = localDateKey();
  const saved = store.get(gameKey('daily'), null);
  S.mode = 'daily';
  if (saved && saved.date === date) {
    S.game = saved;
  } else {
    const entry = dailyEntry(S.entries, S.cfg.dailyLengths, S.cfg.id);
    S.game = newGame(entry, 6, 'daily', { date, day: dailyNumber() });
    saveGame();
  }
  renderAll();
  if (S.game.over) showResult(false);
}

// ---------- rendering ----------
function renderAll() {
  renderInfo();
  renderBoard();
  renderKeyboard();
  sizeBoard();
}

function renderInfo() {
  const g = S.game;
  const cat = S.cfg.categories[g.cat];
  $('level-label').textContent = g.mode === 'daily' ? `Daily #${g.day}` : `Level ${g.level}`;
  $('category-label').textContent = cat ? `${cat.label} · ${cat.en}` : '';
  $('hint-count').textContent = S.progress.hints;
  $('btn-hint').disabled = !canHint();
  $('btn-daily').textContent = S.mode === 'daily' ? '🔢' : '📅';
  $('btn-daily').setAttribute('aria-label', S.mode === 'daily' ? 'Back to levels' : 'Daily bonus word');
}

function renderBoard() {
  const g = S.game;
  const board = $('board');
  board.innerHTML = '';
  const n = g.units.length;
  for (let r = 0; r < g.tries; r++) {
    const row = document.createElement('div');
    row.className = 'row';
    row.style.gridTemplateColumns = `repeat(${n}, var(--tile))`;
    for (let c = 0; c < n; c++) {
      const t = document.createElement('div');
      t.className = 'tile';
      row.appendChild(t);
    }
    board.appendChild(row);
  }
  g.guesses.forEach((_, r) => paintGuessRow(r, false));
  if (!g.over) paintCurrentRow();
}

function rowEl(r) {
  return $('board').children[r];
}

function paintGuessRow(r, animate) {
  const g = S.game;
  const units = S.script.segment(g.guesses[r]);
  const tiles = rowEl(r).children;
  units.forEach((u, i) => {
    const t = tiles[i];
    t.textContent = u;
    t.className = 'tile filled';
    const st = g.evals[r][i];
    t.setAttribute('aria-label', `${u} ${st}`);
    if (animate) {
      t.style.animationDelay = `${i * FLIP_MS}ms`;
      t.style.transitionDelay = `${i * FLIP_MS + FLIP_MS}ms`;
      void t.offsetWidth; // restart animation
      t.classList.add('reveal', st);
    } else {
      t.style.animationDelay = t.style.transitionDelay = '';
      t.classList.add(st);
    }
  });
}

function solvedPositions() {
  const g = S.game;
  const solved = new Set();
  g.evals.forEach((ev) => ev.forEach((s, i) => s === CORRECT && solved.add(i)));
  return solved;
}

function paintCurrentRow() {
  const g = S.game;
  const r = g.guesses.length;
  if (r >= g.tries) return;
  const units = S.script.segment(g.current);
  const tiles = rowEl(r).children;
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    t.style.animationDelay = t.style.transitionDelay = '';
    if (units[i]) {
      if (t.textContent !== units[i] || !t.classList.contains('filled')) t.className = 'tile filled';
      t.textContent = units[i];
    } else if (g.revealed.includes(i)) {
      t.className = 'tile ghost';
      t.textContent = g.units[i];
    } else {
      t.className = 'tile';
      t.textContent = '';
    }
  }
  updateKeyEnabled();
}

function sizeBoard() {
  if (!S.game) return;
  const wrap = $('board-wrap');
  const n = S.game.units.length;
  const rows = S.game.tries;
  const w = (wrap.clientWidth - 16 - (n - 1) * 5) / n;
  const h = (wrap.clientHeight - 8 - (rows - 1) * 5) / rows;
  const size = Math.max(28, Math.floor(Math.min(w, h, 66)));
  $('board').style.setProperty('--tile', `${size}px`);
}

function keyLabel(k) {
  if (k === 'ENTER') return 'Enter';
  if (k === 'BACK') return '⌫';
  if (k === 'ALT') return S.panel === 'main' ? S.cfg.keyboard.altLabel : S.cfg.keyboard.mainLabel;
  const kind = S.script.kind(k);
  return ['sign', 'virama', 'modifier', 'mark'].includes(kind) ? `◌${k}` : k;
}

function renderKeyboard() {
  const kb = $('keyboard');
  kb.innerHTML = '';
  const { top = [], main, alt } = S.cfg.keyboard;
  const rows = [...top.map((r) => ({ keys: r, signs: true })), ...(S.panel === 'alt' && alt ? alt : main).map((r) => ({ keys: r }))];
  const states = keyStates(
    S.game.guesses.map((w) => S.script.segment(w)), S.game.evals, S.game.units, S.script,
  );
  for (const row of rows) {
    const div = document.createElement('div');
    div.className = `kb-row${row.signs ? ' signs' : ''}`;
    for (const k of row.keys) {
      const b = document.createElement('button');
      b.className = 'key';
      b.dataset.key = k;
      b.textContent = keyLabel(k);
      if (['ENTER', 'BACK', 'ALT'].includes(k)) b.classList.add('wide');
      if (k === 'BACK') b.setAttribute('aria-label', 'Delete');
      if (states[k]) b.classList.add(states[k]);
      div.appendChild(b);
    }
    kb.appendChild(div);
  }
  updateKeyEnabled();
}

function updateKeyEnabled() {
  const g = S.game;
  const n = g.units.length;
  document.querySelectorAll('#keyboard .key').forEach((b) => {
    const k = b.dataset.key;
    if (['ENTER', 'BACK', 'ALT'].includes(k)) return;
    const kind = S.script.kind(k);
    if (['sign', 'virama', 'modifier', 'mark'].includes(kind)) {
      b.disabled = g.over || !S.script.canAppend(g.current, k, n);
    }
  });
}

// ---------- input ----------
function onKey(k) {
  const g = S.game;
  if (!g || g.over || S.busy) return;
  if (k === 'ALT') {
    S.panel = S.panel === 'main' ? 'alt' : 'main';
    renderKeyboard();
    return;
  }
  if (k === 'ENTER') return submit();
  if (k === 'BACK') {
    g.current = Array.from(g.current).slice(0, -1).join('');
  } else if (S.script.canAppend(g.current, k, g.units.length)) {
    g.current += k;
    // After a vowel at the start, switch back to consonants for convenience.
    if (S.panel === 'alt' && S.script.kind(k) === 'vowel') {
      S.panel = 'main';
      renderKeyboard();
    }
  } else {
    const kind = S.script.kind(k);
    if (kind === 'sign' || kind === 'virama') toast('Type a consonant first, then the vowel sign');
    else shakeRow();
    return;
  }
  paintCurrentRow();
  saveGame();
}

function submit() {
  const g = S.game;
  const n = g.units.length;
  const units = S.script.segment(g.current);
  if (units.length < n) {
    toast(`Fill all ${n} boxes`);
    return shakeRow();
  }
  if (!units.every((u) => S.script.isWellFormedUnit(u))) {
    toast('That word is not complete');
    return shakeRow();
  }
  const word = S.script.normalize(g.current);
  if (g.guesses.includes(word)) {
    toast('Already tried');
    return shakeRow();
  }
  const ev = evaluate(units, g.units, S.script, S.cfg.useNear);
  g.guesses.push(word);
  g.evals.push(ev);
  g.current = '';
  const r = g.guesses.length - 1;
  const won = ev.every((s) => s === CORRECT);
  const lost = !won && g.guesses.length >= g.tries;
  if (won || lost) {
    g.over = true;
    g.won = won;
  }
  saveGame();
  S.busy = true;
  paintGuessRow(r, true);
  const revealTime = n * FLIP_MS + FLIP_MS * 2;
  setTimeout(() => {
    S.busy = false;
    renderKeyboard();
    renderInfo();
    if (g.over) {
      finish(won);
      if (won) {
        const row = rowEl(r);
        [...row.children].forEach((t, i) => { t.style.animationDelay = `${i * 80}ms`; });
        row.classList.add('win');
      }
    } else {
      paintCurrentRow();
    }
  }, revealTime);
}

function shakeRow() {
  const row = rowEl(S.game.guesses.length);
  if (!row) return;
  row.classList.remove('shake');
  void row.offsetWidth;
  row.classList.add('shake');
}

function canHint() {
  const g = S.game;
  if (!g || g.over || S.progress.hints <= 0) return false;
  const solved = solvedPositions();
  const open = g.units.map((_, i) => i).filter((i) => !solved.has(i) && !g.revealed.includes(i));
  return open.length > 1 || (open.length === 1 && g.revealed.length + solved.size < g.units.length - 1);
}

function useHint() {
  if (!canHint()) {
    toast(S.progress.hints <= 0 ? 'No hints left. Win levels to earn more.' : 'No more hints for this word');
    return;
  }
  const g = S.game;
  const solved = solvedPositions();
  const open = g.units.map((_, i) => i).filter((i) => !solved.has(i) && !g.revealed.includes(i));
  const pos = open[Math.floor(Math.random() * open.length)];
  g.revealed.push(pos);
  S.progress.hints--;
  saveProgress();
  saveGame();
  renderInfo();
  paintCurrentRow();
  toast(`Box ${pos + 1} is shown in grey`);
}

// ---------- results ----------
function finish(won) {
  const g = S.game;
  const p = S.progress;
  const notes = [];
  if (g.mode === 'level') {
    const st = p.stats;
    st.played++;
    if (won) {
      st.won++;
      st.streak++;
      st.best = Math.max(st.best, st.streak);
      st.dist[g.guesses.length] = (st.dist[g.guesses.length] || 0) + 1;
      p.level++;
      if (st.won % WINS_PER_HINT === 0) {
        p.hints++;
        notes.push('💡 +1 hint');
      }
      for (const b of BADGES) {
        if (st.won >= b && !p.badges.includes(b)) {
          p.badges.push(b);
          notes.push(`🏅 Badge: ${b} levels!`);
        }
      }
    } else {
      st.streak = 0;
    }
  } else if (won) {
    p.hints += DAILY_HINT_REWARD;
    notes.push(`💡 +${DAILY_HINT_REWARD} hints`);
  }
  g.notes = notes;
  saveProgress();
  saveGame();
  renderInfo();
  setTimeout(() => showResult(true), won ? 1200 : 600);
}

let countdownTimer = null;

function showResult() {
  const g = S.game;
  const st = S.progress.stats;
  const messages = ['Genius!', 'Brilliant!', 'Great!', 'Well done!', 'Nice!', 'Phew!', 'Just made it!'];
  $('result-title').textContent = g.won ? messages[Math.min(g.guesses.length - 1, messages.length - 1)] : 'Not this time';
  const ans = $('result-answer');
  ans.textContent = g.word;
  ans.dir = S.cfg.dir;
  $('result-gloss').textContent = g.gloss ? `“${g.gloss}”` : '';
  const badge = $('result-badge');
  badge.hidden = !(g.notes && g.notes.length);
  badge.textContent = (g.notes || []).join('  ');
  $('result-stats').innerHTML = statCells([
    [S.progress.level, 'Level'],
    [st.played, 'Played'],
    [st.played ? Math.round((st.won / st.played) * 100) : 0, 'Win %'],
    [st.streak, 'Streak'],
  ]);
  const next = $('btn-next');
  const cd = $('result-countdown');
  clearInterval(countdownTimer);
  if (g.mode === 'daily') {
    next.textContent = 'Back to levels ▶';
    cd.hidden = false;
    const tick = () => { cd.textContent = `Next daily word in ${timeToMidnight()}`; };
    tick();
    countdownTimer = setInterval(tick, 1000);
  } else {
    next.textContent = g.won ? `Level ${S.progress.level} ▶` : 'Try another word ▶';
    cd.hidden = true;
  }
  $('dlg-result').showModal();
}

function statCells(items) {
  return items.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
}

function timeToMidnight() {
  const now = new Date();
  const mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  const s = Math.floor((mid - now) / 1000);
  const p = (x) => String(x).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

function shareText() {
  const g = S.game;
  const head = g.mode === 'daily' ? `Daily #${g.day}` : `Level ${g.level}`;
  const score = g.won ? `${g.guesses.length}/${g.tries}` : `X/${g.tries}`;
  const grid = shareGrid(g.evals, { rtl: S.cfg.dir === 'rtl', contrast: !!S.settings.contrast });
  const url = new URL(location.href);
  url.search = `?lang=${S.cfg.id}`;
  url.hash = '';
  return `${S.cfg.title} (${S.cfg.name}) · ${head} · ${score}\n${grid}\n${url}`;
}

async function share() {
  const text = shareText();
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

function showStats() {
  const p = S.progress;
  const st = p.stats;
  $('stats-numbers').innerHTML = statCells([
    [p.level, 'Level'],
    [st.played, 'Played'],
    [st.played ? Math.round((st.won / st.played) * 100) : 0, 'Win %'],
    [st.streak, 'Streak'],
    [st.best, 'Best'],
  ]);
  const maxTries = Math.max(...S.cfg.tiers.map((t) => t.tries));
  const max = Math.max(1, ...Object.values(st.dist));
  const last = S.game && S.game.mode === 'level' && S.game.won ? S.game.guesses.length : null;
  $('stats-dist').innerHTML = Array.from({ length: maxTries }, (_, i) => {
    const v = st.dist[i + 1] || 0;
    return `<div class="dist-row"><span>${i + 1}</span><span class="bar${last === i + 1 ? ' last' : ''}" style="width:${Math.max(8, (v / max) * 100)}%">${v}</span></div>`;
  }).join('');
  $('stats-badges').innerHTML = BADGES.map((b) => `<span class="badge${p.badges.includes(b) ? ' got' : ''}">🏅 ${b}</span>`).join('');
  $('dlg-stats').showModal();
}

function openHelp() {
  const ex = S.cfg ? S.cfg.example : kn.example;
  const unit = S.cfg ? S.cfg.unitName : 'akshara';
  $('help-unit').textContent = unit;
  const rows = [
    ['correct', ex.correct, 'Right ' + unit + ', right place.'],
    ['near', ex.near, 'Right consonant here, but the vowel sign is different.'],
    ['present', ex.present, 'This consonant is in the word, in another box.'],
    ['absent', ex.absent, 'Not in the word.'],
  ].filter(([, text]) => text);
  if (S.cfg && !S.cfg.useNear) {
    rows.forEach((r) => { if (r[0] === 'present') r[2] = 'This letter is in the word, in another box.'; });
  }
  $('help-examples').innerHTML = rows
    .map(([cls, text, desc]) => `<div class="help-example"><div class="tile ${cls}" style="font-family:${S.cfg ? S.cfg.font : 'inherit'}">${text}</div><span>${desc}</span></div>`)
    .join('');
  $('dlg-help').showModal();
}

let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

// ---------- events ----------
function bindUi() {
  $('keyboard').addEventListener('click', (e) => {
    const b = e.target.closest('.key');
    if (b && !b.disabled) onKey(b.dataset.key);
  });
  document.addEventListener('keydown', (e) => {
    if (!S.game || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.key === 'Enter') { e.preventDefault(); onKey('ENTER'); return; }
    if (e.key === 'Backspace') { e.preventDefault(); onKey('BACK'); return; }
    if (Array.from(e.key).length === 1) {
      const k = S.script.normalize(e.key);
      if (S.script.kind(k) !== 'other') onKey(k);
    }
  });
  document.querySelectorAll('dialog').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') || (e.target === d && d.id !== 'dlg-lang')) d.close();
    });
    if (d.id === 'dlg-lang') d.addEventListener('cancel', (e) => { if (!S.cfg) e.preventDefault(); });
  });
  $('dlg-result').addEventListener('close', () => clearInterval(countdownTimer));
  $('btn-help').addEventListener('click', openHelp);
  $('btn-stats').addEventListener('click', () => S.cfg && showStats());
  $('btn-settings').addEventListener('click', () => $('dlg-settings').showModal());
  $('btn-hint').addEventListener('click', useHint);
  $('btn-daily').addEventListener('click', () => {
    if (!S.cfg) return;
    if (S.mode === 'daily') startLevelGame();
    else startDailyGame();
  });
  $('btn-share').addEventListener('click', share);
  $('btn-whatsapp').addEventListener('click', () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText())}`, '_blank', 'noopener');
  });
  $('btn-next').addEventListener('click', () => {
    $('dlg-result').close();
    startLevelGame(S.mode === 'level');
  });
  $('set-dark').addEventListener('change', (e) => {
    S.settings.dark = e.target.checked;
    saveSettings();
    applyTheme();
  });
  $('set-contrast').addEventListener('change', (e) => {
    S.settings.contrast = e.target.checked;
    saveSettings();
    applyTheme();
  });
  $('btn-reset').addEventListener('click', () => {
    if (!S.cfg || !confirm(`Reset all ${S.cfg.name} progress, stats and badges?`)) return;
    store.remove(progressKey());
    store.remove(gameKey('level'));
    store.remove(gameKey('daily'));
    $('dlg-settings').close();
    loadLanguage(S.cfg.id);
    toast('Progress reset');
  });
}

init();
