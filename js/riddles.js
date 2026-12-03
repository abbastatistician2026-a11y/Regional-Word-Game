// Daily Riddle generator. Pure functions: the same date and language always give the same riddle.
import { seededRandom, shuffle } from './engine.js';
import { CLUES } from './riddle-clues.js';
import { withHistory } from './puzzles.js';

// Classic riddles for English (original wording). Each: question, answer, three wrong answers.
export const ENGLISH_RIDDLES = [
  ['I have keys but open no locks. I make music when you press me. What am I?', 'A piano', ['A door', 'A map', 'A clock']],
  ['The more you take, the more you leave behind. What are they?', 'Footsteps', ['Photos', 'Coins', 'Books']],
  ['I have hands but cannot clap. What am I?', 'A clock', ['A tree', 'A chair', 'A glove']],
  ['What gets wetter the more it dries?', 'A towel', ['A sponge', 'The sun', 'A cloud']],
  ['I have a neck but no head, and I wear a cap. What am I?', 'A bottle', ['A shirt', 'A giraffe', 'A pen']],
  ['What has many teeth but cannot bite?', 'A comb', ['A crocodile', 'A saw', 'A zip']],
  ['What can you catch but never throw?', 'A cold', ['A ball', 'A fish', 'A bus']],
  ['I go up and down but never move. What am I?', 'A staircase', ['A kite', 'A lift', 'A wave']],
  ['What has one eye but cannot see?', 'A needle', ['A storm', 'A potato', 'A camera']],
  ['What is full of holes but still holds water?', 'A sponge', ['A net', 'A cup', 'A sieve']],
  ['What runs but never walks, and has a bed but never sleeps?', 'A river', ['A train', 'A clock', 'A road']],
  ['What can you break without touching it?', 'A promise', ['A glass', 'A stick', 'An egg']],
  ['What has a thumb and four fingers but is not alive?', 'A glove', ['A hand', 'A fork', 'A tree']],
  ['The more there is of me, the less you see. What am I?', 'Darkness', ['Light', 'Water', 'Smoke']],
  ['What belongs to you, but others use it more than you do?', 'Your name', ['Your phone', 'Your house', 'Your book']],
  ['What comes down but never goes up?', 'Rain', ['A kite', 'Smoke', 'A balloon']],
  ['What has words but never speaks?', 'A book', ['A parrot', 'A radio', 'A teacher']],
  ['What has legs but cannot walk?', 'A table', ['A spider', 'A child', 'A dog']],
  ['I am tall when I am young and short when I am old. What am I?', 'A candle', ['A tree', 'A person', 'A pencil']],
  ['What can fill a room but takes up no space?', 'Light', ['Air', 'Water', 'Furniture']],
  ['What goes around the world but stays in a corner?', 'A stamp', ['The moon', 'A plane', 'A ball']],
  ['What has a face and two hands but no arms or legs?', 'A clock', ['A doll', 'A mirror', 'A coin']],
  ['What kind of room has no doors or windows?', 'A mushroom', ['A box', 'A tent', 'A cave']],
  ['What gets bigger the more you take away from it?', 'A hole', ['A pile', 'A shadow', 'A tree']],
  ['What is always in front of you but cannot be seen?', 'The future', ['Your nose', 'The wind', 'A wall']],
  ['What has a ring but no finger?', 'A phone', ['A bell', 'A circus', 'A tree']],
  ['What can travel all around the world without leaving its spot?', 'The sun', ['A map', 'A bird', 'A ship']],
  ['What has a head and a tail but no body?', 'A coin', ['A snake', 'A comet', 'A kite']],
  ['What do you throw out when you want to use it, and take in when you are done?', 'An anchor', ['A net', 'A ball', 'A rope']],
  ['What can you hold in your left hand but not in your right hand?', 'Your right hand', ['A pen', 'A cup', 'A ball']],
];

const EPOCH = Date.UTC(2026, 10, 1);
export function riddleNumber(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - EPOCH) / 86400000) + 1;
}

const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

/** English meaning of an entry (English words are their own meaning). */
function enOf(e, english) {
  const g = (e.glossEn !== undefined ? e.glossEn : e.gloss) || (english ? e.word : '');
  return String(g).toLowerCase().trim();
}
// Exact meaning only: "kite (bird)" must not get the paper-kite clue.
const clueOf = (e, english) => CLUES[enOf(e, english)] || null;

/**
 * Returns { kind, prompt, show?, options: [{ text, isWord }], answer: index, explain: [words], cat }.
 * Riddles should be guessable but need thought:
 *  - clue: a short riddle; choose the right word (in the language being learned) from four
 *  - missing: a word with one piece hidden; the wrong pieces look almost the same
 *  - classic and unscramble (English only)
 */
const dateKeyFor = (n) => new Date(EPOCH + (n - 1) * 86400000).toISOString().slice(0, 10);

/** Today's riddle. Its answer is never one used in the last 30 days (when enough words exist). */
export function makeRiddle(cfg, entries, dateKey) {
  const n = riddleNumber(dateKey);
  if (n < 1) return buildRiddle(cfg, entries, dateKey, new Set());
  return withHistory(`riddle:${cfg.id}:${entries.length}`, n, 30,
    (L, avoid) => buildRiddle(cfg, entries, dateKeyFor(L), avoid), (r) => r.explain.slice(0, 1));
}

function buildRiddle(cfg, entries, dateKey, avoid) {
  const rand = seededRandom(`${cfg.id}:riddle:${dateKey}`);
  const english = cfg.id === 'en';
  const n = riddleNumber(dateKey);
  const schedule = english
    ? ['clue', 'classic', 'clue', 'unscramble', 'clue', 'classic', 'clue']
    : ['clue', 'clue', 'clue', 'clue', 'clue', 'clue', 'clue']; // "missing piece" was too easy for native readers
  const kind = schedule[((n % 7) + 7) % 7];
  // Prefer answers not used recently.
  const pick = (arr) => {
    const fresh = arr.filter((e) => !e || typeof e !== 'object' || !avoid.has(e.word));
    const from = fresh.length ? fresh : arr;
    return from[Math.floor(rand() * from.length)];
  };
  const build = { clue: clueRiddle, missing: missingRiddle, classic: classicRiddle, unscramble: unscrambleRiddle }[kind];
  return build({ cfg, entries, english, rand, pick, n }) || clueRiddle({ cfg, entries, english, rand, pick, n });
}

function finish(rand, base, correct, wrong) {
  const options = shuffle([correct, ...wrong], rand);
  return { ...base, options, answer: options.indexOf(correct) };
}

function clueRiddle({ entries, english, rand, pick }) {
  const withClue = entries.filter((e) => clueOf(e, english));
  if (withClue.length < 4) return null;
  const target = pick(withClue);
  const clue = clueOf(target, english);
  const meaning = enOf(target, english);
  // Wrong answers: different meanings and different clues (so only one word fits).
  const ok = (e) => e.word !== target.word && enOf(e, english) !== meaning && clueOf(e, english) !== clue;
  const seen = new Set([meaning]);
  const uniq = (list) => list.filter((e) => ok(e) && !seen.has(enOf(e, english)) && seen.add(enOf(e, english)));
  // All wrong answers from the same group when possible (animal with animals…), so the clue
  // has to be worked out instead of spotting the odd one out.
  const same = uniq(shuffle(entries.filter((e) => e.cat === target.cat), rand)).slice(0, 3);
  const other = uniq(shuffle(entries.filter((e) => e.cat !== target.cat && e.units.length >= 2), rand)).slice(0, 3 - same.length);
  const wrong = [...same, ...other];
  if (wrong.length < 3) return null;
  return finish(rand, { kind: 'clue', prompt: clue, ask: 'Which word is it?', explain: [target.word, ...wrong.map((e) => e.word)], cat: target.cat },
    { text: target.word, isWord: true }, wrong.map((e) => ({ text: e.word, isWord: true })));
}

function missingRiddle({ entries, rand, pick }) {
  const pool = entries.filter((e) => e.gloss && e.units.length >= 3);
  if (!pool.length) return null;
  const target = pick(pool);
  const hole = Math.floor(rand() * target.units.length);
  const right = target.units[hole];
  const words = new Set(entries.map((e) => e.word));
  const first = Array.from(right)[0];
  const all = [...new Set(entries.flatMap((e) => e.units))].filter((u) => u !== right
    && !words.has(target.units.map((x, i) => (i === hole ? u : x)).join('')));
  // Look-alikes first: pieces that start with the same letter (same consonant, other vowel sign).
  const alike = shuffle(all.filter((u) => Array.from(u)[0] === first), rand);
  const rest = shuffle(all.filter((u) => Array.from(u)[0] !== first), rand);
  const wrong = [...alike, ...rest].slice(0, 3);
  if (wrong.length < 3) return null;
  const shown = target.units.map((u, i) => (i === hole ? '＿' : u)).join(' ');
  return finish(rand, { kind: 'missing', prompt: `Which piece completes the word for “${target.gloss}”?`, show: shown, explain: [target.word], cat: target.cat },
    { text: right, isWord: true }, wrong.map((u) => ({ text: u, isWord: true })));
}

function classicRiddle({ rand, n }) {
  const k = ENGLISH_RIDDLES.length;
  const [q, a, wrong] = ENGLISH_RIDDLES[((n % k) + k) % k];
  const opts = shuffle([a, ...wrong], rand);
  return { kind: 'classic', prompt: q, options: opts.map((t) => ({ text: t })), answer: opts.indexOf(a), explain: [], cat: null };
}

function unscrambleRiddle({ cfg, entries, rand, pick }) {
  const pool = entries.filter((e) => e.units.length >= 5 && e.units.length <= 6);
  if (pool.length < 4) return null;
  const target = pick(pool);
  let letters = shuffle(target.units, rand);
  if (letters.join('') === target.word) letters = [...letters].reverse();
  const same = shuffle(pool.filter((e) => e.units.length === target.units.length && e.word !== target.word), rand).slice(0, 3);
  return finish(rand, { kind: 'unscramble', prompt: `Unscramble the letters to find ${article(cfg.categories[target.cat].en)} ${cfg.categories[target.cat].en.toLowerCase()} word.`, show: letters.join(' '), explain: [target.word], cat: target.cat },
    { text: target.word, isWord: true }, same.map((e) => ({ text: e.word, isWord: true })));
}
