// Learning helpers: an easy Latin-letter pronunciation guide, spoken pronunciation
// using the phone's own text-to-speech (no audio files to download), and the word book.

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

let voices = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = window.speechSynthesis.getVoices();
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
}

function voiceFor(code) {
  if (!voices.length) loadVoices();
  const lang = code.split('-')[0];
  return voices.find((v) => v.lang.replace('_', '-') === code)
    || voices.find((v) => v.lang.toLowerCase().startsWith(lang));
}

/** Is a voice for this language installed on the phone? */
export function canSpeak(cfg) {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && !!voiceFor(cfg.speech);
}

export function speak(text, cfg) {
  if (!('speechSynthesis' in window)) return false;
  const v = voiceFor(cfg.speech);
  if (!v) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.toLowerCase ? (cfg.id === 'en' ? text.toLowerCase() : text) : text);
  u.voice = v;
  u.lang = v.lang;
  u.rate = 0.8;
  window.speechSynthesis.speak(u);
  return true;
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
