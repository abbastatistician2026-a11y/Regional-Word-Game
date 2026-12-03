// Game: Lantern Words. A calm spelling game. The word's letters float as lanterns among a few
// decoys; light them in order to spell the word from its picture and meaning. No timer.
import { makeLanterns, lanternSettings } from '../puzzles.js';
import { BADGES } from '../engine.js';
import {
  replayProgress, finishReplay, hideNextBar, $, statCells, showStats, showResult, gameUrl, levelProgress, esc, quickHelp,
  getDifficulty, bindDifficultyChip, haptic, tipsOnce,
} from '../ui.js';
import { play } from '../sfx.js';
import { speak } from '../learn.js';

let C = null;
let P = null;
let REAL = null; // the player's own progress (P is a stand-in while replaying an old level)
let puzzle = null;
let wi = 0; // which word
let got = 0; // letters lit in the current word
let mistakes = 0;
let busy = false;
let bound = false;

export default {
  id: 'lantern',
  name: 'Lantern Words',
  levelOf: (langId, diff) => levelProgress(langId, 'lantern', diff).level,
  mount(ctx) {
    C = ctx;
    P = REAL = levelProgress(C.cfg.id, 'lantern');
    if (ctx.level && ctx.level < REAL.level) P = replayProgress(REAL, ctx.level);
    if (!bound) bind();
    load();
    tipsOnce('lantern', [
      { el: '#l-clue', text: 'This is the word to spell: its picture and meaning.' },
      { el: '#l-sky', text: 'Tap the lanterns in order to spell the word. Take your time.' },
      { el: '#l-diff', text: 'Tap to change difficulty.' },
    ]);
  },
  unmount() { C = null; },
  playLevel(n) {
    if (!C) return;
    P = n < REAL.level ? replayProgress(REAL, n) : REAL;
    hideNextBar();
    load();
  },
  levelName(cfg, entries, n, diff) {
    const p = makeLanterns(cfg, entries, n, diff);
    const st = lanternSettings(cfg, n, diff);
    return `${p.cat ? cfg.categories[p.cat].en : 'Mixed words'} · ${st.lenMin}–${st.lenMax} letters`;
  },
  help,
  stats,
};

function bind() {
  bound = true;
  bindDifficultyChip($('l-diff'), () => {
    if (!C) return;
    P = REAL = levelProgress(C.cfg.id, 'lantern');
    load();
  });
  $('l-sky').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (b && C && !busy) tap(b);
  });
  $('l-say').addEventListener('click', () => C && puzzle && speak(puzzle.words[wi].word, C.cfg));
}

function load() {
  puzzle = makeLanterns(C.cfg, C.entries, P.level, getDifficulty());
  wi = 0;
  mistakes = 0;
  $('l-level').textContent = `Level ${P.level}${P.replay ? ' · replay' : ''}`;
  showWord();
}

function showWord() {
  const w = puzzle.words[wi];
  got = 0;
  busy = false;
  $('l-count').textContent = `Word ${wi + 1} of ${puzzle.words.length}`;
  $('l-pic').textContent = w.pic || '';
  $('l-pic').hidden = !w.pic;
  $('l-gloss').textContent = w.gloss;
  $('l-gloss').hidden = !w.gloss;
  const slots = $('l-slots');
  slots.dir = C.cfg.dir;
  slots.style.fontFamily = C.cfg.font;
  slots.innerHTML = w.units.map(() => '<span class="l-slot"></span>').join('');
  $('l-say').hidden = true;
  // Lanterns sit in a loose, gently bobbing cloud.
  const sky = $('l-sky');
  sky.style.fontFamily = C.cfg.font;
  const n = w.lanterns.length;
  const cols = n <= 5 ? 3 : n <= 8 ? 4 : 5;
  sky.innerHTML = w.lanterns.map((l, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const jitter = ((l.id * 37) % 11) - 5;
    const delay = ((l.id * 53) % 30) / 10;
    return `<button class="lantern" data-id="${l.id}" style="--x:${((c + 0.5) / cols) * 100}%;--y:${30 + r * 104 + jitter}px;--d:${delay}s" aria-label="${esc(l.text)}"><span>${esc(l.text)}</span></button>`;
  }).join('');
  sky.style.height = `${Math.ceil(n / cols) * 104 + 46}px`;
}

function tap(btn) {
  const w = puzzle.words[wi];
  const l = w.lanterns.find((x) => x.id === Number(btn.dataset.id));
  if (!l || btn.classList.contains('lit')) return;
  if (l.text === w.units[got]) {
    btn.classList.add('lit');
    const slot = $('l-slots').children[got];
    slot.textContent = l.text;
    slot.classList.add('on');
    got++;
    play('right');
    haptic('right');
    if (got === w.units.length) wordDone(w);
  } else {
    mistakes++;
    btn.classList.add('wobble');
    setTimeout(() => btn.classList.remove('wobble'), 500);
    play('wrong');
    haptic('wrong');
  }
}

function wordDone(w) {
  busy = true;
  $('l-slots').classList.add('glow');
  setTimeout(() => $('l-slots').classList.remove('glow'), 900);
  $('l-say').hidden = false;
  speak(w.word, C.cfg);
  C.learn.add([w.word], true);
  const same = puzzle;
  setTimeout(() => {
    if (!C || puzzle !== same) return; // the level changed while waiting
    if (wi + 1 < puzzle.words.length) {
      wi++;
      showWord();
    } else {
      complete();
    }
  }, 1300);
}

function complete() {
  const words = puzzle.words.map((w) => C.learn.info(w.word));
  if (P.replay) {
    const notes = C.recordPlay('lantern');
    finishReplay({ level: P.level, words, notes, onBack: () => { P = REAL; load(); } });
    return;
  }
  const level = P.level;
  const stars = mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1;
  P.completed++;
  P.level++;
  P.save();
  const notes = C.recordPlay('lantern', { ok: mistakes === 0 });
  for (const b of BADGES) if (P.completed === b) notes.push(`🏅 Badge: ${b} levels!`);
  setTimeout(() => {
    if (!C) return;
    showResult({
      title: `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} Sky lit up!`,
      notes,
      words,
      stats: [[P.level, 'Next level'], [P.completed, 'Completed'], [mistakes, 'Slips']],
      shareText: () => `Word Games India · Lantern Words (${C.cfg.name}) · Level ${level} ${'★'.repeat(stars)}\n${gameUrl(C.cfg.id)}`,
      nextLabel: `Level ${P.level} ▶`,
      onNext: load,
    });
  }, 300);
}

function stats() {
  showStats(`<p class="muted center">Lantern Words · ${C.cfg.name}</p>${statCells([[P.level, 'Level'], [P.completed, 'Completed']])}`);
}

function help() {
  quickHelp('Lantern Words', [['🏮', 'Light the letters in order'], ['🖼️', 'Picture and meaning are your clue'], ['🌙', 'No timer. Take it slow']]);
}
