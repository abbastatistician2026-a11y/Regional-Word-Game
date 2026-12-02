// Game 3: Word Connect. Join letters on the wheel to fill the crossword.
import { makeConnect } from '../puzzles.js';
import { BADGES, shuffle } from '../engine.js';
import {
  replayProgress, finishReplay, hideNextBar, $, toast, statCells, showStats, showResult, showList, gameUrl, levelProgress, esc, wordRow, quickHelp, getDifficulty,
  bindDifficultyChip, haptic, tipsOnce,
} from '../ui.js';
import { play } from '../sfx.js';

const BONUS_PER_HINT = 3;

let C = null;
let P = null;
let REAL = null; // the player's own progress (P is a stand-in while replaying an old level)
let puzzle = null;
let wheel = []; // display order
let path = []; // indexes into wheel
let pointer = null; // [x, y] while dragging
let centers = [];
let radius = 24;
let bound = false;

export default {
  id: 'connect',
  name: 'Word Connect',
  levelOf: (langId, diff) => levelProgress(langId, 'connect', diff).level,
  mount(ctx) {
    C = ctx;
    P = REAL = levelProgress(C.cfg.id, 'connect');
    if (ctx.level && ctx.level < REAL.level) P = replayProgress(REAL, ctx.level);
    P.bonusTotal = P.bonusTotal || 0;
    if (!bound) bind();
    load();
    tipsOnce('connect', [
      { el: '#c-wheel', text: 'Slide your finger across the letters to make a word.' },
      { el: '#c-cross', text: 'Each word you find fills these boxes.' },
      { el: '#c-diff', text: 'Tap to change difficulty.' },
    ]);
  },
  unmount() { C = null; },
  /** Play level n: the current level, or replay a finished one. */
  playLevel(n) {
    if (!C) return;
    P = n < REAL.level ? replayProgress(REAL, n) : REAL;
    hideNextBar();
    load();
  },
  onResize: layout,
  /** Name shown in the level window: the theme, or "Mixed words". */
  levelName(cfg, entries, n, diff) {
    const p = makeConnect(cfg, entries, n, diff);
    return `${p.themed ? cfg.categories[p.cat].en : 'Mixed words'} · ${p.words.length} words`;
  },
  help,
  stats,
};

function load() {
  puzzle = makeConnect(C.cfg, C.entries, P.level, getDifficulty());
  const valid = new Set(puzzle.words.map((w) => w.word));
  P.found = P.found.filter((w) => valid.has(w));
  wheel = [...puzzle.wheel];
  path = [];
  $('c-level').textContent = `Level ${P.level}${P.replay ? ' · replay' : ''}`;
  $('c-cat').textContent = puzzle.themed ? C.cfg.categories[puzzle.cat].en : `Find ${puzzle.words.length} words`;
  $('c-cross').dir = C.cfg.dir;
  $('c-cross').style.fontFamily = C.cfg.font;
  $('c-wheel').style.fontFamily = C.cfg.font;
  $('c-preview').style.fontFamily = C.cfg.font;
  $('c-preview').dir = C.cfg.dir;
  renderCross();
  renderInfo();
  layout();
}

function renderInfo() {
  $('c-hints').textContent = P.hints;
  $('c-hint').disabled = P.hints <= 0;
  $('c-bonus-count').textContent = P.bonus.length;
  $('c-bonus').hidden = !puzzle.bonus.length;
}

// ---------- crossword ----------
const cellKey = (r, c) => `${r},${c}`;

function cellMap() {
  const m = new Map();
  for (const p of puzzle.layout.placed) {
    const w = puzzle.words.find((x) => x.word === p.word);
    p.cells.forEach(([r, c], i) => {
      const k = cellKey(r, c);
      const e = m.get(k) || { unit: w.units[i], words: [] };
      e.words.push(p.word);
      m.set(k, e);
    });
  }
  return m;
}

function renderCross(flashWord) {
  const { rows, cols, kind } = puzzle.layout;
  const box = $('c-cross');
  box.className = kind === 'rows' ? 'rows' : '';
  box.style.gridTemplateColumns = `repeat(${cols}, var(--xcell))`;
  box.style.gridTemplateRows = `repeat(${rows}, var(--xcell))`;
  const m = cellMap();
  const flash = new Set();
  if (flashWord) puzzle.layout.placed.find((p) => p.word === flashWord).cells.forEach(([r, c]) => flash.add(cellKey(r, c)));
  let html = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const e = m.get(cellKey(r, c));
      if (!e) {
        html += '<div class="xblank"></div>';
        continue;
      }
      const shown = e.words.some((w) => P.found.includes(w)) || P.revealed.includes(cellKey(r, c));
      html += `<div class="xcell${shown ? ' shown' : ''}${flash.has(cellKey(r, c)) ? ' pop' : ''}">${shown ? esc(e.unit) : ''}</div>`;
    }
  }
  box.innerHTML = html;
}

// ---------- layout ----------
function layout() {
  if (!C || !puzzle) return;
  const wrap = $('c-cross-wrap');
  const { rows, cols } = puzzle.layout;
  const GAP = 4; // must match the grid gap in CSS
  const x = Math.floor(Math.min((wrap.clientWidth - 16 - GAP * (cols - 1)) / cols, (wrap.clientHeight - 8 - GAP * (rows - 1)) / rows, 52));
  $('c-cross').style.setProperty('--xcell', `${Math.max(22, x)}px`);
  const w = $('c-wheel');
  const size = Math.min(window.innerWidth * 0.6, 270, Math.max(180, window.innerHeight * 0.32));
  w.style.width = w.style.height = `${size}px`;
  const n = wheel.length;
  // Largest circle size where neighbouring letters do not touch: the distance between two
  // neighbours on a ring of radius R is 2R·sin(π/n), and R = size/2 − radius − 6.
  const sinA = Math.sin(Math.PI / Math.max(n, 2));
  const GAP_PX = 6;
  radius = Math.min(32, ((size / 2 - 6) * sinA - GAP_PX / 2) / (1 + sinA));
  const R = size / 2 - radius - 6;
  centers = wheel.map((_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [size / 2 + R * Math.cos(a), size / 2 + R * Math.sin(a)];
  });
  w.querySelectorAll('.wletter').forEach((el) => el.remove());
  wheel.forEach((u, i) => {
    const d = document.createElement('div');
    d.className = 'wletter';
    d.textContent = u;
    d.style.width = d.style.height = `${radius * 2}px`;
    d.style.left = `${centers[i][0] - radius}px`;
    d.style.top = `${centers[i][1] - radius}px`;
    d.style.fontSize = `${radius * (u.length > 1 ? 0.75 : 0.95)}px`;
    w.appendChild(d);
  });
  const svg = $('c-wheel-svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  draw();
}

function draw() {
  const letters = $('c-wheel').querySelectorAll('.wletter');
  letters.forEach((el, i) => el.classList.toggle('on', path.includes(i)));
  let html = '';
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = centers[path[i - 1]];
    const [x1, y1] = centers[path[i]];
    html += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`;
  }
  if (path.length && pointer) {
    const [x0, y0] = centers[path[path.length - 1]];
    html += `<line x1="${x0}" y1="${y0}" x2="${pointer[0]}" y2="${pointer[1]}"/>`;
  }
  $('c-wheel-svg').innerHTML = html;
  $('c-preview').innerHTML = path.map((i) => `<span>${esc(wheel[i])}</span>`).join('');
}

// ---------- input ----------
function local(e) {
  const r = $('c-wheel').getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

function letterAt([x, y]) {
  let best = -1;
  let bestD = Infinity;
  centers.forEach(([cx, cy], i) => {
    const d = Math.hypot(cx - x, cy - y);
    if (d < bestD) { bestD = d; best = i; }
  });
  return bestD <= radius * 1.05 ? best : -1;
}

function bind() {
  bound = true;
  // Each difficulty has its own levels: switch to that track's progress.
  bindDifficultyChip($('c-diff'), () => {
    if (!C) return;
    P = REAL = levelProgress(C.cfg.id, 'connect');
    load();
  });
  const w = $('c-wheel');
  w.addEventListener('pointerdown', (e) => {
    if (!C) return;
    const pt = local(e);
    const i = letterAt(pt);
    if (i < 0) return;
    e.preventDefault();
    w.setPointerCapture(e.pointerId);
    path = [i];
    pointer = pt;
    draw();
  });
  w.addEventListener('pointermove', (e) => {
    if (!path.length) return;
    pointer = local(e);
    const i = letterAt(pointer);
    if (i >= 0) {
      if (path.length > 1 && i === path[path.length - 2]) path.pop();
      else if (!path.includes(i)) path.push(i);
    }
    draw();
  });
  const end = () => {
    if (!path.length) return;
    const units = path.map((i) => wheel[i]);
    path = [];
    pointer = null;
    draw();
    submit(units);
  };
  w.addEventListener('pointerup', end);
  w.addEventListener('pointercancel', () => { path = []; pointer = null; draw(); });
  $('c-shuffle').addEventListener('click', () => {
    if (!C) return;
    wheel = shuffle(wheel);
    layout();
  });
  $('c-hint').addEventListener('click', useHint);
  $('c-bonus').addEventListener('click', () => {
    if (!C) return;
    const list = P.bonus.length
      ? P.bonus.map((wd) => {
        return wordRow(C.learn.info(wd));
      }).join('')
      : '<p class="muted">None yet.</p>';
    showList('Bonus words', `<p class="muted">Extra real words you can make from the wheel. Every ${BONUS_PER_HINT} bonus words give you a 💡 hint. ${puzzle.bonus.length - P.bonus.length} still hidden in this level.</p><div class="learn-list">${list}</div>`);
  });
}

function submit(units) {
  const minLen = C.cfg.script.mode === 'alphabet' ? 3 : 2;
  if (units.length < minLen) return;
  const word = units.join('');
  const target = puzzle.words.find((w) => w.word === word);
  if (target) {
    if (P.found.includes(word)) return toast('Already found');
    markFound(target);
    return;
  }
  const bonus = puzzle.bonus.find((b) => b.word === word);
  if (bonus) {
    if (P.bonus.includes(word)) return toast('Bonus word already found');
    P.bonus.push(word);
    P.bonusTotal++;
    C.learn.add([word]);
    let msg = `⭐ Bonus word: ${C.learn.label(word)}`;
    if (P.bonusTotal % BONUS_PER_HINT === 0) {
      P.hints++;
      msg += '  💡 +1';
    }
    P.save();
    renderInfo();
    return toast(msg);
  }
  const prev = $('c-preview');
  prev.innerHTML = units.map((u) => `<span>${esc(u)}</span>`).join('');
  prev.classList.remove('shake');
  void prev.offsetWidth;
  prev.classList.add('shake');
  setTimeout(() => { if (!path.length) prev.innerHTML = ''; }, 500);
}

function markFound(w) {
  P.found.push(w.word);
  P.save();
  renderCross(w.word);
  C.learn.add([w.word]);
  toast(C.learn.label(w.word), 1600);
  play('right');
  haptic('right');
  if (P.found.length === puzzle.words.length) complete();
}

function useHint() {
  if (!C) return;
  if (P.hints <= 0) return toast('No hints left. Finish levels or find bonus words to earn more.');
  const m = cellMap();
  const hidden = [];
  for (const p of puzzle.layout.placed) {
    if (P.found.includes(p.word)) continue;
    for (const [r, c] of p.cells) {
      const k = cellKey(r, c);
      if (!P.revealed.includes(k) && !m.get(k).words.some((x) => P.found.includes(x))) hidden.push({ k, word: p.word });
    }
  }
  if (!hidden.length) return;
  // Reveal the first hidden box of the first unfinished word.
  const pick = hidden[0];
  P.revealed.push(pick.k);
  P.hints--;
  P.save();
  renderInfo();
  // A word whose boxes are now all visible counts as found.
  const done = puzzle.layout.placed.filter((p) => !P.found.includes(p.word)
    && p.cells.every(([r, c]) => P.revealed.includes(cellKey(r, c)) || m.get(cellKey(r, c)).words.some((x) => P.found.includes(x))));
  renderCross();
  const level = P.level;
  for (const p of done) {
    if (P.level !== level) break;
    markFound(puzzle.words.find((x) => x.word === p.word));
  }
}

function complete() {
  if (P.replay) {
    const notes = C.recordPlay('connect');
    finishReplay({ level: P.level, words: puzzle.words.map((w) => C.learn.info(w.word)), notes, delay: 900, onBack: () => { P = REAL; load(); } });
    return;
  }
  const level = P.level;
  const words = puzzle.words.map((w) => w.word);
  P.completed++;
  P.level++;
  P.hints++;
  P.found = [];
  P.revealed = [];
  const bonusFound = P.bonus.length;
  P.bonus = [];
  const notes = [...C.recordPlay('connect'), '💡 +1 hint'];
  for (const b of BADGES) if (P.completed === b) notes.push(`🏅 Badge: ${b} levels!`);
  P.save();
  setTimeout(() => {
    if (!C) return;
    showResult({
      title: 'Level complete!',
      notes,
      words: words.map((w) => C.learn.info(w)),
      stats: [[P.level, 'Next level'], [P.completed, 'Completed'], [bonusFound, 'Bonus words']],
      shareText: () => `Word Games India · Word Connect (${C.cfg.name}) · Level ${level} ✅${bonusFound ? ` +${bonusFound} bonus` : ''}\n${gameUrl(C.cfg.id)}`,
      nextLabel: `Level ${P.level} ▶`,
      onNext: load,
    });
  }, 900);
}

function stats() {
  showStats(`<p class="muted center">Word Connect · ${C.cfg.name}</p>${statCells([
    [P.level, 'Level'], [P.completed, 'Completed'], [P.bonusTotal, 'Bonus words'], [P.hints, 'Hints'],
  ])}<h3>Badges</h3><div class="badges">${BADGES.map(
    (b) => `<span class="badge${P.completed >= b ? ' got' : ''}">🏅 ${b}</span>`,
  ).join('')}</div>`);
}

function help() {
  quickHelp('Word Connect', [['👆', 'Slide across letters'], ['🧩', 'Fill every box'], ['⭐', 'Extra words = bonus']]);
}
