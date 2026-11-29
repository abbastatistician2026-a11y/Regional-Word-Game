import test from 'node:test';
import assert from 'node:assert/strict';
import { pickVoice, speechText, VOICE_STYLES } from '../js/learn.js';

const voices = [
  { name: 'Hindi India (male)', lang: 'hi-IN' },
  { name: 'Google हिन्दी', lang: 'hi-IN' },
  { name: 'English India', lang: 'en-IN' },
  { name: 'Microsoft Swara Online (Natural) - Hindi (India)', lang: 'hi_IN' },
  { name: 'Tamil', lang: 'ta' },
];

test('picks a male voice in the exact language when the phone has one', () => {
  const v = pickVoice([...voices, { name: 'Microsoft Madhur Online (Natural) - Hindi (India)', lang: 'hi-IN' }], 'hi-IN');
  assert.ok(/madhur/i.test(v.name), v.name);
  assert.equal(pickVoice(voices, 'hi-IN').name, 'Hindi India (male)', 'a male voice beats a better-sounding female one');
  const noMale = voices.filter((v) => !/male/.test(v.name));
  assert.ok(/google|natural/i.test(pickVoice(noMale, 'hi-IN').name), 'otherwise the best quality voice');
  assert.equal(pickVoice(voices, 'en-IN').lang, 'en-IN');
});

test('falls back to the same language in another region, and to none', () => {
  assert.equal(pickVoice(voices, 'ta-IN').name, 'Tamil');
  assert.equal(pickVoice(voices, 'ur-PK'), null);
});

test('natural pitch (no artificial raising); letters are said more slowly', () => {
  for (const s of Object.values(VOICE_STYLES)) {
    assert.ok(s.letterRate < s.rate);
    assert.equal(s.pitch, 1);
  }
  assert.ok(!VOICE_STYLES.kid, 'child-like voice removed');
});

test('speech text: English in lower case, no stray punctuation', () => {
  assert.equal(speechText('“CAT”', { id: 'en' }), 'cat');
  assert.equal(speechText('पानी', { id: 'hi' }), 'पानी');
});
