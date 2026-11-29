// Game: Memory Match. Flip two cards to pair a word with its picture (or meaning on Hard).
import { makeMemory } from '../puzzles.js';
import { BADGES } from '../engine.js';
import {
  $, toast, statCells, showStats, showResult, gameUrl, levelProgress, esc, quickHelp, getDifficulty,
  bindDifficultyChip, haptic, tipsOnce,
} from '../ui.js';
import { play } from '../sfx.js';

let C = null;
let P = null;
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
    P = levelProgress(C.cfg.id, 'memory');
    if (!bound) bind();
    load();
    tipsOnce('memory', [
      { el: '#m-grid', text: 'Tap two cards. Match each word with its picture.' },
      { el: '#m-diff', text: 'Tap here any time to change difficulty.' },
    ]);
  },
  unmount() { C = null; },
  help: () => quickHelp('Memory Match', [['🃏', 'Tap two cards'], ['🔗', 'Match word ↔ picture'], ['⭐', 'Fewer moves, more stars']]),
  stats,
};

function bind() {
  bound = true;
  // Each difficulty has its own levels: switch to that track's progress.
  bindDifficultyChip($('m-diff'), () => {
    if (!C) return;
    P = levelProgress(C.cfg.id, 'memory');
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
  $('m-level').textContent = `Level ${P.level}`;
  $('m-moves').textContent = 'Moves 0';
  const cols = puzzle.cards.length <= 8 ? 2 : puzzle.cards.length <= 12 ? 3 : 4;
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
      open.forEach((i) => { const c = cardEl(i); c.classList.remove('up'); c.setAttribute('aria-label', 'Hidden card'); });
      open = [];
      busy = false;
    }, 850);
  }
}

function complete() {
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
