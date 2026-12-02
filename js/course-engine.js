// Builds Script Course lessons into a list of steps. Pure logic (no DOM), so it can be tested.
import { COURSES } from './course-data.js';
import { seededRandom, shuffle } from './engine.js';
import { romanize } from './learn.js';
import { ANCHORS } from './anchor-words.js';

const BASE_SOUND = { hi: 'k', kn: 'k', ta: 'k' };

/** What a learner sees for an item: a letter, or the base consonant with the vowel sign (का). */
function display(course, lesson, item) {
  return lesson.kind === 'signs' ? course.base + item.char : item.char;
}

function soundOf(langId, lesson, item) {
  if (lesson.kind !== 'signs') return item.sound;
  return item.sound.includes('/') ? `${BASE_SOUND[langId]}a + ${item.sound}` : `${BASE_SOUND[langId]}${item.sound}`;
}

/** All learnable items up to and including lesson `upTo`, with their lesson. */
function itemsUpTo(course, upTo) {
  const out = [];
  course.lessons.slice(0, upTo + 1).forEach((lesson, li) => {
    for (const item of lesson.items) if (lesson.kind === 'letters' || lesson.kind === 'signs') out.push({ lesson, li, item });
  });
  return out;
}

const alikeSet = (course, ch) => new Set((course.alike.find((g) => g.includes(ch)) || [ch]));

/** Pick wrong choices that do not look or sound like the right one. */
function distractors(course, langId, pool, right, rand, n = 3) {
  const alike = alikeSet(course, right.item.char);
  const rightSound = soundOf(langId, right.lesson, right.item);
  const ok = pool.filter((p) => p.item.char !== right.item.char && !alike.has(p.item.char)
    && soundOf(langId, p.lesson, p.item) !== rightSound && p.lesson.kind === right.lesson.kind);
  return shuffle(ok, rand).slice(0, n);
}

/** Example word from the word list that contains the letter or syllable. */
function exampleFor(entries, text) {
  const hits = entries.filter((e) => e.gloss && e.word.includes(text));
  hits.sort((a, b) => a.units.length - b.units.length);
  return hits[0] || null;
}

/**
 * "Words you already know" (bus, car, phone…) written in the script, split into letters.
 * Each new letter is hooked to one of them, so it sticks to something already in memory.
 */
function anchorList(langId, script) {
  return (ANCHORS[langId] || []).map(([w, en]) => {
    const word = script.normalize(w);
    return { word, en, units: script.segment(word) };
  });
}

/** The anchor word that shows `text` best: the letter appears in exactly one of its parts. */
function anchorFor(anchors, text, rand) {
  const hits = anchors.filter((a) => a.units.filter((u) => u.includes(text)).length === 1 && a.units.length >= 2);
  return hits.length ? hits[Math.floor(rand() * hits.length)] : null;
}

/**
 * Steps for one lesson. `mastery` = { char: { ok, n } } from earlier play, used to bring
 * back weak letters for review. Each step has a `type`:
 *   meet  { display, sound, hint, example }
 *   pick  { prompt, answer, options[] }            choose the letter for a sound
 *   match { pairs: [[display, sound], ...] }
 *   build { a, b, answer, options[] }              consonant + vowel sign = ?
 *   read  { word, answer, options[], meaning }     choose how a real word is read
 */
export function buildLesson(langId, cfg, script, entries, index, mastery = {}, seed = '') {
  const course = COURSES[langId];
  const lesson = course.lessons[index];
  const rand = seededRandom(`${langId}:course:${index}:${seed}`);
  const steps = [];
  const pool = itemsUpTo(course, index);
  const mine = pool.filter((p) => p.li === index);

  if (lesson.kind === 'letters' || lesson.kind === 'signs') {
    const anchors = anchorList(langId, script);
    const spots = [];
    for (const p of mine) {
      const d = display(course, lesson, p.item);
      const anchor = anchorFor(anchors, p.item.char, rand);
      const hit = anchor ? anchor.units.findIndex((u) => u.includes(p.item.char)) : -1;
      steps.push({ type: 'meet', display: d, sound: soundOf(langId, lesson, p.item), hint: p.item.hint, example: exampleFor(entries, d), char: p.item.char,
        anchor: anchor ? { word: anchor.word, en: anchor.en, units: anchor.units, hit } : null });
      // "Spot it": find the new letter inside a word you already know.
      // At least 3 parts, so there are at least 3 choices.
      const fits = (a) => a.units.filter((u) => u.includes(p.item.char)).length === 1 && a.units.length >= 3;
      const other = anchors.filter((a) => a !== anchor && fits(a));
      const spotWord = other.length ? other[Math.floor(rand() * other.length)] : anchor && fits(anchor) ? anchor : null;
      if (spotWord) {
        const ans = spotWord.units.findIndex((u) => u.includes(p.item.char));
        spots.push({ type: 'spot', word: spotWord.word, en: spotWord.en, units: spotWord.units, answer: String(ans), prompt: soundOf(langId, lesson, p.item), char: p.item.char,
          options: spotWord.units.map((_, k) => String(k)) });
      }
    }
    steps.push(...spots);
    // Earlier letters the learner found hard come back for review (short lessons: 2 at most).
    const weak = pool.filter((p) => p.li < index)
      .sort((a, b) => score(mastery, a.item.char) - score(mastery, b.item.char)).slice(0, 2);
    const rounds = shuffle([...mine, ...mine, ...weak], rand);
    for (const p of rounds.slice(0, Math.min(8, rounds.length))) {
      const wrong = distractors(course, langId, pool, p, rand);
      if (wrong.length < 2) continue;
      const answer = display(course, p.lesson, p.item);
      steps.push({ type: 'pick', prompt: soundOf(langId, p.lesson, p.item), answer, char: p.item.char,
        options: shuffle([answer, ...wrong.map((w) => display(course, w.lesson, w.item))], rand) });
    }
    // Match: this lesson's letters plus the ones just before them (same kind), 3–4 pairs.
    const before = pool.filter((p) => p.li < index && p.lesson.kind === lesson.kind).slice(-4);
    const pairList = [...mine, ...shuffle(before, rand)].slice(0, 4);
    const seenSound = new Set();
    const pairs = pairList.map((p) => [display(course, p.lesson, p.item), soundOf(langId, p.lesson, p.item)])
      .filter(([, snd]) => !seenSound.has(snd) && seenSound.add(snd));
    if (pairs.length >= 3) steps.push({ type: 'match', pairs: shuffle(pairs, rand) });
    // Read a word you already know: anchor words made mostly of letters learned so far.
    const known = new Set(pool.map((p) => p.item.char));
    const readable = anchors.map((a) => {
      const letters = Array.from(a.word).filter((ch) => script.kind(ch) === 'consonant' || script.kind(ch) === 'vowel' || script.kind(ch) === 'letter');
      const share = letters.length ? letters.filter((ch) => known.has(ch)).length / letters.length : 0;
      const hasNew = mine.some((p) => a.word.includes(p.item.char));
      return { a, score: share + (hasNew ? 0.5 : 0) };
    }).filter((x) => x.score >= 0.5).sort((x, y) => y.score - x.score).slice(0, 4).map((x) => x.a);
    for (const a of shuffle(readable, rand).slice(0, 2)) {
      const wrong = shuffle(anchors.filter((o) => o.en !== a.en), rand).slice(0, 3).map((o) => o.en);
      steps.push({ type: 'known', word: a.word, answer: a.en, options: shuffle([a.en, ...wrong], rand) });
    }
    if (lesson.kind === 'signs') {
      const signs = course.lessons.filter((l) => l.kind === 'signs').flatMap((l) => l.items);
      const consonants = course.lessons.filter((l) => l.kind === 'letters').flatMap((l) => l.items).filter((i) => script.kind(i.char) === 'consonant');
      for (const p of shuffle(mine, rand).slice(0, 4)) {
        const c = consonants[Math.floor(rand() * Math.min(consonants.length, 20))];
        const answer = c.char + p.item.char;
        const others = shuffle(signs.filter((s) => s.char !== p.item.char && !alikeSet(course, p.item.char).has(s.char)), rand).slice(0, 3);
        steps.push({ type: 'build', a: c.char, b: p.item.char, answer, char: p.item.char, options: shuffle([answer, ...others.map((s) => c.char + s.char)], rand) });
      }
    }
  }

  if (lesson.kind === 'join') {
    const conj = entries.filter((e) => e.gloss && e.units.some((u) => u.includes(lesson.items[0].char) && script.segment(u).length === 1 && Array.from(u).filter((ch) => script.kind(ch) === 'consonant').length > 1));
    for (const e of shuffle(conj, rand).slice(0, 4)) {
      const unit = e.units.find((u) => Array.from(u).filter((ch) => script.kind(ch) === 'consonant').length > 1);
      steps.push({ type: 'meet', display: unit, sound: romanize(unit, cfg, script), hint: lesson.items[0].hint, example: e, char: lesson.items[0].char });
    }
    steps.push(...readSteps(langId, cfg, script, conj.length >= 6 ? conj : entries, rand, 6));
  }

  if (lesson.kind === 'read') steps.push(...readSteps(langId, cfg, script, entries, rand, 10));
  return { lesson, steps };
}

function readSteps(langId, cfg, script, list, rand, n) {
  const words = shuffle(list.filter((e) => e.gloss && e.units.length >= 2 && e.units.length <= 4), rand);
  const steps = [];
  const useMeaning = !cfg.roman; // Urdu: no Latin guide, so read the word and choose its meaning
  for (const e of words.slice(0, n)) {
    const answer = useMeaning ? e.gloss : romanize(e.word, cfg, script);
    const seen = new Set([answer]);
    const options = [answer];
    for (const o of words) {
      const t = useMeaning ? o.gloss : romanize(o.word, cfg, script);
      if (!seen.has(t)) { seen.add(t); options.push(t); }
      if (options.length === 4) break;
    }
    steps.push({ type: 'read', word: e.word, answer, meaning: e.gloss, byMeaning: useMeaning, options: shuffle(options, rand) });
  }
  return steps;
}

function score(mastery, ch) {
  const m = mastery[ch];
  return m ? (m.ok + 1) / (m.n + 2) : 0.5;
}

/** Stars for a finished lesson: accuracy 95%+ = 3, 80%+ = 2, otherwise 1. Pass needs 70%+. */
export function lessonResult(correct, total) {
  const acc = total ? correct / total : 1;
  return { accuracy: acc, stars: acc >= 0.95 ? 3 : acc >= 0.8 ? 2 : 1, passed: acc >= 0.7 };
}
