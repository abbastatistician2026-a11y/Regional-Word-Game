// Pure game logic: no DOM access, so it can be tested with Node.

export const CORRECT = 'correct'; // right unit, right place
export const NEAR = 'near'; // right consonant/letter in this place, different vowel sign
export const PRESENT = 'present'; // consonant/letter is elsewhere in the word
export const ABSENT = 'absent';

const ZW = new Set(['‌', '‍']);
const ARABIC_MARKS = /[ً-ٰٟ۪-ۭ]/u;

/**
 * Build the text helpers for one language's script.
 * mode "akshara": units are syllable blocks (consonant cluster + vowel sign + modifiers).
 * mode "alphabet": units are single letters (plus any diacritics), e.g. Urdu.
 */
export function createScript(s) {
  const set = (str) => new Set(Array.from(str || ''));
  const vowels = set(s.vowels);
  const consonants = set(s.consonants);
  const signs = set(s.signs);
  const modifiers = set(s.modifiers);
  const letters = set(s.letters);
  const virama = s.virama || '';
  const nukta = s.nukta || ''; // Devanagari dot below (ज़, ड़): belongs to the consonant before it
  const mode = s.mode || 'akshara';
  const replacements = Object.entries(s.replacements || {});

  function normalize(str) {
    let out = String(str).normalize('NFC');
    if (s.upper) out = out.toUpperCase();
    for (const [from, to] of replacements) out = out.split(from).join(to);
    return out.normalize('NFC').trim();
  }

  function kind(c) {
    if (consonants.has(c)) return 'consonant';
    if (vowels.has(c)) return 'vowel';
    if (letters.has(c)) return 'letter';
    if (signs.has(c)) return 'sign';
    if (modifiers.has(c)) return 'modifier';
    if (virama && c === virama) return 'virama';
    if (nukta && c === nukta) return 'nukta';
    if (ZW.has(c) || ARABIC_MARKS.test(c)) return 'mark';
    return 'other';
  }

  const isMark = (c) => ['sign', 'modifier', 'virama', 'mark', 'nukta'].includes(kind(c));

  function segment(str) {
    const out = [];
    let prevVirama = false;
    for (const c of Array.from(normalize(str))) {
      const k = kind(c);
      if (k === 'consonant') {
        if (mode === 'akshara' && s.conjuncts && prevVirama && out.length) out[out.length - 1] += c;
        else out.push(c);
      } else if (k === 'vowel' || k === 'letter' || k === 'other') {
        out.push(c);
      } else if (out.length) {
        out[out.length - 1] += c;
      } else {
        out.push(c);
      }
      prevVirama = c === virama || (prevVirama && c === '‍');
    }
    return out;
  }

  /** The unit without its vowel sign / modifiers / trailing virama. */
  function base(unit) {
    const cs = Array.from(unit);
    while (cs.length > 1 && isMark(cs[cs.length - 1])) cs.pop();
    return cs.join('');
  }

  /** Letters (consonants, vowels, alphabet letters) inside a unit, used for keyboard colours. */
  function lettersOf(unit) {
    return Array.from(unit).filter((c) => ['consonant', 'vowel', 'letter'].includes(kind(c)));
  }

  function isWellFormedUnit(unit) {
    const cs = Array.from(unit);
    if (!cs.length || isMark(cs[0])) return false;
    return cs.every((c) => kind(c) !== 'other');
  }

  /** Can `key` be typed after `current` without exceeding `length` units? */
  function canAppend(current, key, length) {
    const units = segment(current);
    const chars = Array.from(normalize(current));
    const last = chars[chars.length - 1];
    const lastKind = last ? kind(last) : null;
    switch (kind(key)) {
      case 'consonant':
        if (mode === 'akshara' && s.conjuncts && lastKind === 'virama') return true;
        return units.length < length;
      case 'vowel':
      case 'letter':
        return units.length < length;
      case 'sign':
      case 'virama':
        return lastKind === 'consonant' || lastKind === 'nukta';
      case 'nukta':
        return lastKind === 'consonant';
      case 'modifier':
        return !!last && lastKind !== 'modifier' && lastKind !== 'virama';
      case 'mark':
        return !!last && !isMark(last);
      default:
        return false;
    }
  }

  return { mode, normalize, segment, base, lettersOf, isWellFormedUnit, canAppend, kind, isMark };
}

/** Score a guess against the answer. Both are arrays of units of equal length. */
export function evaluate(guess, answer, script, useNear = true) {
  const n = answer.length;
  const res = new Array(n).fill(ABSENT);
  const used = new Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (guess[i] === answer[i]) {
      res[i] = CORRECT;
      used[i] = true;
    }
  }
  if (useNear) {
    for (let i = 0; i < n; i++) {
      if (res[i] === ABSENT && script.base(guess[i]) === script.base(answer[i])) {
        res[i] = NEAR;
        used[i] = true;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (res[i] !== ABSENT) continue;
    const b = script.base(guess[i]);
    for (let j = 0; j < n; j++) {
      if (!used[j] && script.base(answer[j]) === b) {
        res[i] = PRESENT;
        used[j] = true;
        break;
      }
    }
  }
  return res;
}

const RANK = { [ABSENT]: 1, [PRESENT]: 2, [CORRECT]: 3 };

/** Keyboard key colours from all guesses so far. */
export function keyStates(guesses, evals, answer, script) {
  const answerLetters = new Set(answer.flatMap((u) => script.lettersOf(u)));
  const out = {};
  const bump = (c, st) => {
    if (!out[c] || RANK[st] > RANK[out[c]]) out[c] = st;
  };
  guesses.forEach((g, gi) => {
    g.forEach((unit, i) => {
      const st = evals[gi][i];
      for (const c of script.lettersOf(unit)) {
        if (st === CORRECT || st === NEAR) bump(c, CORRECT);
        else if (answerLetters.has(c)) bump(c, PRESENT);
        else bump(c, ABSENT);
      }
    });
  });
  return out;
}

/** Parse a language's category lists into word entries. */
export function buildWordList(cfg, script) {
  const entries = [];
  const seen = new Set();
  for (const [catId, cat] of Object.entries(cfg.categories)) {
    for (const raw of cat.words) {
      const [w, gloss = ''] = raw.split('|');
      const word = script.normalize(w);
      if (!word || seen.has(word)) continue;
      seen.add(word);
      const units = script.segment(word);
      entries.push({ word, gloss: gloss.trim(), cat: catId, units });
    }
  }
  return entries;
}

export function tierFor(level, tiers) {
  let t = tiers[0];
  for (const x of tiers) if (level >= x.from) t = x;
  return t;
}

/** Entries with one of the wanted lengths; if none exist, the closest length available. */
export function poolFor(entries, lengths) {
  const pool = entries.filter((e) => lengths.includes(e.units.length));
  if (pool.length) return pool;
  const avail = [...new Set(entries.map((e) => e.units.length))];
  const target = lengths[0];
  avail.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
  return entries.filter((e) => e.units.length === avail[0]);
}

/** Pick an unused word for this tier. Returns { entry, used } with the updated used list. */
export function pickWord(entries, tier, used, rand = Math.random) {
  const pool = poolFor(entries, tier.lengths);
  const usedSet = new Set(used);
  let candidates = pool.filter((e) => !usedSet.has(e.word));
  let nextUsed = used;
  if (!candidates.length) {
    // Every word of these lengths has been played: start that pool again.
    const poolWords = new Set(pool.map((e) => e.word));
    nextUsed = used.filter((w) => !poolWords.has(w));
    candidates = pool;
  }
  const entry = candidates[Math.floor(rand() * candidates.length)];
  return { entry, used: [...nextUsed, entry.word] };
}

export function hashString(str) {
  let h = 2166136261;
  for (const c of str) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function localDateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const DAILY_EPOCH = Date.UTC(2026, 10, 1);

export function dailyNumber(d = new Date()) {
  const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.floor((today - DAILY_EPOCH) / 86400000) + 1;
}

export function dailyEntry(entries, lengths, langId, d = new Date()) {
  const pool = poolFor(entries, lengths);
  return pool[hashString(`${langId}:${localDateKey(d)}`) % pool.length];
}

export const EMOJI = {
  normal: { correct: '🟩', near: '🟦', present: '🟨', absent: '⬛' },
  contrast: { correct: '🟧', near: '🟪', present: '🟦', absent: '⬛' },
};

export function shareGrid(evals, { rtl = false, contrast = false } = {}) {
  const map = contrast ? EMOJI.contrast : EMOJI.normal;
  return evals
    .map((row) => {
      const cells = row.map((s) => map[s]);
      if (rtl) cells.reverse();
      return cells.join('');
    })
    .join('\n');
}

export const BADGES = [10, 25, 50, 100, 250, 500, 1000];

/** Small deterministic random generator, so a level's puzzle is the same after a reload. */
export function seededRandom(seed) {
  let a = typeof seed === 'number' ? seed : hashString(String(seed));
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
