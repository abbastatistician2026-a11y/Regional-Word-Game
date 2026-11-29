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

test('picks a high-quality voice in the exact language', () => {
  const v = pickVoice(voices, 'hi-IN', 'kid');
  assert.ok(/google|natural/i.test(v.name), v.name);
  assert.equal(pickVoice(voices, 'en-IN').lang, 'en-IN');
});

test('falls back to the same language in another region, and to none', () => {
  assert.equal(pickVoice(voices, 'ta-IN').name, 'Tamil');
  assert.equal(pickVoice(voices, 'ur-PK'), null);
});

test('child-like style raises the pitch; letters are said more slowly', () => {
  for (const s of Object.values(VOICE_STYLES)) assert.ok(s.letterRate < s.rate);
  assert.ok(VOICE_STYLES.kid.pitch > VOICE_STYLES.natural.pitch);
});

test('speech text: English in lower case, no stray punctuation', () => {
  assert.equal(speechText('“CAT”', { id: 'en' }), 'cat');
  assert.equal(speechText('पानी', { id: 'hi' }), 'पानी');
});
