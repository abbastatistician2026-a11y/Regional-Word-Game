import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScript, buildWordList } from '../js/engine.js';
import { makeWordSearch, makeConnect, lineCells, canSpell } from '../js/puzzles.js';
import en from '../js/lang/en.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';
import hi from '../js/lang/hi.js';

const langs = [en, hi, kn, ta, ur].map((cfg) => {
  const s = createScript(cfg.script);
  return { cfg, entries: buildWordList(cfg, s) };
});

test('lineCells only accepts straight lines', () => {
  assert.deepEqual(lineCells([0, 0], [2, 2]), [[0, 0], [1, 1], [2, 2]]);
  assert.equal(lineCells([0, 0], [1, 2]), null);
});

test('word search places every word where it says', () => {
  for (const { cfg, entries } of langs) {
    for (let level = 1; level <= 60; level++) {
      const p = makeWordSearch(cfg, entries, level);
      assert.ok(p.words.length >= 3, `${cfg.id} ${level}`);
      for (const w of p.words) {
        assert.equal(w.cells.map(([r, c]) => p.grid[r][c]).join(''), w.word);
      }
      assert.deepEqual(makeWordSearch(cfg, entries, level).grid, p.grid, 'same level, same puzzle');
    }
  }
});

test('word connect words can be spelled and crosswords agree', () => {
  for (const { cfg, entries } of langs) {
    for (let level = 1; level <= 60; level++) {
      const p = makeConnect(cfg, entries, level);
      assert.ok(p.words.length >= 2, `${cfg.id} ${level}`);
      assert.equal(new Set(p.words.map((w) => w.word)).size, p.words.length, `${cfg.id} ${level} repeats a word`);
      // A fresh copy of the word list must give the same puzzle (no stale cached objects).
      const again = makeConnect(cfg, buildWordList(cfg, createScript(cfg.script)), level);
      assert.deepEqual(again.words.map((w) => w.word), p.words.map((w) => w.word));
      const cells = new Map();
      for (const pl of p.layout.placed) {
        const w = p.words.find((x) => x.word === pl.word);
        assert.ok(canSpell(w.units, p.wheel));
        pl.cells.forEach(([r, c], i) => {
          const k = `${r},${c}`;
          if (cells.has(k)) assert.equal(cells.get(k), w.units[i]);
          cells.set(k, w.units[i]);
        });
      }
      assert.equal(p.layout.placed.length, p.words.length);
    }
  }
});

test('English is uppercased', () => {
  assert.equal(createScript(en.script).normalize('cat'), 'CAT');
});

test('hundreds of different levels in every game and language', () => {
  for (const { cfg, entries } of langs) {
    const search = new Set();
    const connect = new Set();
    for (let level = 1; level <= 500; level++) {
      search.add(makeWordSearch(cfg, entries, level).grid.flat().join(''));
      connect.add(makeConnect(cfg, entries, level).words.map((w) => w.word).sort().join(','));
    }
    assert.equal(search.size, 500, `${cfg.id} word search`);
    assert.ok(connect.size >= 300, `${cfg.id} word connect has only ${connect.size} different puzzles`);
  }
});

import { makeMemory, effectiveLevel } from '../js/puzzles.js';
import { emojiFor } from '../js/emoji.js';

test('difficulty: easy plays like an earlier level, hard like a later one, and gives different puzzles', () => {
  assert.equal(effectiveLevel(30, 'easy'), 10);
  assert.equal(effectiveLevel(30, 'hard'), 60);
  for (const { cfg, entries } of langs) {
    const e = makeWordSearch(cfg, entries, 20, 'easy');
    const h = makeWordSearch(cfg, entries, 20, 'hard');
    assert.ok(e.size <= h.size && e.words.length <= h.words.length, cfg.id);
    assert.deepEqual(makeWordSearch(cfg, entries, 20).grid, makeWordSearch(cfg, entries, 20, 'medium').grid, 'medium unchanged');
    assert.ok(makeConnect(cfg, entries, 20, 'hard').words.length >= 2);
  }
});

test('memory match: pairs are unique, every card has a partner, pictures exist', () => {
  for (const { cfg, entries } of langs) {
    for (const diff of ['easy', 'medium', 'hard']) {
      for (let level = 1; level <= 80; level += 7) {
        const m = makeMemory(cfg, entries, level, diff);
        assert.ok(m.pairs.length >= 4, `${cfg.id} ${diff} ${level}`);
        assert.equal(m.cards.length, m.pairs.length * 2);
        assert.equal(new Set(m.pairs.map((p) => p.pic)).size, m.pairs.length, 'no repeated picture');
        assert.equal(new Set(m.cards.map((c) => c.text)).size, m.cards.length, `${cfg.id}: two cards look the same`);
        for (const p of m.pairs) assert.ok(emojiFor({ word: p.word, gloss: p.gloss, cat: entries.find((x) => x.word === p.word).cat }));
      }
    }
  }
});
