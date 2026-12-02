import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScript, buildWordList } from '../js/engine.js';
import { COURSES, courseDays, OLD_TO_NEW } from '../js/course-data.js';
import { buildLesson, lessonResult } from '../js/course-engine.js';
import hi from '../js/lang/hi.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';

const LANGS = { hi, kn, ta, ur };

test('course lengths: short lessons of at most 3 letters', () => {
  assert.equal(courseDays('hi'), 23);
  assert.equal(courseDays('kn'), 25);
  assert.equal(courseDays('ta'), 18);
  assert.equal(courseDays('ur'), 17);
  assert.equal(courseDays('en'), 0, 'English needs no script course');
  for (const c of Object.values(COURSES)) {
    for (const l of c.lessons) if (l.kind === 'letters' || l.kind === 'signs') assert.ok(l.items.length >= 1 && l.items.length <= 3, l.title);
  }
});

test('old lesson numbers move to the start of the same lessons', () => {
  for (const [id, map] of Object.entries(OLD_TO_NEW)) {
    for (let i = 1; i < map.length; i++) assert.ok(map[i] > map[i - 1], id);
    assert.equal(map[map.length - 1], courseDays(id), `${id}: a finished course stays finished`);
  }
});

test('new letters are hooked to words the learner already knows', () => {
  for (const [id, cfg] of Object.entries(LANGS)) {
    const script = createScript(cfg.script);
    const entries = buildWordList(cfg, script);
    let anchored = 0;
    COURSES[id].lessons.forEach((_, i) => {
      const { steps } = buildLesson(id, cfg, script, entries, i, {}, 'a');
      for (const s of steps.filter((x) => x.type === 'meet' && x.anchor)) {
        anchored++;
        assert.ok(s.anchor.units[s.anchor.hit].includes(s.char), `${id}: highlighted part holds the letter`);
      }
      for (const s of steps.filter((x) => x.type === 'spot')) {
        assert.equal(s.units.filter((u) => u.includes(s.char)).length, 1, `${id}: only one part holds the letter`);
      }
    });
    assert.ok(anchored >= 15, `${id}: only ${anchored} letters have a known word`);
  }
});

test('every script letter on the keyboard is taught', () => {
  for (const [id, cfg] of Object.entries(LANGS)) {
    const taught = new Set(COURSES[id].lessons.flatMap((l) => l.items.map((i) => i.char)));
    const s = cfg.script;
    const all = [...Array.from(s.vowels || ''), ...Array.from(s.consonants || ''), ...Array.from(s.letters || '')];
    const rare = new Set(['ऑ', 'ङ', 'ञ', 'ऋ', 'ಋ', 'ಙ', 'ಞ', 'ۂ', 'ئ', 'ؤ', 'ಢ', 'ಝ']);
    const missing = all.filter((c) => !taught.has(c) && !rare.has(c));
    assert.deepEqual(missing, [], `${id} letters not taught`);
  }
});

test('every lesson builds playable steps with exactly one right answer', () => {
  for (const [id, cfg] of Object.entries(LANGS)) {
    const script = createScript(cfg.script);
    const entries = buildWordList(cfg, script);
    COURSES[id].lessons.forEach((_, i) => {
      for (const seed of ['a', 'b', 'c']) {
        const { steps } = buildLesson(id, cfg, script, entries, i, {}, seed);
        const questions = steps.filter((s) => s.type !== 'meet' && s.type !== 'match');
        assert.ok(questions.length >= 4, `${id} lesson ${i + 1} has ${questions.length} questions`);
        for (const s of questions) {
          assert.ok(s.options.length >= 3, `${id} lesson ${i + 1}: too few options`);
          assert.equal(s.options.filter((o) => o === s.answer).length, 1, `${id} lesson ${i + 1}: answer once`);
          assert.equal(new Set(s.options).size, s.options.length, `${id} lesson ${i + 1}: duplicate options ${s.options}`);
        }
        for (const m of steps.filter((s) => s.type === 'match')) {
          assert.equal(new Set(m.pairs.map((p) => p[1])).size, m.pairs.length, `${id} lesson ${i + 1}: match sounds must differ`);
        }
      }
    });
  }
});

test('lesson stars', () => {
  assert.deepEqual(lessonResult(19, 20), { accuracy: 0.95, stars: 3, passed: true });
  assert.equal(lessonResult(6, 10).passed, false);
});
