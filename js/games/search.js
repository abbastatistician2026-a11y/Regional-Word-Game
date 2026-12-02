// Game 2: Word Search. Drag across the grid in a straight line to find the words.
import { makeWordSearch, lineCells } from '../puzzles.js';
import { BADGES } from '../engine.js';
import {
  replayProgress, finishReplay, hideNextBar, $, toast, statCells, showStats, showResult, gameUrl, levelProgress, esc, quickHelp, getDifficulty, bindDifficultyChip, haptic, tipsOnce,
} from '../ui.js';
import { play } from '../sfx.js';

const COLORS = ['#e9c46a', '#8ecae6', '#f4a3a8', '#a7d68c', '#c9a7eb', '#f6bd7c', '#7fd8c8', '#f2a6d8', '#b5c7f5'];

let C = null;
let P = null;
let REAL = null; // the player's own progress (P is a stand-in while replaying an old level) // progress
let puzzle = null;
let cell = 40;
let drag = null; // { start: [r,c], end: [r,c], pointerId }
let bound = false;

export default {
  id: 'search',
  name: 'Word Search',
  levelOf: (langId, diff) => levelProgress(langId, 'search', diff).level,
  mount(ctx) {
    C = ctx;
    P = REAL = levelProgress(C.cfg.id, 'search');
    if (ctx.level && ctx.level < REAL.level) P = replayProgress(REAL, ctx.level);
    if (!bound) bind();
    load();
    tipsOnce('search', [
      { el: '#s-grid-box', text: 'Drag across the letters to find a hidden word.' },
      { el: '#s-words', text: 'Clues for the hidden words. They show up here once found.' },
      { el: '#s-diff', text: 'Tap to change difficulty.' },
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
  /** Name shown in the level window: the theme of the hidden words. */
  levelName: (cfg, entries, n, diff) => cfg.categories[makeWordSearch(cfg, entries, n, diff).cat].en,
  help,
  stats,
};

function load() {
  puzzle = makeWordSearch(C.cfg, C.entries, P.level, getDifficulty());
  const valid = new Set(puzzle.words.map((w) => w.word));
  P.found = P.found.filter((w) => valid.has(w));
  $('s-level').textContent = `Level ${P.level}${P.replay ? ' · replay' : ''}`;
  $('s-cat').textContent = C.cfg.categories[puzzle.cat].en;
  renderGrid();
  renderWords();
  renderHints();
  layout();
}

function renderGrid() {
  const grid = $('s-grid');
  grid.innerHTML = '';
  grid.style.gridTemplateColumns = `repeat(${puzzle.size}, var(--cell))`;
  grid.style.fontFamily = C.cfg.font;
  puzzle.grid.forEach((row, r) => row.forEach((u, c) => {
    const d = document.createElement('div');
    d.className = 'cell';
    d.dataset.r = r;
    d.dataset.c = c;
    d.textContent = u;
    grid.appendChild(d);
  }));
}

/** What to show for a word not yet found: never the word itself. */
function clue(w) {
  const diff = getDifficulty();
  if (diff === 'hard') return '❓';
  const blanks = (n) => '<span class="blanks">' + '_ '.repeat(n).trim() + '</span>';
  if (!w.gloss) { // English: letter blanks, plus the first letter on Easy
    return diff === 'easy' ? `${esc(w.units[0])} ${blanks(w.units.length - 1)}` : blanks(w.units.length);
  }
  return diff === 'easy' ? `<b>${esc(w.units[0])}…</b> ${esc(w.gloss)}` : esc(w.gloss);
}

function renderWords() {
  const box = $('s-words');
  box.style.fontFamily = C.cfg.font;
  box.dir = C.cfg.dir;
  box.innerHTML = puzzle.words.map((w) => {
    const found = P.found.includes(w.word);
    if (!found) return `<span class="chip clue">${clue(w)}</span>`;
    // Found words can be tapped to hear them, and show pronunciation and meaning.
    const info = C.learn.info(w.word);
    const extra = [info.roman, w.gloss].filter(Boolean).map(esc).join(' · ');
    return `<button class="chip found" data-say="${esc(w.word)}" data-lang="${C.cfg.id}">${esc(w.word)}${extra ? ` <small>${extra}</small>` : ''} 🔊</button>`;
  }).join('');
}

function renderHints() {
  $('s-hints').textContent = P.hints;
  $('s-hint').disabled = P.hints <= 0;
}

function layout() {
  if (!C || !puzzle) return;
  const wrap = $('s-wrap');
  const size = Math.min(wrap.clientWidth - 12, wrap.clientHeight - 12);
  cell = Math.max(24, Math.floor(size / puzzle.size));
  const box = $('s-grid-box');
  box.style.setProperty('--cell', `${cell}px`);
  box.style.width = box.style.height = `${cell * puzzle.size}px`;
  drawLines();
}

const center = ([r, c]) => [c * cell + cell / 2, r * cell + cell / 2];

function lineSvg([r0, c0], [r1, c1], color, cls = '') {
  const [x0, y0] = center([r0, c0]);
  const [x1, y1] = center([r1, c1]);
  return `<line class="${cls}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${color}" stroke-width="${cell * 0.78}" stroke-linecap="round"/>`;
}

function drawLines() {
  const svg = $('s-svg');
  const total = cell * puzzle.size;
  svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
  svg.setAttribute('width', total);
  svg.setAttribute('height', total);
  let html = '';
  puzzle.words.forEach((w, i) => {
    if (P.found.includes(w.word)) html += lineSvg(w.cells[0], w.cells[w.cells.length - 1], COLORS[i % COLORS.length]);
  });
  if (drag && drag.end) html += lineSvg(drag.start, drag.end, 'var(--drag)', 'dragging');
  svg.innerHTML = html;
}

function cellAt(e) {
  const rect = $('s-grid').getBoundingClientRect();
  const c = Math.floor((e.clientX - rect.left) / cell);
  const r = Math.floor((e.clientY - rect.top) / cell);
  const n = puzzle.size;
  return [Math.max(0, Math.min(n - 1, r)), Math.max(0, Math.min(n - 1, c))];
}

/** Snap the drag end onto the nearest straight line (8 directions). */
function snap(start, to) {
  const dr = to[0] - start[0];
  const dc = to[1] - start[1];
  if (!dr && !dc) return start;
  const k = Math.round(Math.atan2(dr, dc) / (Math.PI / 4));
  const sr = Math.round(Math.sin((k * Math.PI) / 4));
  const sc = Math.round(Math.cos((k * Math.PI) / 4));
  let len = Math.max(Math.abs(dr), Math.abs(dc));
  const n = puzzle.size;
  while (len > 0) {
    const r = start[0] + sr * len;
    const c = start[1] + sc * len;
    if (r >= 0 && r < n && c >= 0 && c < n) return [r, c];
    len--;
  }
  return start;
}

function bind() {
  bound = true;
  // Each difficulty has its own levels: switch to that track's progress.
  bindDifficultyChip($('s-diff'), () => {
    if (!C) return;
    P = REAL = levelProgress(C.cfg.id, 'search');
    load();
  });
  const box = $('s-grid-box');
  box.addEventListener('pointerdown', (e) => {
    if (!C) return;
    e.preventDefault();
    box.setPointerCapture(e.pointerId);
    const start = cellAt(e);
    drag = { start, end: start };
    drawLines();
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const end = snap(drag.start, cellAt(e));
    if (end[0] !== drag.end[0] || end[1] !== drag.end[1]) {
      drag.end = end;
      drawLines();
    }
  });
  const finishDrag = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    check(d.start, d.end);
    drawLines();
  };
  box.addEventListener('pointerup', finishDrag);
  box.addEventListener('pointercancel', () => { drag = null; drawLines(); });
  $('s-hint').addEventListener('click', useHint);
}

function check(start, end) {
  const cells = lineCells(start, end);
  if (!cells || cells.length < 2) return;
  const units = cells.map(([r, c]) => puzzle.grid[r][c]);
  const fwd = units.join('');
  const back = [...units].reverse().join('');
  const matches = puzzle.words.filter((w) => w.word === fwd || w.word === back);
  if (!matches.length) return;
  const word = matches.find((w) => !P.found.includes(w.word));
  if (!word) {
    toast('Already found');
    return;
  }
  // The word may also appear by chance somewhere else; mark the place the player drew.
  word.cells = cells;
  P.found.push(word.word);
  P.save();
  renderWords();
  C.learn.add([word.word]);
  toast(C.learn.label(word.word), 1600);
  play('right');
  haptic('right');
  if (P.found.length === puzzle.words.length) complete();
}

function useHint() {
  const left = puzzle.words.filter((w) => !P.found.includes(w.word));
  if (P.hints <= 0) return toast('No hints left. Finish levels to earn more.');
  if (!left.length) return;
  const w = left[0];
  P.hints--;
  P.save();
  renderHints();
  const [r, c] = w.cells[0];
  const el = $('s-grid').children[r * puzzle.size + c];
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
  toast(`${w.word} starts at the flashing box`);
}

function complete() {
  if (P.replay) {
    const notes = C.recordPlay('search');
    finishReplay({ level: P.level, words: puzzle.words.map((w) => C.learn.info(w.word)), notes, delay: 700, onBack: () => { P = REAL; load(); } });
    return;
  }
  const level = P.level;
  const count = puzzle.words.length;
  const words = puzzle.words.map((w) => w.word);
  P.completed++;
  P.level++;
  P.hints++;
  P.found = [];
  const notes = [...C.recordPlay('search'), '💡 +1 hint'];
  for (const b of BADGES) if (P.completed === b) notes.push(`🏅 Badge: ${b} levels!`);
  P.save();
  setTimeout(() => {
    if (!C) return;
    showResult({
      title: 'All words found!',
      notes,
      words: words.map((w) => C.learn.info(w)),
      stats: [[P.level, 'Next level'], [P.completed, 'Completed'], [P.hints, 'Hints']],
      shareText: () => `Word Games India · Word Search (${C.cfg.name}) · Level ${level} ✅ ${count} words found\n${gameUrl(C.cfg.id)}`,
      nextLabel: `Level ${P.level} ▶`,
      onNext: load,
    });
  }, 700);
}

function stats() {
  showStats(`<p class="muted center">Word Search · ${C.cfg.name}</p>${statCells([
    [P.level, 'Level'], [P.completed, 'Completed'], [P.hints, 'Hints'],
  ])}<h3>Badges</h3><div class="badges">${BADGES.map(
    (b) => `<span class="badge${P.completed >= b ? ' got' : ''}">🏅 ${b}</span>`,
  ).join('')}</div>`);
}

function help() {
  quickHelp('Word Search', [['👆', 'Drag across letters'], ['🧩', 'Use the clues below'], ['💡', 'Hint flashes a start']]);
}
