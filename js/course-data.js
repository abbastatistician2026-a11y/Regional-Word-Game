// Script Course content: letters, their sounds, and lessons (one lesson a day).
// Each letter: [character, sound, hint]. Letters in the same `alike` group sound the same or
// nearly the same, so they are never offered as the "wrong" choice for each other.
// Sign lessons teach vowel signs on a base consonant (क + ा = का).

const L = (char, sound, hint = '') => ({ char, sound, hint });

const RAW = {
  hi: {
    script: 'Devanagari',
    base: 'क',
    alike: [['श', 'ष'], ['ण', 'न'], ['ऋ', 'ृ'], ['ङ', 'ं', 'ँ'], ['ओ', 'ऑ']],
    lessons: [
      { title: 'First vowels', kind: 'letters', items: [L('अ', 'a', 'like "a" in about'), L('आ', 'aa', 'like "a" in father'), L('इ', 'i', 'like "i" in sit'), L('ई', 'ee', 'like "ee" in see'), L('उ', 'u', 'like "u" in put'), L('ऊ', 'oo', 'like "oo" in food')] },
      { title: 'More vowels', kind: 'letters', items: [L('ए', 'e', 'like "ay" in say'), L('ऐ', 'ai', 'like "a" in cat'), L('ओ', 'o', 'like "o" in go'), L('औ', 'au', 'like "aw" in saw'), L('ऋ', 'ri', 'like "ri" in rich'), L('ऑ', 'o (short)', 'like "o" in hot')] },
      { title: 'Consonants: k, g, ch, j', kind: 'letters', items: [L('क', 'ka'), L('ख', 'kha', 'k with a puff of air'), L('ग', 'ga'), L('घ', 'gha', 'g with a puff of air'), L('च', 'cha'), L('छ', 'chha', 'ch with a puff of air'), L('ज', 'ja'), L('झ', 'jha', 'j with a puff of air')] },
      { title: 'Hard and soft t, d, n', kind: 'letters', items: [L('ट', 'Ta', 'hard t, tongue curled back'), L('ठ', 'Tha', 'hard t with a puff of air'), L('ड', 'Da', 'hard d, tongue curled back'), L('ढ', 'Dha', 'hard d with a puff of air'), L('ण', 'Na', 'hard n, tongue curled back'), L('त', 'ta', 'soft t, tongue on the teeth'), L('थ', 'tha', 'soft t with a puff of air'), L('द', 'da', 'soft d, tongue on the teeth'), L('ध', 'dha', 'soft d with a puff of air'), L('न', 'na')] },
      { title: 'Consonants: p, b, m, y, r, l, v', kind: 'letters', items: [L('प', 'pa'), L('फ', 'pha', 'p with a puff of air (often said f)'), L('ब', 'ba'), L('भ', 'bha', 'b with a puff of air'), L('म', 'ma'), L('य', 'ya'), L('र', 'ra'), L('ल', 'la'), L('व', 'va', 'between v and w')] },
      { title: 'Sh, s, h and dotted letters', kind: 'letters', items: [L('श', 'sha'), L('ष', 'sha (ष)', 'sounds almost like श'), L('स', 'sa'), L('ह', 'ha'), L('ड़', 'Ra', 'quick flapped r, as in लड़का'), L('ढ़', 'Rha', 'flapped r with a puff of air'), L('ज़', 'za', 'z sound'), L('फ़', 'fa', 'f sound')] },
      { title: 'Vowel signs 1', kind: 'signs', items: [L('ा', 'aa'), L('ि', 'i', 'written before the letter, said after it'), L('ी', 'ee'), L('ु', 'u'), L('ू', 'oo')] },
      { title: 'Vowel signs 2', kind: 'signs', items: [L('े', 'e'), L('ै', 'ai'), L('ो', 'o'), L('ौ', 'au'), L('ं', 'n / m', 'a nasal sound, the dot on top'), L('ृ', 'ri')] },
      { title: 'Joining letters', kind: 'join', items: [L('्', 'no vowel', 'the little slash removes the "a" so letters join: स + ् + त = स्त')] },
      { title: 'Read real words', kind: 'read', items: [] },
    ],
  },
  kn: {
    script: 'Kannada',
    base: 'ಕ',
    alike: [['ಣ', 'ನ'], ['ಶ', 'ಷ'], ['ಋ', 'ೃ'], ['ಳ', 'ಲ']],
    lessons: [
      { title: 'First vowels', kind: 'letters', items: [L('ಅ', 'a', 'like "a" in about'), L('ಆ', 'aa', 'like "a" in father'), L('ಇ', 'i', 'like "i" in sit'), L('ಈ', 'ee', 'like "ee" in see'), L('ಉ', 'u', 'like "u" in put'), L('ಊ', 'oo', 'like "oo" in food'), L('ಋ', 'ru', 'like "ru" in rude, short')] },
      { title: 'More vowels', kind: 'letters', items: [L('ಎ', 'e', 'short e, like "e" in bed'), L('ಏ', 'ē', 'long e, like "ay" in say'), L('ಐ', 'ai', 'like "ai" in aisle'), L('ಒ', 'o', 'short o'), L('ಓ', 'ō', 'long o, like "o" in go'), L('ಔ', 'au', 'like "ow" in cow')] },
      { title: 'Consonants: k, g, ch, j', kind: 'letters', items: [L('ಕ', 'ka'), L('ಖ', 'kha', 'k with a puff of air'), L('ಗ', 'ga'), L('ಘ', 'gha', 'g with a puff of air'), L('ಙ', 'nga'), L('ಚ', 'cha'), L('ಛ', 'chha', 'ch with a puff of air'), L('ಜ', 'ja'), L('ಝ', 'jha', 'j with a puff of air'), L('ಞ', 'nya')] },
      { title: 'Hard and soft t, d, n', kind: 'letters', items: [L('ಟ', 'Ta', 'hard t, tongue curled back'), L('ಠ', 'Tha', 'hard t with a puff of air'), L('ಡ', 'Da', 'hard d, tongue curled back'), L('ಢ', 'Dha', 'hard d with a puff of air'), L('ಣ', 'Na', 'hard n, tongue curled back'), L('ತ', 'ta', 'soft t, tongue on the teeth'), L('ಥ', 'tha', 'soft t with a puff of air'), L('ದ', 'da', 'soft d'), L('ಧ', 'dha', 'soft d with a puff of air'), L('ನ', 'na')] },
      { title: 'Consonants: p, b, m, y, r, l, v', kind: 'letters', items: [L('ಪ', 'pa'), L('ಫ', 'pha', 'p with a puff of air'), L('ಬ', 'ba'), L('ಭ', 'bha', 'b with a puff of air'), L('ಮ', 'ma'), L('ಯ', 'ya'), L('ರ', 'ra'), L('ಲ', 'la'), L('ವ', 'va')] },
      { title: 'Sh, s, h and hard L', kind: 'letters', items: [L('ಶ', 'sha'), L('ಷ', 'sha (ಷ)', 'sounds almost like ಶ'), L('ಸ', 'sa'), L('ಹ', 'ha'), L('ಳ', 'La', 'hard l, tongue curled back')] },
      { title: 'Vowel signs 1', kind: 'signs', items: [L('ಾ', 'aa'), L('ಿ', 'i'), L('ೀ', 'ee'), L('ು', 'u'), L('ೂ', 'oo'), L('ೃ', 'ru')] },
      { title: 'Vowel signs 2', kind: 'signs', items: [L('ೆ', 'e'), L('ೇ', 'ē'), L('ೈ', 'ai'), L('ೊ', 'o'), L('ೋ', 'ō'), L('ೌ', 'au'), L('ಂ', 'm / n', 'a nasal sound, the small circle')] },
      { title: 'Joining letters', kind: 'join', items: [L('್', 'no vowel', 'the virama removes the "a"; the next letter is written small underneath: ಸ + ್ + ತ = ಸ್ತ')] },
      { title: 'Read real words', kind: 'read', items: [] },
    ],
  },
  ta: {
    script: 'Tamil',
    base: 'க',
    alike: [['ந', 'ன', 'ண'], ['ல', 'ள', 'ழ'], ['ர', 'ற'], ['ஸ', 'ச']],
    lessons: [
      { title: 'First vowels', kind: 'letters', items: [L('அ', 'a', 'like "a" in about'), L('ஆ', 'aa', 'like "a" in father'), L('இ', 'i', 'like "i" in sit'), L('ஈ', 'ee', 'like "ee" in see'), L('உ', 'u', 'like "u" in put'), L('ஊ', 'oo', 'like "oo" in food')] },
      { title: 'More vowels', kind: 'letters', items: [L('எ', 'e', 'short e, like "e" in bed'), L('ஏ', 'ē', 'long e, like "ay" in say'), L('ஐ', 'ai', 'like "ai" in aisle'), L('ஒ', 'o', 'short o'), L('ஓ', 'ō', 'long o, like "o" in go'), L('ஔ', 'au', 'like "ow" in cow'), L('ஃ', 'h (ஃ)', 'a special letter, a soft h')] },
      { title: 'Consonants 1', kind: 'letters', items: [L('க', 'ka', 'k, or g between vowels'), L('ங', 'nga'), L('ச', 'cha / sa', 'often s at the start of a word'), L('ஞ', 'nya'), L('ட', 'Ta', 'hard t, or d between vowels'), L('ண', 'Na', 'hard n, tongue curled back')] },
      { title: 'Consonants 2', kind: 'letters', items: [L('த', 'tha', 'soft t, tongue on the teeth'), L('ந', 'na', 'n, mostly at the start of words'), L('ப', 'pa', 'p, or b between vowels'), L('ம', 'ma'), L('ய', 'ya'), L('ர', 'ra', 'soft r')] },
      { title: 'Special Tamil letters', kind: 'letters', items: [L('ல', 'la'), L('வ', 'va'), L('ழ', 'zha', 'the special Tamil sound: tongue curled far back, between r and l'), L('ள', 'La', 'hard l, tongue curled back'), L('ற', 'Ra', 'strong rolled r'), L('ன', 'na (ன)', 'n inside or at the end of words')] },
      { title: 'Borrowed letters and pulli', kind: 'letters', items: [L('ஜ', 'ja'), L('ஷ', 'sha'), L('ஸ', 'sa'), L('ஹ', 'ha'), L('்', 'no vowel (pulli)', 'the dot removes the "a": க் = k')] },
      { title: 'Vowel signs 1', kind: 'signs', items: [L('ா', 'aa'), L('ி', 'i'), L('ீ', 'ee'), L('ு', 'u'), L('ூ', 'oo')] },
      { title: 'Vowel signs 2', kind: 'signs', items: [L('ெ', 'e', 'written before the letter'), L('ே', 'ē', 'written before the letter'), L('ை', 'ai', 'written before the letter'), L('ொ', 'o', 'around the letter'), L('ோ', 'ō', 'around the letter'), L('ௌ', 'au')] },
      { title: 'Read real words', kind: 'read', items: [] },
    ],
  },
  ur: {
    script: 'Urdu (Nastaliq / Naskh)',
    base: null,
    alike: [['ث', 'س', 'ص'], ['ذ', 'ز', 'ض', 'ظ'], ['ت', 'ط'], ['ح', 'ہ', 'ھ'], ['ا', 'آ', 'ع'], ['ء', 'ع'], ['ی', 'ے']],
    lessons: [
      { title: 'Alif to Se', kind: 'letters', items: [L('ا', 'a / aa', 'alif: a long "a", or carries a vowel'), L('آ', 'aa', 'alif madd: a long "aa"'), L('ب', 'b', 'be'), L('پ', 'p', 'pe'), L('ت', 't', 'te: soft t'), L('ٹ', 'T', 'ṭe: hard t, tongue curled back'), L('ث', 's (ث)', 'se: an s sound')] },
      { title: 'Jeem to Zaal', kind: 'letters', items: [L('ج', 'j', 'jeem'), L('چ', 'ch', 'che'), L('ح', 'h (ح)', 'bari he: a breathy h'), L('خ', 'kh', 'khe: a throaty sound, like "ch" in Scottish loch'), L('د', 'd', 'daal: soft d'), L('ڈ', 'D', 'ḍaal: hard d, tongue curled back'), L('ذ', 'z (ذ)', 'zaal: a z sound')] },
      { title: 'Re to Sheen', kind: 'letters', items: [L('ر', 'r', 're'), L('ڑ', 'R', 'ṛe: quick flapped r'), L('ز', 'z', 'ze'), L('ژ', 'zh', 'zhe: like "s" in measure'), L('س', 's', 'seen'), L('ش', 'sh', 'sheen')] },
      { title: 'Suaad to Ghain', kind: 'letters', items: [L('ص', 's (ص)', 'suaad: an s sound'), L('ض', 'z (ض)', 'zuaad: a z sound'), L('ط', 't (ط)', 'toe: a t sound'), L('ظ', 'z (ظ)', 'zoe: a z sound'), L('ع', 'ʿain', 'ain: often silent, or a short "a"'), L('غ', 'gh', 'ghain: a soft gargled g')] },
      { title: 'Fe to Noon', kind: 'letters', items: [L('ف', 'f', 'fe'), L('ق', 'q', 'qaaf: k from deep in the throat'), L('ک', 'k', 'kaaf'), L('گ', 'g', 'gaaf'), L('ل', 'l', 'laam'), L('م', 'm', 'meem'), L('ن', 'n', 'noon')] },
      { title: 'The last letters', kind: 'letters', items: [L('ں', 'ñ', 'noon ghunna: a nasal sound, as in ماں'), L('و', 'v / oo / o', 'vao'), L('ہ', 'h', 'choti he'), L('ھ', 'h (ھ)', 'do-chashmi he: adds breath, as in بھ = bh'), L('ء', 'ʾ', 'hamza: a small catch in the voice'), L('ی', 'y / ee', 'choti ye'), L('ے', 'e / ai', 'bari ye: at the end of words')] },
      { title: 'Letters join: read real words', kind: 'read', items: [] },
    ],
  },
};

// Short lessons: each letters/signs lesson above is split into parts of 2–3 letters, so a lesson
// takes a few minutes. OLD_TO_NEW maps a lesson number from before the split to the new one.
const MAX_PER_LESSON = 3;
export const COURSES = {};
export const OLD_TO_NEW = {};
for (const [id, course] of Object.entries(RAW)) {
  const lessons = [];
  const map = [];
  for (const l of course.lessons) {
    map.push(lessons.length);
    const n = l.items.length;
    if ((l.kind === 'letters' || l.kind === 'signs') && n > MAX_PER_LESSON) {
      const parts = Math.ceil(n / MAX_PER_LESSON);
      const base = Math.floor(n / parts);
      const extra = n % parts;
      let at = 0;
      for (let i = 0; i < parts; i++) {
        const size = base + (i < extra ? 1 : 0);
        lessons.push({ ...l, title: `${l.title} · part ${i + 1}`, items: l.items.slice(at, at + size), group: l.title });
        at += size;
      }
    } else {
      lessons.push({ ...l, group: l.title });
    }
  }
  map.push(lessons.length);
  COURSES[id] = { ...course, lessons };
  OLD_TO_NEW[id] = map;
}

/** Course length in days (one lesson a day), or 0 if the language has no course (English). */
export const courseDays = (langId) => (COURSES[langId] ? COURSES[langId].lessons.length : 0);
