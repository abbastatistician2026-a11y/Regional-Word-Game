// Daily Riddle generator. Pure functions: the same date and language always give the same riddle.
import { seededRandom, shuffle, hashString } from './engine.js';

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

/**
 * Returns { kind, prompt, show?, showRoman?, options: [{ text, isWord }], answer: index, explain: [words], cat }
 * `explain` lists words to show afterwards with meaning and pronunciation.
 */
export function makeRiddle(cfg, entries, dateKey) {
  const rand = seededRandom(`${cfg.id}:riddle:${dateKey}`);
  const english = cfg.id === 'en';
  const kinds = english ? ['classic', 'odd', 'classic', 'unscramble'] : ['reverse', 'meaning', 'odd', 'missing'];
  const kind = kinds[hashString(`${cfg.id}${dateKey}`) % kinds.length];
  const byCat = {};
  for (const e of entries) (byCat[e.cat] = byCat[e.cat] || []).push(e);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const withGloss = entries.filter((e) => e.gloss && e.units.length >= 2);

  const finish = (r, correct, wrong) => {
    const options = shuffle([correct, ...wrong], rand);
    return { ...r, kind, options, answer: options.indexOf(correct) };
  };

  if (kind === 'classic') {
    const n = ENGLISH_RIDDLES.length;
    const [q, a, wrong] = ENGLISH_RIDDLES[((riddleNumber(dateKey) % n) + n) % n];
    const opts = shuffle([a, ...wrong], rand);
    return { kind, prompt: q, options: opts.map((t) => ({ text: t })), answer: opts.indexOf(a), explain: [], cat: null };
  }

  if (kind === 'unscramble') {
    const pool = entries.filter((e) => e.units.length >= 5 && e.units.length <= 6);
    const target = pick(pool);
    let letters = shuffle(target.units, rand);
    if (letters.join('') === target.word) letters = [...letters].reverse();
    const same = shuffle(pool.filter((e) => e.units.length === target.units.length && e.word !== target.word), rand).slice(0, 3);
    const r = finish({ prompt: `Unscramble these letters to find ${article(cfg.categories[target.cat].en)} ${cfg.categories[target.cat].en.toLowerCase()} word:`, show: letters.join(' '), explain: [target.word], cat: target.cat },
      { text: target.word, isWord: true }, same.map((e) => ({ text: e.word, isWord: true })));
    return r;
  }

  if (kind === 'odd') {
    const cats = Object.keys(byCat).filter((c) => byCat[c].length >= 6);
    const catA = pick(cats);
    // Related categories (a bird among animals) would make the "odd" word arguable.
    const RELATED = [['animals', 'birds', 'insects'], ['food', 'produce'], ['family', 'people'], ['home', 'places'], ['feelings', 'school']];
    const group = RELATED.find((g) => g.includes(catA)) || [catA];
    const catB = pick(cats.filter((c) => !group.includes(c)));
    const three = shuffle(byCat[catA], rand).slice(0, 3);
    const odd = pick(byCat[catB]);
    const label = cfg.categories[catA].en;
    return finish(
      { prompt: `Three of these words are “${label}”. Which one is the odd one out?`, explain: [odd.word, ...three.map((e) => e.word)], cat: catA },
      { text: odd.word, isWord: true }, three.map((e) => ({ text: e.word, isWord: true })),
    );
  }

  if (kind === 'missing') {
    const pool = withGloss.filter((e) => e.units.length >= 3);
    const target = pick(pool);
    const hole = 1 + Math.floor(rand() * (target.units.length - 1));
    const right = target.units[hole];
    const words = new Set(entries.map((e) => e.word));
    // Wrong pieces must not accidentally spell another real word.
    const allUnits = [...new Set(entries.flatMap((e) => e.units))].filter((u) => u !== right
      && !words.has(target.units.map((x, i) => (i === hole ? u : x)).join('')));
    const wrong = shuffle(allUnits, rand).slice(0, 3);
    const shown = target.units.map((u, i) => (i === hole ? '＿' : u)).join(' ');
    return finish(
      { prompt: `Fill in the missing part. The word means “${target.gloss}”.`, show: shown, explain: [target.word], cat: target.cat },
      { text: right, isWord: true }, wrong.map((u) => ({ text: u, isWord: true })),
    );
  }

  const target = pick(withGloss);
  const others = (byCat[target.cat] || []).filter((e) => e.gloss && e.gloss !== target.gloss && e.word !== target.word);
  // Fillers must have different meanings from the answer and from each other, so there is
  // exactly one right answer (some words share a meaning, e.g. ಗುರು and ಶಿಕ್ಷಕ = teacher).
  const distinct = (list) => {
    const seen = new Set([target.gloss]);
    return list.filter((e) => !seen.has(e.gloss) && seen.add(e.gloss));
  };
  let fillers = distinct(shuffle(others, rand));
  if (fillers.length < 3) fillers = distinct(shuffle([...others, ...withGloss], rand));
  fillers = fillers.slice(0, 3);
  if (kind === 'meaning') {
    return finish(
      { prompt: `Which ${cfg.name} word means “${target.gloss}”?`, explain: [target.word, ...fillers.map((e) => e.word)], cat: target.cat },
      { text: target.word, isWord: true }, fillers.map((e) => ({ text: e.word, isWord: true })),
    );
  }
  // reverse: what does this word mean?
  return finish(
    { prompt: 'What does this word mean?', show: target.word, showIsWord: true, explain: [target.word], cat: target.cat },
    { text: target.gloss }, fillers.map((e) => ({ text: e.gloss })),
  );
}
