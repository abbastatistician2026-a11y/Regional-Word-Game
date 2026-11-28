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
