// Game: Memory Match. Flip two cards to pair a word with its picture (or meaning on Hard).
import { makeMemory, memorySettings } from '../puzzles.js';
import { BADGES } from '../engine.js';
import {
  replayProgress, finishReplay, hideNextBar, $, toast, statCells, showStats, showResult, gameUrl, levelProgress, esc, quickHelp, getDifficulty,
  bindDifficultyChip, haptic, tipsOnce,
} from '../ui.js';
import { play } from '../sfx.js';

let C = null;
let P = null;
let REAL = null; // the player's own progress (P is a stand-in while replaying an old level)
let puzzle = null;
let open = []; // card ids face up and not yet matched
let matched = new Set();
let moves = 0;
let busy = false;
let bound = false;

export default {
  id: 'memory',
  name: 'Memory Match',
  levelOf: (langId, diff) => levelProgress(langId, 'memory', diff).level,
  mount(ctx) {
    C = ctx;
    P = REAL = levelProgress(C.cfg.id, 'memory');
    if (ctx.level && ctx.level < REAL.level) P = replayProgress(REAL, ctx.level);
    if (!bound) bind();
    load();
    tipsOnce('memory', [
      { el: '#m-grid', text: 'Tap two cards. Match each word with its picture.' },
      { el: '#m-diff', text: 'Tap here any time to change difficulty.' },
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
  help: () => quickHelp('Memory Match', [['🃏', 'Tap two cards'], ['🔗', 'Match word ↔ picture'], ['⭐', 'Fewer moves, more stars']]),
  stats,
  /** Name shown in the level window. */
  levelName: (cfg, entries, n, diff) => `${memorySettings(n, diff).pairs} pairs`,
};

function bind() {
  bound = true;
  // Each difficulty has its own levels: switch to that track's progress.
  bindDifficultyChip($('m-diff'), () => {
    if (!C) return;
    P = REAL = levelProgress(C.cfg.id, 'memory');
    load();
  });
  $('m-grid').addEventListener('click', (e) => {
    const card = e.target.closest('[data-id]');
    if (card && C) flip(Number(card.dataset.id));
  });
}

function load() {
  puzzle = makeMemory(C.cfg, C.entries, P.level, getDifficulty());
  open = [];
  matched = new Set();
  moves = 0;
  busy = false;
  $('m-level').textContent = `Level ${P.level}${P.replay ? ' · replay' : ''}`;
  $('m-moves').textContent = 'Moves 0';
  // 4 columns (5 for the biggest levels) so a whole level fits on a phone screen.
  const cols = puzzle.cards.length <= 16 ? 4 : 5;
  const grid = $('m-grid');
  grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  grid.innerHTML = puzzle.cards.map((c) => `
    <button class="m-card" data-id="${c.id}" aria-label="Hidden card">
      <span class="m-inner">
        <span class="m-back"></span>
        <span class="m-front ${c.side === 'pic' && !c.isText ? 'pic' : 'word'}" ${c.side === 'word' ? `style='font-family:${C.cfg.font}' dir="${C.cfg.dir}"` : ''}>${esc(c.text)}</span>
      </span>
    </button>`).join('');
}

const cardEl = (id) => $('m-grid').querySelector(`[data-id="${id}"]`);

function flip(id) {
  if (busy || matched.has(id) || open.includes(id)) return;
  const el = cardEl(id);
  el.classList.add('up');
  el.setAttribute('aria-label', puzzle.cards[id].text);
  open.push(id);
  if (open.length < 2) return;
  moves++;
  $('m-moves').textContent = `Moves ${moves}`;
  const [a, b] = open.map((i) => puzzle.cards[i]);
  if (a.pair === b.pair) {
    open.forEach((i) => { matched.add(i); cardEl(i).classList.add('done'); });
    open = [];
    play('right');
    haptic('right');
    const p = puzzle.pairs[a.pair];
    C.learn.add([p.word]);
    toast(`${p.pic} ${C.learn.label(p.word)}`, 1400);
    if (matched.size === puzzle.cards.length) complete();
  } else {
    busy = true;
    setTimeout(() => {
      open.forEach((i) => { const c = cardEl(i); if (c) { c.classList.remove('up'); c.setAttribute('aria-label', 'Hidden card'); } });
      open = [];
      busy = false;
    }, 850);
  }
}

function complete() {
  if (P.replay) {
    const notes = C.recordPlay('memory');
    finishReplay({ level: P.level, words: puzzle.pairs.map((x) => C.learn.info(x.word)), notes, delay: 700, onBack: () => { P = REAL; load(); } });
    return;
  }
  const level = P.level;
  const pairs = puzzle.pairs.length;
  const stars = moves <= pairs + 2 ? 3 : moves <= Math.ceil(pairs * 1.7) ? 2 : 1;
  P.completed++;
  P.level++;
  const notes = [...C.recordPlay('memory', { ok: true })];
  for (const b of BADGES) if (P.completed === b) notes.push(`🏅 ${b} levels!`);
  P.save();
  play('done');
  setTimeout(() => {
    if (!C) return;
    showResult({
      title: `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
      notes,
      words: puzzle.pairs.map((p) => C.learn.info(p.word)),
      stats: [[moves, 'Moves'], [pairs, 'Pairs'], [P.level, 'Next level']],
      shareText: () => `Word Games India · Memory Match (${C.cfg.name}) · Level ${level} ${'★'.repeat(stars)} in ${moves} moves\n${gameUrl(C.cfg.id)}`,
      nextLabel: `Level ${P.level} ▶`,
      onNext: load,
    });
  }, 700);
}

function stats() {
  showStats(`<p class="muted center">Memory Match · ${C.cfg.name}</p>${statCells([[P.level, 'Level'], [P.completed, 'Completed']])}`);
}
