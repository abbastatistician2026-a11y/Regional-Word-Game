import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScript, buildWordList } from '../js/engine.js';
import { makeRiddle, riddleNumber } from '../js/riddles.js';
import en from '../js/lang/en.js';
import hi from '../js/lang/hi.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';

const day = (n) => new Date(Date.UTC(2026, 10, 1 + n)).toISOString().slice(0, 10);

test('a valid riddle every day for a year, in every language', () => {
  for (const cfg of [en, hi, kn, ta, ur]) {
    const s = createScript(cfg.script);
    const entries = buildWordList(cfg, s);
    const kinds = new Set();
    for (let d = 0; d < 365; d++) {
      const r = makeRiddle(cfg, entries, day(d));
      kinds.add(r.kind);
      assert.equal(r.options.length, 4, `${cfg.id} ${day(d)}`);
      assert.ok(r.answer >= 0 && r.answer < 4);
      const texts = r.options.map((o) => o.text);
      assert.equal(new Set(texts).size, 4, `${cfg.id} ${day(d)} duplicate options ${texts}`);
      assert.ok(texts.every((t) => t && t.length), 'no empty options');
      assert.deepEqual(makeRiddle(cfg, entries, day(d)), r, 'same day, same riddle');
    }
    if (cfg.id === 'en') assert.ok(kinds.size >= 2, 'English mixes riddle types');
    else assert.deepEqual([...kinds], ['clue'], `${cfg.id}: only thinking riddles (no "missing piece")`);
    assert.ok(kinds.has('clue'), `${cfg.id} has clue riddles`);
  }
});

test('riddle numbers count from 1 November 2026', () => {
  assert.equal(riddleNumber('2026-11-01'), 1);
  assert.equal(riddleNumber('2026-11-28'), 28);
});

import { CLUES } from '../js/riddle-clues.js';

test('clue riddles have exactly one word that fits the clue', () => {
  for (const cfg of [en, hi, kn, ta, ur]) {
    const s = createScript(cfg.script);
    const entries = buildWordList(cfg, s);
    let clues = 0;
    for (let d = 0; d < 365; d++) {
      const r = makeRiddle(cfg, entries, day(d));
      if (r.kind !== 'clue') continue;
      clues++;
      const meanings = r.options.map((o) => {
        const e = entries.find((x) => x.word === o.text);
        return (e.gloss || e.word).toLowerCase();
      });
      const fits = meanings.filter((m) => CLUES[m] === r.prompt);
      assert.equal(fits.length, 1, `${cfg.id} ${day(d)}: ${meanings}`);
    }
    assert.ok(clues > 150, `${cfg.id}: most days are clue riddles (${clues})`);
  }
});

test('clue riddles offer look-alike answers from the same group', () => {
  for (const cfg of [en, hi, kn, ta, ur]) {
    const entries = buildWordList(cfg, createScript(cfg.script));
    let same = 0;
    let total = 0;
    for (let d = 0; d < 90; d++) {
      const r = makeRiddle(cfg, entries, day(d));
      if (r.kind !== 'clue') continue;
      total++;
      const cats = r.options.map((o) => entries.find((e) => e.word === o.text).cat);
      if (cats.every((c) => c === cats[0])) same++;
    }
    assert.ok(same / total >= 0.9, `${cfg.id}: only ${same} of ${total} riddles use one group`);
  }
});
