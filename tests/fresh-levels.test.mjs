import test from 'node:test';
import assert from 'node:assert/strict';
import { createScript, buildWordList } from '../js/engine.js';
import { makeWordSearch, makeConnect, makeMemory, makeLanterns } from '../js/puzzles.js';
import en from '../js/lang/en.js';
import hi from '../js/lang/hi.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';

const langs = [en, hi, kn, ta, ur].map((cfg) => ({ cfg, entries: buildWordList(cfg, createScript(cfg.script)) }));
const games = {
  search: (c, e, l, d) => makeWordSearch(c, e, l, d).words.map((w) => w.word),
  connect: (c, e, l, d) => makeConnect(c, e, l, d).words.map((w) => w.word),
  memory: (c, e, l, d) => makeMemory(c, e, l, d).pairs.map((p) => p.word),
  lantern: (c, e, l, d) => makeLanterns(c, e, l, d).words.map((w) => w.word),
};

test('no level repeats one of the 10 levels before it, in any game, language or difficulty', () => {
  for (const { cfg, entries } of langs) {
    for (const [g, fn] of Object.entries(games)) {
      for (const diff of ['easy', 'medium', 'hard']) {
        const seen = [];
        let reused = 0;
        let total = 0;
        for (let level = 1; level <= 40; level++) {
          const words = fn(cfg, entries, level, diff);
          const key = [...words].sort().join();
          assert.ok(!seen.slice(-10).includes(key), `${g} ${cfg.id} ${diff}: level ${level} repeats a recent level`);
          const recent = new Set(seen.slice(-10).flatMap((k) => k.split(',')));
          reused += words.filter((w) => recent.has(w)).length;
          total += words.length;
          seen.push(key);
        }
        assert.ok(reused / total <= 0.25, `${g} ${cfg.id} ${diff}: ${Math.round((100 * reused) / total)}% of words were in the last 10 levels`);
      }
    }
  }
});

test('word connect has enough words per level', () => {
  for (const { cfg, entries } of langs) {
    for (const diff of ['easy', 'medium', 'hard']) {
      let sum = 0;
      for (let level = 1; level <= 30; level++) sum += makeConnect(cfg, entries, level, diff).words.length;
      assert.ok(sum / 30 >= 3.7, `${cfg.id} ${diff}: only ${(sum / 30).toFixed(1)} words a level`);
    }
  }
});

test('a level is the same whether built alone or after earlier levels', () => {
  const { cfg } = langs[3];
  const fresh = buildWordList(cfg, createScript(cfg.script)).slice(); // new array, same words
  const a = makeConnect(cfg, fresh, 57, 'hard').words.map((w) => w.word);
  const b = makeConnect(cfg, langs[3].entries, 57, 'hard').words.map((w) => w.word);
  assert.deepEqual(a, b);
});
