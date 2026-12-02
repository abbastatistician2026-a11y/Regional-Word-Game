// Game 1: Guess the Word (levels plus a daily bonus word).
import {
  evaluate, keyStates, tierFor, pickWord, dailyEntry, dailyNumber, localDateKey, shareGrid, BADGES, CORRECT,
} from '../engine.js';
import {
  progressKey as trackKey, tutorialSeen, markTutorial, $, store, toast, statCells, showHelp, showStats, showResult, gameUrl, esc, getDifficulty, bindDifficultyChip, haptic, tipsOnce,
} from '../ui.js';
import { effectiveLevel } from '../puzzles.js';

const HINTS_START = 3;
const WINS_PER_HINT = 3;
const DAILY_HINT_REWARD = 2;
const FLIP_MS = 250;

let C = null; // context: { cfg, script, entries, settings }
let progress = null;
let game = null;
let mode = 'level';
let panel = 'main';
let busy = false;
let bound = false;

const progressKey = () => trackKey(C.cfg.id, 'guess');
// The daily word is shared; each difficulty keeps its own level in progress.
const gameKey = (m) => (m === 'level' && getDifficulty() !== 'medium' ? `rwg:${C.cfg.id}:guess:level:${getDifficulty()}` : `rwg:${C.cfg.id}:guess:${m}`);
const saveProgress = () => store.set(progressKey(), progress);
const saveGame = () => store.set(gameKey(game.mode), game);

function loadProgress(langId, diff = getDifficulty()) {
  const p = {
    level: 1, used: [], hints: HINTS_START, badges: [],
    stats: { played: 0, won: 0, streak: 0, best: 0, dist: {} },
    ...store.get(trackKey(langId, 'guess', diff), {}),
  };
  // The practice word is played once in the whole app, whichever language and difficulty come first.
  if (p.tutorialDone) markTutorial('guess-practice');
  if (tutorialSeen('guess-practice')) p.tutorialDone = true;
  return p;
}

export default {
  id: 'guess',
  name: 'Guess the Word',
  levelOf: (langId, diff) => loadProgress(langId, diff).level,
  mount(ctx) {
    C = ctx;
    progress = loadProgress(C.cfg.id);
    panel = 'main';
    if (!bound) bind();
    $('board').dir = C.cfg.dir;
    $('keyboard').dir = C.cfg.dir;
    $('btn-daily').hidden = false;
    startLevel();
  },
  unmount() {
    $('btn-daily').hidden = true;
    C = null;
  },
  onKeyDown(e) {
    if (e.key === 'Enter') { e.preventDefault(); onKey('ENTER'); return; }
    if (e.key === 'Backspace') { e.preventDefault(); onKey('BACK'); return; }
    if (Array.from(e.key).length === 1) {
      const k = C.script.normalize(e.key);
      if (C.script.kind(k) !== 'other') onKey(k);
    }
  },
  onResize: sizeBoard,
  toggleDaily() {
    if (mode === 'daily') startLevel();
    else startDaily();
  },
  help,
  stats,
  /** Name shown in the level window: how long the hidden word is. Past words cannot be replayed. */
  levelName(cfg, entries, n, diff) {
    const t = tierFor(effectiveLevel(n, diff), cfg.tiers);
    return `${t.lengths.join(' or ')}-letter word`;
  },
  noReplay: true,
  playLevel() { if (C && mode !== 'level') startLevel(); },
};

function bind() {
  bound = true;
  bindDifficultyChip($('g-diff'), () => {
    if (!C) return;
    progress = loadProgress(C.cfg.id);
    if (mode === 'level') startLevel();
  });
  $('keyboard').addEventListener('click', (e) => {
    const b = e.target.closest('.key');
    if (b && !b.disabled) onKey(b.dataset.key);
  });
  $('g-hint').addEventListener('click', useHint);
}

// ---------- games ----------
function newGame(entry, tries, m, extra = {}) {
  return {
    mode: m, word: entry.word, units: entry.units, cat: entry.cat, gloss: entry.gloss, tries,
    guesses: [], evals: [], current: '', revealed: [], over: false, won: false, ...extra,
  };
}

function startLevel(forceNew = false) {
  mode = 'level';
  const saved = store.get(gameKey('level'), null);
  const diff = getDifficulty();
  const tutorial = !progress.tutorialDone;
  if (!forceNew && saved && !saved.over && saved.level === (tutorial ? 0 : progress.level) && (saved.diff || 'medium') === diff) {
    game = saved;
  } else if (tutorial) {
    // First time: an easy practice word with extra tries and one box already shown.
    const tier = { lengths: [C.cfg.tiers[0].lengths[0]], tries: 8 };
    const { entry } = pickWord(C.entries, tier, []);
    game = newGame(entry, tier.tries, 'level', { level: 0, tutorial: true, diff, revealed: [0] });
    saveGame();
  } else {
    const base = tierFor(effectiveLevel(progress.level, diff), C.cfg.tiers);
    const tries = Math.max(5, base.tries + (diff === 'easy' ? 1 : diff === 'hard' ? -1 : 0));
    const { entry, used } = pickWord(C.entries, base, progress.used);
    progress.used = used;
    saveProgress();
    game = newGame(entry, tries, 'level', { level: progress.level, diff });
    saveGame();
  }
  renderAll();
  if (game.tutorial) {
    tipsOnce('guess', [
      { el: '#keyboard', text: 'Tap letters to fill the boxes, then Enter.' },
      { el: '#board', text: 'Colours show how close you are. One box is already filled in grey for you.' },
      { el: '#g-hint', text: 'Stuck? A hint shows one more box.' },
    ]);
  }
}

function startDaily() {
  const date = localDateKey();
  const saved = store.get(gameKey('daily'), null);
  mode = 'daily';
  if (saved && saved.date === date) {
    game = saved;
  } else {
    const entry = dailyEntry(C.entries, C.cfg.dailyLengths, C.cfg.id);
    game = newGame(entry, 6, 'daily', { date, day: dailyNumber() });
    saveGame();
  }
  renderAll();
  if (game.over) result();
}

// ---------- rendering ----------
function renderAll() {
  renderInfo();
  renderBoard();
  renderKeyboard();
  sizeBoard();
}

function renderInfo() {
  const cat = C.cfg.categories[game.cat];
  $('g-level').textContent = game.mode === 'daily' ? 'Word of the day' : game.tutorial ? 'Tutorial' : `Level ${game.level}`;
  $('g-cat').textContent = cat ? cat.en : '';
  $('g-hints').textContent = progress.hints;
  $('g-hint').disabled = !canHint();
  $('btn-daily').innerHTML = `<svg><use href="#${mode === 'daily' ? 'i-levels' : 'i-calendar'}"/></svg>`;
  $('btn-daily').setAttribute('aria-label', mode === 'daily' ? 'Back to levels' : 'Daily bonus word');
}

function renderBoard() {
  const board = $('board');
  board.innerHTML = '';
  const n = game.units.length;
  for (let r = 0; r < game.tries; r++) {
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
  game.guesses.forEach((_, r) => paintGuessRow(r, false));
  if (!game.over) paintCurrentRow();
}

const rowEl = (r) => $('board').children[r];

function paintGuessRow(r, animate) {
  const units = C.script.segment(game.guesses[r]);
  const tiles = rowEl(r).children;
  units.forEach((u, i) => {
    const t = tiles[i];
    t.textContent = u;
    t.className = 'tile filled';
    const st = game.evals[r][i];
    t.setAttribute('aria-label', `${u} ${st}`);
    if (animate) {
      t.style.animationDelay = `${i * FLIP_MS}ms`;
      t.style.transitionDelay = `${i * FLIP_MS + FLIP_MS}ms`;
      void t.offsetWidth;
      t.classList.add('reveal', st);
    } else {
      t.style.animationDelay = t.style.transitionDelay = '';
      t.classList.add(st);
    }
  });
}

function solvedPositions() {
  const solved = new Set();
  game.evals.forEach((ev) => ev.forEach((s, i) => s === CORRECT && solved.add(i)));
  return solved;
}

function paintCurrentRow() {
  const r = game.guesses.length;
  if (r >= game.tries) return;
  const units = C.script.segment(game.current);
  const tiles = rowEl(r).children;
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    t.style.animationDelay = t.style.transitionDelay = '';
    if (units[i]) {
      if (t.textContent !== units[i] || !t.classList.contains('filled')) t.className = 'tile filled';
      t.textContent = units[i];
    } else if (game.revealed.includes(i)) {
      t.className = 'tile ghost';
      t.textContent = game.units[i];
    } else {
      t.className = 'tile';
      t.textContent = '';
    }
  }
  updateKeyEnabled();
}

function sizeBoard() {
  if (!game || !C) return;
  const wrap = $('board-wrap');
  const n = game.units.length;
  const w = (wrap.clientWidth - 16 - (n - 1) * 5) / n;
  const h = (wrap.clientHeight - 8 - (game.tries - 1) * 5) / game.tries;
  $('board').style.setProperty('--tile', `${Math.max(28, Math.floor(Math.min(w, h, 66)))}px`);
}

const isMarkKind = (k) => ['sign', 'virama', 'modifier', 'mark', 'nukta'].includes(C.script.kind(k));

function keyLabel(k) {
  if (k === 'ENTER') return 'Enter';
  if (k === 'BACK') return '⌫';
  if (k === 'ALT') return panel === 'main' ? C.cfg.keyboard.altLabel : C.cfg.keyboard.mainLabel;
  return isMarkKind(k) ? `◌${k}` : k;
}

function renderKeyboard() {
  const kb = $('keyboard');
  kb.innerHTML = '';
  const { top = [], main, alt } = C.cfg.keyboard;
  const rows = [...top.map((r) => ({ keys: r, signs: true })), ...(panel === 'alt' && alt ? alt : main).map((r) => ({ keys: r }))];
  const states = keyStates(game.guesses.map((w) => C.script.segment(w)), game.evals, game.units, C.script);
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
  const n = game.units.length;
  document.querySelectorAll('#keyboard .key').forEach((b) => {
    const k = b.dataset.key;
    if (!['ENTER', 'BACK', 'ALT'].includes(k) && isMarkKind(k)) {
      b.disabled = game.over || !C.script.canAppend(game.current, k, n);
    }
  });
}

// ---------- input ----------
function onKey(k) {
  if (!C || !game || game.over || busy) return;
  if (k === 'ALT') {
    panel = panel === 'main' ? 'alt' : 'main';
    renderKeyboard();
    return;
  }
  if (k === 'ENTER') return submit();
  if (k === 'BACK') {
    game.current = Array.from(game.current).slice(0, -1).join('');
  } else if (C.script.canAppend(game.current, k, game.units.length)) {
    game.current += k;
    if (panel === 'alt' && C.script.kind(k) === 'vowel') {
      panel = 'main';
      renderKeyboard();
    }
  } else {
    const kind = C.script.kind(k);
    if (kind === 'sign' || kind === 'virama' || kind === 'nukta') toast('Type a consonant first, then the vowel sign');
    else shakeRow();
    return;
  }
  paintCurrentRow();
  saveGame();
}

function submit() {
  const n = game.units.length;
  const units = C.script.segment(game.current);
  if (units.length < n) {
    toast(`Fill all ${n} boxes`);
    return shakeRow();
  }
  if (!units.every((u) => C.script.isWellFormedUnit(u))) {
    toast('That word is not complete');
    return shakeRow();
  }
  const word = C.script.normalize(game.current);
  if (game.guesses.includes(word)) {
    toast('Already tried');
    return shakeRow();
  }
  const ev = evaluate(units, game.units, C.script, C.cfg.useNear);
  game.guesses.push(word);
  game.evals.push(ev);
  game.current = '';
  const r = game.guesses.length - 1;
  const won = ev.every((s) => s === CORRECT);
  if (won || game.guesses.length >= game.tries) {
    game.over = true;
    game.won = won;
  }
  saveGame();
  busy = true;
  paintGuessRow(r, true);
  const g = game;
  setTimeout(() => {
    busy = false;
    if (game !== g || !C) return;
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
  }, n * FLIP_MS + FLIP_MS * 2);
}

function shakeRow() {
  haptic('wrong');
  const row = rowEl(game.guesses.length);
  if (!row) return;
  row.classList.remove('shake');
  void row.offsetWidth;
  row.classList.add('shake');
}

function openPositions() {
  const solved = solvedPositions();
  return game.units.map((_, i) => i).filter((i) => !solved.has(i) && !game.revealed.includes(i));
}

function canHint() {
  return !!game && !game.over && progress.hints > 0 && openPositions().length > 1;
}

function useHint() {
  if (!canHint()) {
    toast(progress.hints <= 0 ? 'No hints left. Win levels to earn more.' : 'No more hints for this word');
    return;
  }
  const open = openPositions();
  const pos = open[Math.floor(Math.random() * open.length)];
  game.revealed.push(pos);
  progress.hints--;
  saveProgress();
  saveGame();
  renderInfo();
  paintCurrentRow();
  toast(`Box ${pos + 1} is shown in grey`);
}

// ---------- results ----------
function finish(won) {
  const notes = C.recordPlay('guess', { ok: won });
  if (won) haptic('right');
  C.learn.add([game.word], won);
  if (game.mode === 'level') {
    const st = progress.stats;
    st.played++;
    if (won) {
      st.won++;
      st.streak++;
      st.best = Math.max(st.best, st.streak);
      st.dist[game.guesses.length] = (st.dist[game.guesses.length] || 0) + 1;
      if (game.tutorial) { progress.tutorialDone = true; markTutorial('guess-practice'); }
      else progress.level++;
      if (st.won % WINS_PER_HINT === 0) {
        progress.hints++;
        notes.push('💡 +1 hint');
      }
      for (const b of BADGES) {
        if (st.won >= b && !progress.badges.includes(b)) {
          progress.badges.push(b);
          notes.push(`🏅 Badge: ${b} levels!`);
        }
      }
    } else {
      st.streak = 0;
    }
  } else if (won) {
    progress.hints += DAILY_HINT_REWARD;
    notes.push(`💡 +${DAILY_HINT_REWARD} hints`);
  }
  game.notes = notes;
  saveProgress();
  saveGame();
  renderInfo();
  const g = game;
  setTimeout(() => { if (game === g && C) result(); }, won ? 1200 : 600);
}

function result() {
  const st = progress.stats;
  const messages = ['Genius!', 'Brilliant!', 'Great!', 'Well done!', 'Nice!', 'Phew!', 'Just made it!'];
  const daily = game.mode === 'daily';
  showResult({
    title: game.won ? messages[Math.min(game.guesses.length - 1, messages.length - 1)] : 'Not this time',
    answer: game.word,
    roman: C.learn.info(game.word).roman,
    say: C.cfg.id,
    answerDir: C.cfg.dir,
    answerFont: C.cfg.font,
    gloss: game.gloss,
    notes: game.notes,
    stats: [
      [progress.level, 'Level'],
      [st.played, 'Played'],
      [st.played ? Math.round((st.won / st.played) * 100) : 0, 'Win %'],
      [st.streak, 'Streak'],
    ],
    shareText,
    nextLabel: daily ? 'Back to levels ▶' : game.won ? `Level ${progress.level} ▶` : 'Try another word ▶',
    countdown: daily,
    onNext: () => startLevel(!daily),
  });
}

function shareText() {
  const head = game.mode === 'daily' ? `Word of the day, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : `Level ${game.level}`;
  const score = game.won ? `${game.guesses.length}/${game.tries}` : `X/${game.tries}`;
  const grid = shareGrid(game.evals, { rtl: C.cfg.dir === 'rtl', contrast: !!C.settings.contrast });
  return `Word Games India · Guess the Word (${C.cfg.name}) · ${head} · ${score}\n${grid}\n${gameUrl(C.cfg.id)}`;
}

function stats() {
  const st = progress.stats;
  const maxTries = Math.max(...C.cfg.tiers.map((t) => t.tries));
  const max = Math.max(1, ...Object.values(st.dist));
  const last = game && game.mode === 'level' && game.won ? game.guesses.length : null;
  const dist = Array.from({ length: maxTries }, (_, i) => {
    const v = st.dist[i + 1] || 0;
    return `<div class="dist-row"><span>${i + 1}</span><span class="bar${last === i + 1 ? ' last' : ''}" style="width:${Math.max(8, (v / max) * 100)}%">${v}</span></div>`;
  }).join('');
  showStats(`<p class="muted center">Guess the Word · ${C.cfg.name}</p>${statCells([
    [progress.level, 'Level'],
    [st.played, 'Played'],
    [st.played ? Math.round((st.won / st.played) * 100) : 0, 'Win %'],
    [st.streak, 'Streak'],
    [st.best, 'Best'],
  ])}<h3>Guess distribution</h3>${dist}<h3>Badges</h3><div class="badges">${BADGES.map(
    (b) => `<span class="badge${progress.badges.includes(b) ? ' got' : ''}">🏅 ${b}</span>`,
  ).join('')}</div>`);
}

function help() {
  const cfg = C.cfg;
  const ex = cfg.example;
  const rows = [
    ['correct', ex.correct, 'Right place'],
    ['near', ex.near, 'Right letter, other sign'],
    ['present', ex.present, 'Somewhere else'],
    ['absent', ex.absent, 'Not in word'],
  ].filter(([, text]) => text);
  showHelp('Guess the Word', `
    <div class="qh"><div class="qh-row"><span class="qh-e">⌨️</span><span>Type a word, tap <b>Enter</b></span></div></div>
    <div class="help-examples compact">${rows.map(([cls, text, desc]) => `<div class="help-example"><div class="tile ${cls}" style='font-family:${cfg.font}'>${esc(text)}</div><span>${desc}</span></div>`).join('')}</div>
    <div class="qh"><div class="qh-row"><span class="qh-e">💡</span><span>Stuck? Use a hint</span></div></div>`);
}
