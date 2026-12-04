// Puzzle generators for Word Search and Word Connect. Pure functions, no DOM.
import { seededRandom, shuffle } from './engine.js';
import { pictureFor, lookKey } from './emoji.js';

const isAlphabet = (cfg) => cfg.script.mode === 'alphabet';

/** Category for a level: every category once (in a fixed shuffled order), then repeat. */
/**
 * Easy, Medium and Hard are separate tracks of levels, each with its own level number.
 * Their puzzle sizes do not overlap: Easy grows slowly within the smallest puzzles,
 * Medium covers the middle, and Hard starts where Medium ends.
 */
export const TRACK = { easy: [1, 10], medium: [11, 30], hard: [31, Infinity] };
export function effectiveLevel(level, diff = 'medium') {
  const L = Math.max(1, level);
  if (diff === 'easy') return Math.min(TRACK.easy[1], 1 + Math.floor((L - 1) / 6));
  if (diff === 'hard') return TRACK.hard[0] + Math.floor((L - 1) / 2);
  return Math.min(TRACK.medium[1], TRACK.medium[0] + Math.floor((L - 1) / 3));
}
const seedFor = (base, diff) => (diff && diff !== 'medium' ? `${base}:${diff}` : base);

// ---------------- Fresh words ----------------
// Each level avoids the words used in the last few levels of the same game, language and
// difficulty, so levels never feel repeated. A level's words depend on the levels before it,
// counted from the start of its block of 200 levels, so any level can be built on its own and
// always comes out the same.
const HISTORY_BLOCK = 200;
const historyCache = new Map();
export function withHistory(key, level, window, build, wordsOf, block = HISTORY_BLOCK) {
  const start = level - ((level - 1) % block);
  let h = historyCache.get(key);
  if (!h) { h = new Map(); historyCache.set(key, h); }
  const avoidFor = (L) => {
    const avoid = new Set();
    for (let j = Math.max(start, L - window); j < L; j++) for (const w of h.get(j)) avoid.add(w);
    return avoid;
  };
  for (let L = start; L < level; L++) if (!h.has(L)) h.set(L, wordsOf(build(L, avoidFor(L))));
  const result = build(level, avoidFor(level));
  if (!h.has(level)) h.set(level, wordsOf(result));
  return result;
}
/** The same list with words not used recently first (order otherwise kept). */
const freshFirst = (list, avoid) => (avoid && avoid.size ? [...list.filter((e) => !avoid.has(e.word)), ...list.filter((e) => avoid.has(e.word))] : list);
const histKey = (game, cfg, diff, entries) => `${game}:${cfg.id}:${diff}:${entries.length}`;

export function categoryForLevel(cfg, level, offset = 0) {
  const order = shuffle(Object.keys(cfg.categories).sort(), seededRandom(`${cfg.id}:cats`));
  return order[(level - 1 + offset) % order.length];
}

// ---------------- Word Search ----------------

const DIRS = {
  right: [0, 1], down: [1, 0], left: [0, -1], up: [-1, 0],
  downRight: [1, 1], downLeft: [1, -1], upRight: [-1, 1], upLeft: [-1, -1],
};

export function searchSettings(cfg, level) {
  const alpha = isAlphabet(cfg);
  const size = Math.min(alpha ? 10 : 8, (alpha ? 6 : 5) + Math.floor((level - 1) / 4));
  const count = Math.min(alpha ? 9 : 7, 3 + Math.floor((level - 1) / 2));
  const fwd = cfg.dir === 'rtl' ? 'left' : 'right';
  const back = cfg.dir === 'rtl' ? 'right' : 'left';
  let dirs = [fwd, 'down'];
  if (level > 3) dirs.push(cfg.dir === 'rtl' ? 'downLeft' : 'downRight');
  if (level > 10) dirs = [...dirs, back, 'up'];
  if (level > 20) dirs = Object.keys(DIRS);
  return { size, count, dirs, minLen: alpha ? 3 : 2 };
}

/**
 * Returns { size, grid: units[][], words: [{word, gloss, units, cells: [[r,c]...]}], cat }.
 */
export function makeWordSearch(cfg, entries, level, diff = 'medium') {
  return withHistory(histKey('search', cfg, diff, entries), level, 10,
    (L, avoid) => buildWordSearch(cfg, entries, L, diff, avoid), (p) => p.words.map((w) => w.word));
}

function buildWordSearch(cfg, entries, level, diff, avoid) {
  const rand = seededRandom(seedFor(`${cfg.id}:search:${level}`, diff));
  const { size, count, dirs, minLen } = searchSettings(cfg, effectiveLevel(level, diff));
  for (let attempt = 0; attempt < Object.keys(cfg.categories).length; attempt++) {
    const cat = categoryForLevel(cfg, level, attempt);
    const pool = freshFirst(shuffle(
      entries.filter((e) => e.cat === cat && e.units.length >= minLen && e.units.length <= size),
      rand,
    ), avoid);
    if (pool.length < 3) continue;
    const grid = Array.from({ length: size }, () => new Array(size).fill(null));
    const words = [];
    for (const e of pool) {
      if (words.length >= count) break;
      const cells = place(grid, e.units, dirs, rand);
      if (cells) words.push({ word: e.word, gloss: e.gloss, units: e.units, cells });
    }
    if (words.length < 3) continue;
    // Fill the gaps with units taken from real words, so the filler looks natural.
    const filler = entries.flatMap((e) => e.units);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!grid[r][c]) grid[r][c] = filler[Math.floor(rand() * filler.length)];
      }
    }
    return { size, grid, words, cat };
  }
  throw new Error('Not enough words for a word search');
}

function place(grid, units, dirs, rand) {
  const size = grid.length;
  for (let tries = 0; tries < 300; tries++) {
    const [dr, dc] = DIRS[dirs[Math.floor(rand() * dirs.length)]];
    const r0 = Math.floor(rand() * size);
    const c0 = Math.floor(rand() * size);
    const r1 = r0 + dr * (units.length - 1);
    const c1 = c0 + dc * (units.length - 1);
    if (r1 < 0 || r1 >= size || c1 < 0 || c1 >= size) continue;
    let ok = true;
    for (let i = 0; i < units.length && ok; i++) {
      const v = grid[r0 + dr * i][c0 + dc * i];
      if (v && v !== units[i]) ok = false;
    }
    if (!ok) continue;
    const cells = [];
    for (let i = 0; i < units.length; i++) {
      grid[r0 + dr * i][c0 + dc * i] = units[i];
      cells.push([r0 + dr * i, c0 + dc * i]);
    }
    return cells;
  }
  return null;
}

/** Cells on a straight line (row, column or diagonal) from a to b, or null. */
export function lineCells([r0, c0], [r1, c1]) {
  const dr = r1 - r0;
  const dc = c1 - c0;
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const n = Math.max(Math.abs(dr), Math.abs(dc));
  const sr = Math.sign(dr);
  const sc = Math.sign(dc);
  return Array.from({ length: n + 1 }, (_, i) => [r0 + sr * i, c0 + sc * i]);
}

// ---------------- Word Connect ----------------

function counts(units) {
  const m = new Map();
  for (const u of units) m.set(u, (m.get(u) || 0) + 1);
  return m;
}

/** Can `units` be spelled using the wheel (each wheel unit used at most once)? */
export function canSpell(units, wheel) {
  const have = counts(wheel);
  for (const [u, n] of counts(units)) if ((have.get(u) || 0) < n) return false;
  return true;
}

function unionUnits(words) {
  const need = new Map();
  for (const w of words) {
    for (const [u, n] of counts(w.units)) need.set(u, Math.max(need.get(u) || 0, n));
  }
  const out = [];
  for (const [u, n] of need) for (let i = 0; i < n; i++) out.push(u);
  return out;
}

export function connectSettings(cfg, level) {
  const alpha = isAlphabet(cfg);
  return {
    // Easy may use short words; Medium and Hard use longer ones.
    minLen: alpha ? (level <= 10 ? 3 : 4) : 3, // never two-letter (two-tile) words
    baseLen: alpha ? Math.min(7, 4 + Math.floor((level - 1) / 5)) : Math.min(5, 3 + Math.floor((level - 1) / 8)),
    maxWheel: alpha ? Math.min(7, 5 + Math.floor((level - 1) / 8)) : Math.min(8, 7 + Math.floor((level - 1) / 6)),
    words: alpha ? Math.min(7, 4 + Math.floor((level - 1) / 8)) : Math.min(6, 4 + Math.floor((level - 1) / 10)),
  };
}

const baseCache = new Map();
/** Words of this length whose letters also spell at least 2 other words, in a fixed shuffled order. */
function qualifyingBases(cfg, usable, len) {
  const key = `${cfg.id}:${len}:${usable.length}`;
  if (!baseCache.has(key)) {
    const list = usable.filter((b) => b.units.length === len
      && usable.filter((e) => e.word !== b.word && canSpell(e.units, b.units)).length >= 2);
    baseCache.set(key, shuffle(list, seededRandom(key)));
  }
  return baseCache.get(key);
}

/**
 * Returns { wheel: units[], words: [entry], bonus: [entry], layout, cat, themed }.
 * The layout is always a real crossword: words cross each other across and down, and every
 * run of letters in the grid (across or down) is one of the puzzle's words, so it has a meaning.
 * Tries the classic "all words from one word's letters" puzzle first (works well in English),
 * then themed words from one category, then words from any category.
 */
export function makeConnect(cfg, entries, level, diff = 'medium') {
  return withHistory(histKey('connect', cfg, diff, entries), level, 12,
    (L, avoid) => buildConnect(cfg, entries, L, diff, avoid), (p) => p.words.map((w) => w.word), 40);
}

function buildConnect(cfg, entries, level, diff, avoid) {
  const rand = seededRandom(seedFor(`${cfg.id}:connect:${level}`, diff));
  const st = connectSettings(cfg, effectiveLevel(level, diff));
  const usable = entries.filter((e) => e.units.length >= st.minLen && e.units.length <= MAX_SIDE);
  const plans = [];

  // 1. Base-word puzzle. Qualifying base words are used in a fixed shuffled order, so none
  //    repeats until all have been used. With only a few, they are used on every 4th level.
  const bases = qualifyingBases(cfg, usable, st.baseLen);
  //    With fewer than 250, base-word levels alternate with the other kind, for variety.
  const many = bases.length >= 250;
  const useBase = many || (bases.length >= 20 && level % 2 === 1) || (bases.length > 0 && level % 4 === 0);
  if (useBase) {
    const round = many ? level - 1 : bases.length >= 20 ? Math.floor((level - 1) / 2) : Math.floor(level / 4);
    // Skip base words used in the last few levels.
    let base = bases[round % bases.length];
    for (let k = 1; k < bases.length && avoid.has(base.word); k++) base = bases[(round + k) % bases.length];
    plans.push({ seed: base, pool: usable.filter((e) => e.word !== base.word && canSpell(e.units, base.units)), wheel: base.units, avoid });
  }
  // 2. Each level starts from a different word (all words in a fixed shuffled order), and adds
  //    words from the same category if they cross, else words from any category.
  const order = seedOrder(cfg, usable, st.maxWheel - 1);
  let seeds = 0;
  for (let k = 0; k < order.length && seeds < 22; k++) {
    const seed = order[(level - 1 + k * 37) % order.length];
    if (avoid.has(seed.word)) continue; // start from a word not used recently
    seeds++;
    const same = usable.filter((e) => e.word !== seed.word && e.cat === seed.cat && e.units.length <= st.maxWheel - 1);
    const any = usable.filter((e) => e.word !== seed.word && e.units.length <= st.maxWheel - 1);
    plans.push({ seed, pool: same, cat: seed.cat, avoid }, { seed, pool: any, avoid });
  }
  // Try the plans and keep the one with the most words, preferring words not used recently.
  let best = null;
  let bestScore = -Infinity;
  const want = Math.max(2, st.words);
  for (const plan of plans) {
    const got = growCrossword(plan, st, want, rand);
    if (!got) continue;
    const reused = got.placed.filter((p) => avoid.has(p.entry.word)).length;
    const score = got.placed.length - reused * 0.75;
    if (score > bestScore) { best = { ...got, plan }; bestScore = score; }
    if (got.placed.length >= want && reused === 0) break;
  }
  if (!best) throw new Error('Could not make a connect puzzle');

  const words = best.placed.map((p) => p.entry);
  const wheel = best.plan.wheel || unionUnits(words);
  const set = new Set(words.map((w) => w.word));
  const bonus = usable.filter((e) => !set.has(e.word) && canSpell(e.units, wheel));
  let cat = best.plan.cat;
  if (!cat || !words.every((w) => w.cat === cat)) {
    const cats = counts(words.map((w) => w.cat));
    cat = [...cats.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }
  const layout = normalise(best.placed);
  return { wheel: shuffle(wheel, rand), words, bonus, layout, cat, themed: words.every((w) => w.cat === cat) };
}

const seedCache = new Map();
function seedOrder(cfg, usable, maxLen) {
  const key = `${cfg.id}:${maxLen}:${usable.length}`;
  if (!seedCache.has(key)) seedCache.set(key, shuffle(usable.filter((e) => e.units.length <= maxLen), seededRandom(`${key}:seeds`)));
  return seedCache.get(key);
}

const MAX_SIDE = 8; // the grid never grows wider or taller than this, so it fits on a phone

/**
 * Grows a crossword from plan.seed by adding words from plan.pool that cross a word already
 * placed. Returns { placed: [{ entry, cells, dir }] } with at least one across and one down word,
 * or null.
 */
function growCrossword(plan, st, want, rand) {
  const grid = new Map(); // "r,c" -> { u, dirs }
  const key = (r, c) => `${r},${c}`;
  const placed = [];
  const bounds = { r0: 0, r1: 0, c0: 0, c1: 0 };
  const put = (w, r, c, dir) => {
    const dr = dir === 'v' ? 1 : 0;
    const dc = dir === 'h' ? 1 : 0;
    const cells = w.units.map((u, i) => {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const k = key(rr, cc);
      const g = grid.get(k);
      grid.set(k, { u, dirs: (g ? g.dirs : '') + dir });
      bounds.r0 = Math.min(bounds.r0, rr); bounds.r1 = Math.max(bounds.r1, rr);
      bounds.c0 = Math.min(bounds.c0, cc); bounds.c1 = Math.max(bounds.c1, cc);
      return [rr, cc];
    });
    placed.push({ entry: w, cells, dir });
  };
  // Can w go at r,c in direction dir? It must cross at least one word, match the letters it
  // crosses, and never touch another word side by side or end to end (so no stray runs).
  const fits = (w, r, c, dir) => {
    const dr = dir === 'v' ? 1 : 0;
    const dc = dir === 'h' ? 1 : 0;
    const n = w.units.length;
    if (grid.has(key(r - dr, c - dc)) || grid.has(key(r + dr * n, c + dc * n))) return false;
    let crosses = 0;
    for (let i = 0; i < n; i++) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const g = grid.get(key(rr, cc));
      if (g) {
        if (g.u !== w.units[i] || g.dirs.includes(dir)) return false;
        crosses++;
      } else if (grid.has(key(rr + dc, cc + dr)) || grid.has(key(rr - dc, cc - dr))) {
        return false;
      }
    }
    if (!crosses) return false;
    const r0 = Math.min(bounds.r0, r); const r1 = Math.max(bounds.r1, r + dr * (n - 1));
    const c0 = Math.min(bounds.c0, c); const c1 = Math.max(bounds.c1, c + dc * (n - 1));
    if (r1 - r0 + 1 > MAX_SIDE || c1 - c0 + 1 > MAX_SIDE) return false;
    return (r1 - r0 + 1) * (c1 - c0 + 1);
  };
  /** The most compact place where w crosses the grid, or null. */
  const bestSpot = (w) => {
    let spot = null;
    for (const p of placed) {
      const dir = p.dir === 'h' ? 'v' : 'h';
      p.cells.forEach(([pr, pc]) => {
        const pu = grid.get(key(pr, pc)).u;
        w.units.forEach((u, j) => {
          if (u !== pu) return;
          const r = dir === 'v' ? pr - j : pr;
          const c = dir === 'h' ? pc - j : pc;
          const area = fits(w, r, c, dir);
          if (area && (!spot || area < spot.area)) spot = { r, c, dir, area };
        });
      });
    }
    return spot;
  };

  if (plan.seed.units.length > MAX_SIDE) return null;
  put(plan.seed, 0, 0, 'h');
  const used = new Set([plan.seed.word]);
  const meanings = new Set([(plan.seed.gloss || plan.seed.word).toLowerCase()]);
  let letters = plan.wheel ? null : new Set(plan.seed.units);
  const pool = freshFirst(shuffle(plan.pool, rand), plan.avoid);
  for (let pass = 0; pass < 2 && placed.length < want; pass++) {
    for (const w of pool) {
      if (placed.length >= want) break;
      const m = (w.gloss || w.word).toLowerCase();
      if (used.has(w.word) || meanings.has(m)) continue;
      if (letters && new Set([...letters, ...w.units]).size > st.maxWheel) continue;
      const spot = bestSpot(w);
      if (!spot) continue;
      put(w, spot.r, spot.c, spot.dir);
      used.add(w.word);
      meanings.add(m);
      if (letters) letters = new Set([...letters, ...w.units]);
    }
  }
  if (placed.length < 2) return null;
  return { placed };
}

/** Moves the crossword to start at 0,0. Returns { rows, cols, placed: [{ word, cells }], kind }. */
function normalise(placed) {
  const all = placed.flatMap((p) => p.cells);
  const minR = Math.min(...all.map((x) => x[0]));
  const minC = Math.min(...all.map((x) => x[1]));
  const rows = Math.max(...all.map((x) => x[0])) - minR + 1;
  const cols = Math.max(...all.map((x) => x[1])) - minC + 1;
  return {
    rows,
    cols,
    placed: placed.map((p) => ({ word: p.entry.word, dir: p.dir, cells: p.cells.map(([r, c]) => [r - minR, c - minC]) })),
    kind: 'cross',
  };
}

// ---------------- Memory Match ----------------

export function memorySettings(level, diff = 'medium') {
  const base = { easy: 4, medium: 6, hard: 8 }[diff] || 6;
  const max = { easy: 6, medium: 8, hard: 10 }[diff] || 8;
  return { pairs: Math.min(max, base + Math.floor((level - 1) / 8)), meaningCards: diff === 'hard' };
}

/**
 * Cards for one Memory Match level. Each pair is a word and its picture (emoji). On Hard,
 * half of the pairs use the English meaning instead of a picture (not for English words).
 * Returns { pairs: [{ word, gloss, pic, label }], cards: [{ id, pair, side: 'word'|'pic', text }] }.
 */
export function makeMemory(cfg, entries, level, diff = 'medium') {
  return withHistory(histKey('memory', cfg, diff, entries), level, 8,
    (L, avoid) => buildMemory(cfg, entries, L, diff, avoid), (p) => p.pairs.map((x) => x.word));
}

function buildMemory(cfg, entries, level, diff, avoid) {
  const rand = seededRandom(seedFor(`${cfg.id}:memory:${level}`, diff));
  const st = memorySettings(level, diff);
  const usedPics = new Set();
  const usedGloss = new Set();
  const pairs = [];
  // Only clear pictures, and never two that look alike in one level.
  for (const e of freshFirst(shuffle(entries.filter((x) => pictureFor(x)), rand), avoid)) {
    const pic = pictureFor(e);
    if (usedPics.has(lookKey(pic))) continue;
    const g = (e.gloss || e.word).toLowerCase();
    if (usedGloss.has(g)) continue; // every picture and meaning appears once
    usedPics.add(lookKey(pic));
    usedGloss.add(g);
    const useMeaning = st.meaningCards && e.gloss && pairs.length % 2 === 1;
    pairs.push({ word: e.word, gloss: e.gloss, pic, label: useMeaning ? e.gloss : pic, isText: !!useMeaning });
    if (pairs.length === st.pairs) break;
  }
  const cards = shuffle(pairs.flatMap((p, i) => [
    { pair: i, side: 'word', text: p.word },
    { pair: i, side: 'pic', text: p.label, isText: p.isText },
  ]), rand).map((c, id) => ({ ...c, id }));
  return { pairs, cards };
}

// ---------------- Lantern Words ----------------
// A calm spelling game: the word's letters float as lanterns among a few decoys, and the player
// lights them in order. Easy: short words, few decoys, a picture. Hard: longer words, decoys that
// look almost the same (same letter, different vowel sign), and the meaning only.

export function lanternSettings(cfg, level, diff = 'medium') {
  const alpha = isAlphabet(cfg);
  const L = effectiveLevel(level, diff);
  const lenMin = alpha ? (L <= 10 ? 3 : L <= 30 ? 4 : 5) : (L <= 10 ? 2 : L <= 30 ? 3 : 3);
  const lenMax = alpha ? (L <= 10 ? 4 : L <= 30 ? 5 : 7) : (L <= 10 ? 3 : L <= 30 ? 4 : 6);
  return {
    words: 4,
    lenMin,
    lenMax,
    decoys: diff === 'easy' ? 2 : diff === 'hard' ? 5 : 3,
    lookAlike: diff === 'hard' ? 0.8 : diff === 'medium' ? 0.4 : 0,
    picture: diff !== 'hard',
  };
}

/** Returns { words: [{ word, units, gloss, pic, lanterns: [{ id, text, real }] }], cat }. */
export function makeLanterns(cfg, entries, level, diff = 'medium') {
  return withHistory(histKey('lantern', cfg, diff, entries), level, 15,
    (L, avoid) => buildLanterns(cfg, entries, L, diff, avoid), (p) => p.words.map((w) => w.word));
}

function buildLanterns(cfg, entries, level, diff, avoid) {
  const rand = seededRandom(seedFor(`${cfg.id}:lantern:${level}`, diff));
  const st = lanternSettings(cfg, level, diff);
  const english = cfg.id === 'en';
  const fits = (e) => e.units.length >= st.lenMin && e.units.length <= st.lenMax
    && (english ? !!pictureFor(e) : !!e.gloss);
  let pool = entries.filter(fits);
  // A theme for the level when it has enough words; otherwise any words.
  const cat = categoryForLevel(cfg, level);
  const themed = pool.filter((e) => e.cat === cat);
  // Use the theme only if it still has enough words not used recently.
  const themedOk = themed.filter((e) => !avoid.has(e.word)).length >= st.words;
  if (themedOk) pool = themed;
  const allUnits = [...new Set(entries.flatMap((e) => e.units))];
  const chosen = [];
  const seen = new Set();
  for (const e of freshFirst(shuffle(pool, rand), avoid)) {
    const key = (e.glossEn !== undefined ? e.glossEn : e.gloss) || e.word;
    if (seen.has(key) || chosen.some((c) => c.word === e.word)) continue;
    seen.add(key);
    chosen.push(e);
    if (chosen.length === st.words) break;
  }
  const words = chosen.map((e) => {
    const inWord = new Set(e.units);
    const first = (u) => Array.from(u)[0];
    const alike = shuffle(allUnits.filter((u) => !inWord.has(u) && e.units.some((w) => first(w) === first(u))), rand);
    const other = shuffle(allUnits.filter((u) => !inWord.has(u)), rand);
    const decoys = [];
    for (let i = 0; i < st.decoys; i++) {
      const src = rand() < st.lookAlike && alike.length ? alike : other;
      const u = src.find((x) => !decoys.includes(x));
      if (u) decoys.push(u);
    }
    const lanterns = shuffle([...e.units.map((t) => ({ text: t, real: true })), ...decoys.map((t) => ({ text: t, real: false }))], rand)
      .map((l, id) => ({ ...l, id }));
    // An unclear picture is left out (the meaning is the clue); English always has a clear one.
    return { word: e.word, units: e.units, gloss: e.gloss || '', pic: st.picture || english ? pictureFor(e) : null, lanterns, cat: e.cat };
  });
  return { words, cat: themedOk ? cat : null };
}
