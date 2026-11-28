import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createScript, evaluate, keyStates, buildWordList, pickWord, tierFor, shareGrid,
  CORRECT, NEAR, PRESENT, ABSENT,
} from '../js/engine.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';
import en from '../js/lang/en.js';
import hi from '../js/lang/hi.js';

const K = createScript(kn.script);
const T = createScript(ta.script);
const U = createScript(ur.script);

test('Kannada conjuncts stay in one akshara', () => {
  assert.deepEqual(K.segment('ಪುಸ್ತಕ'), ['ಪು', 'ಸ್ತ', 'ಕ']);
  assert.deepEqual(K.segment('ಅಮ್ಮ'), ['ಅ', 'ಮ್ಮ']);
  assert.deepEqual(K.segment('ಸಂತೋಷ'), ['ಸಂ', 'ತೋ', 'ಷ']);
});

test('Tamil pulli letters are separate tiles', () => {
  assert.deepEqual(T.segment('அம்மா'), ['அ', 'ம்', 'மா']);
  assert.deepEqual(T.segment('தண்ணீர்'), ['த', 'ண்', 'ணீ', 'ர்']);
});

test('Urdu counts letters and normalises Arabic look-alikes', () => {
  assert.deepEqual(U.segment('کتاب'), ['ک', 'ت', 'ا', 'ب']);
  assert.equal(U.normalize('كتاب'), 'کتاب');
});

test('base strips vowel signs, modifiers and trailing virama', () => {
  assert.equal(K.base('ಕೊಂ'), 'ಕ');
  assert.equal(K.base('ಸ್ತ'), 'ಸ್ತ');
  assert.equal(T.base('ம்'), 'ம');
});

test('evaluate: correct, near, present, absent', () => {
  // answer ಕ ರ ಡಿ (bear); guess ಕಾ ಡ ಲ
  const r = evaluate(['ಕಾ', 'ಡ', 'ಲ'], ['ಕ', 'ರ', 'ಡಿ'], K);
  assert.deepEqual(r, [NEAR, PRESENT, ABSENT]);
  assert.deepEqual(evaluate(['ಕ', 'ರ', 'ಡಿ'], ['ಕ', 'ರ', 'ಡಿ'], K), [CORRECT, CORRECT, CORRECT]);
});

test('evaluate does not count a letter twice', () => {
  // answer ب ا ل, guess ل ل ل -> only one match
  assert.deepEqual(evaluate(['ل', 'ل', 'ل'], ['ب', 'ا', 'ل'], U, false), [ABSENT, ABSENT, CORRECT]);
  assert.deepEqual(evaluate(['ل', 'ب', 'ب'], ['ب', 'ا', 'ل'], U, false), [PRESENT, PRESENT, ABSENT]);
});

test('typing rules', () => {
  assert.equal(K.canAppend('', 'ಾ', 3), false, 'vowel sign needs a consonant');
  assert.equal(K.canAppend('ಕ', 'ಾ', 3), true);
  assert.equal(K.canAppend('ಕಾ', 'ಿ', 3), false, 'only one vowel sign');
  assert.equal(K.canAppend('ಕಾಡ', 'ಕ', 2), false, 'row full');
  assert.equal(K.canAppend('ಕಾಡ್', 'ಕ', 2), true, 'conjunct joins last akshara');
  assert.equal(T.canAppend('அம்', 'ம', 2), false, 'Tamil pulli does not join');
});

test('keyboard states', () => {
  const ans = ['ಕ', 'ರ', 'ಡಿ'];
  const g = [['ಕಾ', 'ಡ', 'ಲ']];
  const ks = keyStates(g, [evaluate(g[0], ans, K)], ans, K);
  assert.equal(ks['ಕ'], CORRECT);
  assert.equal(ks['ಡ'], PRESENT);
  assert.equal(ks['ಲ'], ABSENT);
});

test('pickWord does not repeat until the pool is used up', () => {
  const entries = buildWordList(kn, K);
  const tier = tierFor(1, kn.tiers);
  const poolSize = entries.filter((e) => tier.lengths.includes(e.units.length)).length;
  let used = [];
  const seen = new Set();
  for (let i = 0; i < poolSize; i++) {
    const r = pickWord(entries, tier, used);
    assert.ok(!seen.has(r.entry.word));
    seen.add(r.entry.word);
    used = r.used;
  }
  const again = pickWord(entries, tier, used);
  assert.ok(seen.has(again.entry.word));
  assert.equal(again.used.length, 1);
});

test('share grid reverses rows for RTL', () => {
  assert.equal(shareGrid([[CORRECT, ABSENT]]), '🟩⬛');
  assert.equal(shareGrid([[CORRECT, ABSENT]], { rtl: true }), '⬛🟩');
});

test('all languages build word lists', () => {
  for (const [cfg, s] of [[kn, K], [ta, T], [ur, U], [en, createScript(en.script)], [hi, createScript(hi.script)]]) {
    const list = buildWordList(cfg, s);
    assert.ok(list.length > 300, cfg.id);
    for (const e of list) assert.ok(e.units.every((u) => s.isWellFormedUnit(u)), e.word);
  }
});

test('Hindi: conjuncts, nukta letters and optional nukta', () => {
  const H = createScript(hi.script);
  assert.deepEqual(H.segment('दोस्त'), ['दो', 'स्त']);
  assert.deepEqual(H.segment('लड़की'), ['ल', 'ड़', 'की']);
  assert.equal(H.normalize('\u095B'), 'ज\u093C', 'precomposed ज़ becomes ज + nukta');
  assert.deepEqual(evaluate(['मे', 'ज'], ['मे', 'ज़'], H), [CORRECT, NEAR], 'ज for ज़ gets the near clue');
  assert.equal(H.canAppend('ल', '़', 3), true);
  assert.equal(H.canAppend('लड़', 'ी', 3), true, 'vowel sign after nukta');
  assert.equal(H.canAppend('ला', '़', 3), false);
});
