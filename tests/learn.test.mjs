import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScript, buildWordList } from '../js/engine.js';
import { romanize } from '../js/learn.js';
import hi from '../js/lang/hi.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';

const H = createScript(hi.script);
const K = createScript(kn.script);
const T = createScript(ta.script);
const r = (w, cfg, s) => romanize(w, cfg, s);

test('Hindi pronunciation guide', () => {
  const cases = {
    'पानी': 'paanee', 'घर': 'ghar', 'दोस्त': 'dost', 'समय': 'samay', 'नमस्ते': 'namaste',
    'कुत्ता': 'kuttaa', 'लड़का': 'larkaa', 'सरकार': 'sarkaar', 'बंदर': 'bandar', 'चंपा': 'champaa',
    'आँख': 'aankh', 'किताब': 'kitaab', 'हाथी': 'haathee', 'मेज़': 'mez', 'सब्ज़ी': 'sabzee',
  };
  for (const [w, want] of Object.entries(cases)) assert.equal(r(w, hi, H), want, w);
});

test('Kannada pronunciation guide', () => {
  const cases = { 'ಪುಸ್ತಕ': 'pustaka', 'ಮನೆ': 'mane', 'ಸಿಂಹ': 'simha', 'ನೀರು': 'neeru', 'ಅಮ್ಮ': 'amma', 'ದುಃಖ': 'duhkha' };
  for (const [w, want] of Object.entries(cases)) assert.equal(r(w, kn, K), want, w);
});

test('Tamil pronunciation guide follows Tamil sound rules', () => {
  const cases = {
    'அம்மா': 'ammaa', 'பொங்கல்': 'pongal', 'வீடு': 'veedu', 'சாம்பார்': 'saambaar',
    'குழந்தை': 'kuzhandai', 'தண்ணீர்': 'thanneer', 'இஞ்சி': 'inji', 'பக்கம்': 'pakkam',
  };
  for (const [w, want] of Object.entries(cases)) assert.equal(r(w, ta, T), want, w);
});

test('every word in Hindi, Kannada and Tamil gets a guide; Urdu gets none', () => {
  for (const [cfg, s] of [[hi, H], [kn, K], [ta, T]]) {
    for (const e of buildWordList(cfg, s)) assert.match(r(e.word, cfg, s), /^[a-zēō]+$/, `${cfg.id} ${e.word}`);
  }
  assert.equal(r('کتاب', ur, createScript(ur.script)), '');
});
