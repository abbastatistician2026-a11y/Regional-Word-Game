// Makes recorded pronunciation clips for every word and course letter, so the app plays a
// calm, clear male voice instead of the phone's own voice (which differs from phone to phone,
// and is often missing for Urdu).
//
// Uses Google Cloud Text-to-Speech with YOUR OWN API key (the first 1 million characters a month
// of WaveNet voices are free at the time of writing; all words in one language are far fewer).
//
//   GOOGLE_TTS_KEY=xxxx node tools/make-audio.mjs ta        # one language
//   GOOGLE_TTS_KEY=xxxx node tools/make-audio.mjs all       # every language
//   node tools/make-audio.mjs list ta                       # list what to record (no key needed)
//
// Options (environment variables):
//   PITCH=0      semitones (0 = natural; -2 sounds a little deeper)
//   RATE=0.9     speaking speed (letters are always said a little slower)
//   VOICE=ta-IN-Wavenet-B   a specific voice name (see the list in the Google Cloud console)
//
// Output: audio/<lang>/<n>.mp3 and audio/<lang>/index.json ({ "word": "n.mp3" }).
// Files that already exist are skipped, so you can stop and run it again.
// Real recordings (for example a child reading the words) can be used instead: put the mp3 files
// in audio/<lang>/ and list them in index.json in the same way. See docs/VOICE-AND-AUDIO.md.
import fs from 'node:fs';
import path from 'node:path';
import { createScript, buildWordList } from '../js/engine.js';
import { COURSES } from '../js/course-data.js';
import { speechText } from '../js/learn.js';
import en from '../js/lang/en.js';
import hi from '../js/lang/hi.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';

const LANGS = { en, hi, kn, ta, ur };
// Google's language codes (Urdu voices are listed under India).
const CODE = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', ta: 'ta-IN', ur: 'ur-IN' };
const key = process.env.GOOGLE_TTS_KEY;
const pitch = Number(process.env.PITCH ?? 0);
const rate = Number(process.env.RATE ?? 0.9);
// Male WaveNet voices for each language. If one is not available, any male voice is used.
const MALE_VOICE = { en: 'en-IN-Wavenet-B', hi: 'hi-IN-Wavenet-B', kn: 'kn-IN-Wavenet-B', ta: 'ta-IN-Wavenet-B', ur: 'ur-IN-Wavenet-B' };
const which = process.argv[2];

// node tools/make-audio.mjs list ta  → prints every word and letter to record, one per line.
if (which === 'list') {
  const cfg = LANGS[process.argv[3]];
  if (!cfg) { console.log('Usage: node tools/make-audio.mjs list <ta|en|hi|kn|ur>'); process.exit(1); }
  for (const text of textsFor(cfg).keys()) console.log(text);
  process.exit(0);
}

if (!key || !which) {
  console.log('Usage: GOOGLE_TTS_KEY=your-key node tools/make-audio.mjs <ta|en|hi|kn|ur|all>');
  process.exit(1);
}

/** Every text the app can speak in a language: words, course letters and letters with signs. */
function textsFor(cfg) {
  const script = createScript(cfg.script);
  const out = new Map(); // text -> isLetter
  for (const e of buildWordList(cfg, script)) out.set(speechText(e.word, cfg), false);
  const course = COURSES[cfg.id];
  if (course) {
    for (const lesson of course.lessons) {
      for (const item of lesson.items) {
        if (lesson.kind === 'letters') out.set(speechText(item.char, cfg), true);
        if (lesson.kind === 'signs') out.set(speechText(course.base + item.char, cfg), true);
      }
    }
  }
  return out;
}

async function synth(text, langId, isLetter, voiceName = process.env.VOICE || MALE_VOICE[langId]) {
  const voice = { languageCode: CODE[langId], ssmlGender: 'MALE' };
  if (voiceName) voice.name = voiceName;
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice,
      audioConfig: { audioEncoding: 'MP3', pitch, speakingRate: isLetter ? rate * 0.8 : rate, sampleRateHertz: 24000 },
    }),
  });
  // The named voice may not exist for this language: try again with any male voice.
  if (res.status === 400 && voiceName && !process.env.VOICE) return synth(text, langId, isLetter, null);
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return Buffer.from((await res.json()).audioContent, 'base64');
}

async function makeLanguage(langId) {
  const cfg = LANGS[langId];
  if (!cfg) throw new Error(`Unknown language: ${langId}`);
  const dir = path.join('audio', langId);
  fs.mkdirSync(dir, { recursive: true });
  const indexFile = path.join(dir, 'index.json');
  const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
  let n = Object.keys(index).length;
  let made = 0;
  for (const [text, isLetter] of textsFor(cfg)) {
    if (index[text] && fs.existsSync(path.join(dir, index[text]))) continue;
    const file = `${++n}.mp3`;
    try {
      fs.writeFileSync(path.join(dir, file), await synth(text, langId, isLetter));
      index[text] = file;
      made++;
      if (made % 25 === 0) fs.writeFileSync(indexFile, JSON.stringify(index));
    } catch (e) {
      console.error(`${langId} "${text}": ${e.message}`);
      if (/40[13]/.test(e.message)) break; // wrong key or API not enabled
    }
  }
  fs.writeFileSync(indexFile, JSON.stringify(index));
  const bytes = fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0);
  console.log(`${cfg.name}: ${made} new clips, ${Object.keys(index).length} in total, ${(bytes / 1048576).toFixed(1)} MB`);
}

for (const id of which === 'all' ? Object.keys(LANGS) : [which]) await makeLanguage(id);
console.log('Done. Bump VERSION in sw.js so phones fetch the new index files.');
