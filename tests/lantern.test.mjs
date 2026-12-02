import test from 'node:test';
import assert from 'node:assert/strict';
import { createScript, buildWordList } from '../js/engine.js';
import { makeLanterns, lanternSettings } from '../js/puzzles.js';
import en from '../js/lang/en.js';
import hi from '../js/lang/hi.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';

const langs = [en, hi, kn, ta, ur].map((cfg) => ({ cfg, entries: buildWordList(cfg, createScript(cfg.script)) }));

test('lantern words: every level has 4 different words, all letters present, decoys are not in the word', () => {
  for (const { cfg, entries } of langs) {
    for (const diff of ['easy', 'medium', 'hard']) {
      for (let level = 1; level <= 120; level += 7) {
        const p = makeLanterns(cfg, entries, level, diff);
        assert.equal(p.words.length, 4, `${cfg.id} ${diff} ${level}`);
        assert.equal(new Set(p.words.map((w) => w.word)).size, 4);
        for (const w of p.words) {
          const real = w.lanterns.filter((l) => l.real).map((l) => l.text);
          assert.deepEqual([...real].sort(), [...w.units].sort(), 'every letter of the word is a lantern');
          for (const l of w.lanterns.filter((x) => !x.real)) assert.ok(!w.units.includes(l.text), 'a decoy is never a letter of the word');
          assert.ok(w.gloss || w.pic, 'there is always a clue');
        }
      }
    }
  }
});

test('lantern words: harder tracks use longer words and more decoys; levels differ', () => {
  const { cfg, entries } = langs.find((l) => l.cfg.id === 'ta');
  assert.ok(lanternSettings(cfg, 1, 'easy').decoys < lanternSettings(cfg, 1, 'hard').decoys);
  assert.ok(lanternSettings(cfg, 1, 'easy').lenMax <= lanternSettings(cfg, 1, 'hard').lenMax);
  assert.equal(lanternSettings(cfg, 1, 'hard').picture, false);
  const seen = new Set();
  for (let level = 1; level <= 200; level++) seen.add(makeLanterns(cfg, entries, level).words.map((w) => w.word).join(','));
  assert.ok(seen.size >= 180, `only ${seen.size} different levels`);
});
