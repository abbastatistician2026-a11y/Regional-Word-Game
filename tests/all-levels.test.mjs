// Plays the first levels of every game, in every language and difficulty, and checks that each
// puzzle is correct and solvable. (Levels are generated, so these cover what players will meet.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createScript, buildWordList, tierFor, poolFor, evaluate, CORRECT } from '../js/engine.js';
import { makeWordSearch, makeConnect, makeMemory, makeLanterns, effectiveLevel, canSpell, lineCells } from '../js/puzzles.js';
import { emojiFor, pictureFor, lookKey, UNCLEAR } from '../js/emoji.js';
import en from '../js/lang/en.js';
import hi from '../js/lang/hi.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';

const LEVELS = 300;
const DIFFS = ['easy', 'medium', 'hard'];
const langs = [en, hi, kn, ta, ur].map((cfg) => {
  const script = createScript(cfg.script);
  const entries = buildWordList(cfg, script);
  return { cfg, script, entries, byWord: new Map(entries.map((e) => [e.word, e])) };
});

for (const { cfg, script, entries, byWord } of langs) {
  test(`Memory Match ${cfg.id}: every picture is clear and belongs to its word`, () => {
    for (const diff of DIFFS) {
      for (let level = 1; level <= LEVELS; level++) {
        const where = `${cfg.id} ${diff} level ${level}`;
        const m = makeMemory(cfg, entries, level, diff);
        assert.ok(m.pairs.length >= 4, `${where}: too few pairs`);
        assert.equal(m.cards.length, m.pairs.length * 2, where);
        const looks = new Set();
        m.pairs.forEach((p, i) => {
          const e = byWord.get(p.word);
          assert.ok(e, `${where}: unknown word ${p.word}`);
          assert.equal(p.pic, pictureFor(e), `${where}: ${p.word} shows a picture that is not its own`);
          assert.ok(!UNCLEAR.has(((e.glossEn ?? e.gloss) || e.word).toLowerCase()), `${where}: unclear picture for ${p.word}`);
          assert.ok(!looks.has(lookKey(p.pic)), `${where}: two look-alike pictures (${p.pic})`);
          looks.add(lookKey(p.pic));
          const sides = m.cards.filter((c) => c.pair === i).map((c) => c.side).sort();
          assert.deepEqual(sides, ['pic', 'word'], `${where}: pair ${i} needs one word card and one picture card`);
        });
        assert.equal(new Set(m.cards.map((c) => c.text)).size, m.cards.length, `${where}: two cards look the same`);
        m.cards.forEach((c, i) => assert.equal(c.id, i, `${where}: card ids out of order`));
      }
    }
  });

  test(`Word Search ${cfg.id}: every word is really hidden in a straight line`, () => {
    for (const diff of DIFFS) {
      for (let level = 1; level <= LEVELS; level++) {
        const where = `${cfg.id} ${diff} level ${level}`;
        const p = makeWordSearch(cfg, entries, level, diff);
        assert.ok(p.words.length >= 3, `${where}: too few words`);
        assert.equal(new Set(p.words.map((w) => w.word)).size, p.words.length, `${where}: repeated word`);
        for (const w of p.words) {
          assert.equal(w.cells.length, w.units.length, where);
          const line = lineCells(w.cells[0], w.cells[w.cells.length - 1]);
          assert.deepEqual(line, w.cells, `${where}: ${w.word} is not in a straight line`);
          w.cells.forEach(([r, c], i) => {
            assert.ok(r >= 0 && c >= 0 && r < p.size && c < p.size, `${where}: outside the grid`);
            assert.equal(p.grid[r][c], w.units[i], `${where}: ${w.word} is not spelled in the grid`);
          });
          if (cfg.id !== 'en') assert.ok(w.gloss, `${where}: ${w.word} has no clue`);
        }
      }
    }
  });

  test(`Word Connect ${cfg.id}: every word can be made from the wheel and fits the crossword`, () => {
    for (const diff of DIFFS) {
      for (let level = 1; level <= LEVELS; level++) {
        const where = `${cfg.id} ${diff} level ${level}`;
        const p = makeConnect(cfg, entries, level, diff);
        assert.ok(p.words.length >= 3, `${where}: only ${p.words.length} words`);
        for (const w of [...p.words, ...p.bonus]) assert.ok(w.units.length >= 3, `${where}: two-letter word ${w.word}`);
        assert.equal(new Set(p.words.map((w) => w.word)).size, p.words.length, `${where}: repeated word`);
        const grid = new Map();
        for (const pl of p.layout.placed) {
          const w = p.words.find((x) => x.word === pl.word);
          assert.ok(w, `${where}: placed word missing`);
          assert.ok(canSpell(w.units, p.wheel), `${where}: ${w.word} cannot be made from the wheel`);
          pl.cells.forEach(([r, c], i) => {
            const k = `${r},${c}`;
            if (grid.has(k)) assert.equal(grid.get(k), w.units[i], `${where}: crossing letters disagree`);
            grid.set(k, w.units[i]);
          });
        }
        assert.equal(p.layout.placed.length, p.words.length, where);
        for (const b of p.bonus) assert.ok(canSpell(b.units, p.wheel), `${where}: bonus word cannot be made`);
      }
    }
  });

  test(`Lantern Words ${cfg.id}: every word can be spelled from its lanterns`, () => {
    for (const diff of DIFFS) {
      for (let level = 1; level <= LEVELS; level++) {
        const where = `${cfg.id} ${diff} level ${level}`;
        const p = makeLanterns(cfg, entries, level, diff);
        assert.equal(p.words.length, 4, where);
        for (const w of p.words) {
          const real = w.lanterns.filter((l) => l.real).map((l) => l.text).sort();
          assert.deepEqual(real, [...w.units].sort(), `${where}: ${w.word} is missing a lantern`);
          for (const l of w.lanterns.filter((x) => !x.real)) assert.ok(!w.units.includes(l.text), `${where}: a decoy is part of the word`);
          assert.ok(w.gloss || w.pic, `${where}: ${w.word} has no clue`);
          if (w.pic) assert.equal(w.pic, pictureFor(byWord.get(w.word)), `${where}: wrong picture for ${w.word}`);
        }
      }
    }
  });

  test(`Guess the Word ${cfg.id}: every level has words of the right length, and a correct guess wins`, () => {
    for (const diff of DIFFS) {
      for (let level = 1; level <= LEVELS; level += 7) {
        const tier = tierFor(effectiveLevel(level, diff), cfg.tiers);
        const pool = poolFor(entries, tier.lengths);
        assert.ok(pool.length >= 10, `${cfg.id} ${diff} level ${level}: only ${pool.length} words`);
        const answer = pool[level % pool.length];
        const ev = evaluate(answer.units, answer.units, script);
        assert.ok(ev.every((s) => s === CORRECT), `${cfg.id}: guessing the answer must be all correct`);
      }
    }
  });
}

test('pictures: no bracketed meaning borrows a picture of something else', () => {
  assert.equal(emojiFor({ gloss: 'kite (bird)', cat: 'animals', word: 'x' }), null);
  assert.equal(emojiFor({ gloss: 'kite', cat: 'play', word: 'x' }), '🪁');
});
