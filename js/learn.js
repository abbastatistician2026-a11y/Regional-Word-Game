// Learning helpers: an easy Latin-letter pronunciation guide, spoken pronunciation
// (optional recorded clips, else the phone's own text-to-speech), and the word book.

// ---------------- Pronunciation guide ----------------

const LABIAL = /^(p|ph|b|bh|m)/;
const SOFT = /^(y|r|l|v|sh|s|h)/;
const NASALS = new Set(['ங', 'ஞ', 'ண', 'ந', 'ம', 'ன']);
const TAMIL_VOICED = { 'க': 'g', 'ச': 's', 'ட': 'd', 'த': 'dh', 'ப': 'b' };
const TAMIL_AFTER_NASAL = { 'க': 'g', 'ச': 'j', 'ட': 'd', 'த': 'd', 'ப': 'b' };

/**
 * Spell a word in simple Latin letters, e.g. पानी -> paanee, ಪುಸ್ತಕ -> pustaka, பொங்கல் -> pongal.
 * Returns '' for languages without a guide (English, Urdu).
 */
export function romanize(word, cfg, script) {
  const R = cfg.roman;
  if (!R) return '';
  const chars = Array.from(script.normalize(word));
  const tokens = []; // { k: 'C'|'V'|'N'|'M', s, ch, dead, schwa }
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const kind = script.kind(c);
    if (kind === 'consonant') {
      let s = R.consonants[c] ?? '';
      if (script.kind(chars[i + 1]) === 'nukta') {
        s = (R.nukta && R.nukta[c]) || s;
        i++;
      }
      const tok = { k: 'C', s, ch: c };
      tokens.push(tok);
      const next = chars[i + 1];
      const nk = next ? script.kind(next) : null;
      if (nk === 'sign') {
        tokens.push({ k: 'V', s: R.signs[next] ?? '' });
        i++;
      } else if (nk === 'virama') {
        tok.dead = true;
        i++;
      } else {
        tokens.push({ k: 'V', s: R.inherent, schwa: true });
      }
    } else if (kind === 'vowel') {
      tokens.push({ k: 'V', s: R.vowels[c] ?? '' });
    } else if (kind === 'modifier') {
      if (R.modifiers && c in R.modifiers) tokens.push({ k: 'M', s: R.modifiers[c] });
      else tokens.push({ k: 'N' }); // anusvara: resolved below
    }
  }

  if (R.schwaDeletion) deleteSchwas(tokens);
  if (R.tamilSounds) tamilSounds(tokens);

  return tokens.map((t, i) => {
    if (t.k !== 'N') return t.s;
    const next = tokens.slice(i + 1).find((x) => x.k === 'C');
    const a = R.anusvara || { labial: 'm', other: 'n', end: 'n' };
    if (!next) return a.end;
    if (LABIAL.test(next.s)) return a.labial;
    if (a.soft && SOFT.test(next.s)) return a.soft;
    return a.other;
  }).join('');
}

/** Hindi drops the short "a" at the end of words and in the middle of some (कमला -> kamlaa). */
function deleteSchwas(tokens) {
  const isV = (t) => t && (t.k === 'V');
  const vowelCount = tokens.filter(isV).length;
  const last = tokens[tokens.length - 1];
  if (last && last.schwa && vowelCount > 1) tokens.pop();
  for (let j = tokens.length - 1; j >= 3; j--) {
    const t = tokens[j];
    if (!t.schwa) continue;
    const prevC = tokens[j - 1];
    const before = tokens[j - 2];
    const nextC = tokens[j + 1];
    const after = tokens[j + 2];
    if (prevC && prevC.k === 'C' && !prevC.dead && before && (isV(before) || before.k === 'N')
        && nextC && nextC.k === 'C' && !nextC.dead && isV(after)) {
      tokens.splice(j, 1);
      j--; // never two deletions in a row
    }
  }
}

/** Tamil letters change sound by position: பொங்கல் pongal, வீடு veedu, சாம்பார் saambaar. */
function tamilSounds(tokens) {
  tokens.forEach((t, i) => {
    if (t.k !== 'C') return;
    const prev = tokens[i - 1];
    const prevC = prev && prev.k === 'C' ? prev : null;
    if (i === 0 && t.ch === 'ச') t.s = 's';
    else if (prevC && prevC.dead && NASALS.has(prevC.ch) && TAMIL_AFTER_NASAL[t.ch]) t.s = TAMIL_AFTER_NASAL[t.ch];
    else if (prev && prev.k === 'V' && !t.dead && TAMIL_VOICED[t.ch]) t.s = TAMIL_VOICED[t.ch];
    // ங் before க and ஞ் before ச are already heard in the next letter: pongal, inji.
    const next = tokens[i + 1];
    if (t.dead && next && next.k === 'C' && ((t.ch === 'ங' && next.ch === 'க') || (t.ch === 'ஞ' && next.ch === 'ச'))) t.s = 'n';
  });
}

// ---------------- Spoken pronunciation ----------------
// 1. If a recorded clip exists (audio/<lang>/index.json lists it), play that: clips can be a real
//    child's voice or a high-quality generated voice (see tools/make-audio.mjs).
// 2. Otherwise use the phone's best voice for the language, tuned by the "Voice" setting:
//    kid   = brighter, child-like pitch, a little slower (the default)
//    clear = normal pitch, slower, for careful listening
//    natural = the voice as it is

export const VOICE_STYLES = {
  kid: { pitch: 1.45, rate: 0.85, letterRate: 0.7 },
  clear: { pitch: 1.05, rate: 0.72, letterRate: 0.6 },
  natural: { pitch: 1, rate: 0.95, letterRate: 0.8 },
};
let voiceStyle = 'kid';
export function setVoiceStyle(style) { if (VOICE_STYLES[style]) voiceStyle = style; }

let voices = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = window.speechSynthesis.getVoices();
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
}

// Higher-quality voices usually carry one of these words in their name.
const GOOD = /(google|neural|natural|enhanced|premium|wavenet|online)/i;
// Lighter, higher voices sound closer to a child once the pitch is raised.
const LIGHT = /(female|woman|girl|child|kid|swara|kalpana|heera|lekha|veena|pallavi|sapna|neerja|valluvar|uzma|seema|gul)/i;

/** Scores every installed voice for a language and returns the best one. */
export function pickVoice(list, code, style = voiceStyle) {
  const want = code.toLowerCase();
  const lang = want.split('-')[0];
  let best = null;
  let bestScore = -1;
  for (const v of list) {
    const vl = String(v.lang || '').replace('_', '-').toLowerCase();
    if (!vl.startsWith(lang)) continue;
    let score = vl === want ? 40 : 20;
    if (GOOD.test(v.name)) score += 15;
    if (style === 'kid' && LIGHT.test(v.name)) score += 6;
    if (/\bmale\b/i.test(v.name) && style === 'kid') score -= 4;
    if (v.default) score += 1;
    if (score > bestScore) { best = v; bestScore = score; }
  }
  return best;
}

function voiceFor(code) {
  if (!voices.length) loadVoices();
  return pickVoice(voices, code);
}

/** Is a voice for this language installed on the phone? */
export function canSpeak(cfg) {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && !!voiceFor(cfg.speech);
}

// Recorded clips: audio/<lang>/index.json is { "<word or letter>": "<file>.mp3", ... }.
const clips = {};
const loaded = {};
function clipList(langId) {
  if (!clips[langId]) {
    clips[langId] = fetch(`audio/${langId}/index.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
      .then((list) => { loaded[langId] = list || {}; return loaded[langId]; });
  }
  return clips[langId];
}
export function preloadClips(langId) { if (typeof fetch === 'function') clipList(langId); }
let player = null;

/** Text the voice reads best: English in lower case (so "CAT" is not spelt out), no stray punctuation. */
export function speechText(text, cfg) {
  let t = String(text).normalize('NFC').replace(/[“”"()·•]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cfg.id === 'en') t = t.toLowerCase();
  return t;
}

export function speak(text, cfg) {
  if (typeof window === 'undefined') return false;
  const t = speechText(text, cfg);
  // Try a recorded clip first; it is only looked up if this language has an index.
  clipList(cfg.id).then((list) => {
    const file = list && list[t];
    if (file) {
      if (player) player.pause();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      player = new Audio(`audio/${cfg.id}/${file}`);
      player.play().catch(() => ttsSpeak(t, cfg));
    } else {
      ttsSpeak(t, cfg);
    }
  });
  const hasClip = !!(loaded[cfg.id] && loaded[cfg.id][t]);
  return hasClip || ('speechSynthesis' in window && !!voiceFor(cfg.speech));
}

function ttsSpeak(t, cfg) {
  if (!('speechSynthesis' in window)) return;
  const v = voiceFor(cfg.speech);
  if (!v) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const st = VOICE_STYLES[voiceStyle];
  const u = new SpeechSynthesisUtterance(t);
  u.voice = v;
  u.lang = v.lang;
  // Single letters are said more slowly so each sound is clear.
  const short = Array.from(t).length <= 3 && !t.includes(' ');
  u.rate = short ? st.letterRate : st.rate;
  u.pitch = st.pitch;
  u.volume = 1;
  // Some Android phones drop an utterance spoken straight after cancel(); a tiny delay avoids it.
  setTimeout(() => { if (synth.paused) synth.resume(); synth.speak(u); }, 60);
}

// ---------------- Word book ----------------

const MAX_WORDS = 3000;

export function wordBookKey(langId) {
  return `rwg:${langId}:wordbook`;
}

/** Add words the player has met (newest first, no repeats). */
export function addToWordBook(store, langId, words) {
  const key = wordBookKey(langId);
  const list = store.get(key, []);
  const fresh = words.filter((w) => w && !list.includes(w));
  if (!fresh.length) return;
  store.set(key, [...fresh.reverse(), ...list].slice(0, MAX_WORDS));
}
