// Puzzle generators for Word Search and Word Connect. Pure functions, no DOM.
import { seededRandom, shuffle } from './engine.js';
import { emojiFor } from './emoji.js';

const isAlphabet = (cfg) => cfg.script.mode === 'alphabet';

/** Category for a level: every category once (in a fixed shuffled order), then repeat. */
/**
 * Difficulty changes how hard a level is, not which level you are on:
 * Easy plays like a much earlier level, Hard like a much later one.
 */
export function effectiveLevel(level, diff = 'medium') {
  if (diff === 'easy') return Math.max(1, Math.ceil(level / 3));
  if (diff === 'hard') return level + 30;
  return level;
}
const seedFor = (base, diff) => (diff && diff !== 'medium' ? `${base}:${diff}` : base);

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
  const rand = seededRandom(seedFor(`${cfg.id}:search:${level}`, diff));
  const { size, count, dirs, minLen } = searchSettings(cfg, effectiveLevel(level, diff));
  for (let attempt = 0; attempt < Object.keys(cfg.categories).length; attempt++) {
    const cat = categoryForLevel(cfg, level, attempt);
    const pool = shuffle(
      entries.filter((e) => e.cat === cat && e.units.length >= minLen && e.units.length <= size),
      rand,
    );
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
    minLen: alpha ? 3 : 2,
    baseLen: alpha ? Math.min(7, 4 + Math.floor((level - 1) / 5)) : Math.min(5, 3 + Math.floor((level - 1) / 8)),
    maxWheel: alpha ? Math.min(7, 5 + Math.floor((level - 1) / 8)) : Math.min(8, 5 + Math.floor((level - 1) / 6)),
    words: Math.min(alpha ? 6 : 4, 3 + Math.floor((level - 1) / 6)),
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
 * Returns { wheel: units[], words: [entry], bonus: [entry], layout, cat }.
 * Tries the classic "all words from one word's letters" puzzle first (works well
 * in English), then falls back to a themed set of words sharing one wheel.
 */
export function makeConnect(cfg, entries, level, diff = 'medium') {
  const rand = seededRandom(seedFor(`${cfg.id}:connect:${level}`, diff));
  const st = connectSettings(cfg, effectiveLevel(level, diff));
  const usable = entries.filter((e) => e.units.length >= st.minLen);
  let words = null;
  let wheel = null;
  let cat = null;

  // 1. Base-word puzzle (all words come from one word's letters). Qualifying base words are
  //    used in a fixed shuffled order, so none repeats until all have been used. When only a
  //    few exist for this length, they are used on every 4th level only, for variety.
  const bases = qualifyingBases(cfg, usable, st.baseLen);
  const useBase = bases.length >= 20 || (bases.length > 0 && level % 4 === 0);
  if (useBase) {
    const round = bases.length >= 20 ? level - 1 : Math.floor(level / 4);
    const base = bases[round % bases.length];
    const fits = shuffle(usable.filter((e) => e.word !== base.word && canSpell(e.units, base.units)), rand);
    words = [base, ...fits.slice(0, st.words - 1)];
    wheel = base.units;
  }

  // 2. Themed puzzle: a few words from one category, wheel = all their units.
  if (!words) {
    for (let attempt = 0; attempt < 60 && !words; attempt++) {
      cat = categoryForLevel(cfg, level, attempt % Object.keys(cfg.categories).length);
      const pool = shuffle(usable.filter((e) => e.cat === cat && e.units.length <= st.maxWheel - 1), rand);
      const pick = [];
      for (const e of pool) {
        if (pick.length >= Math.min(st.words, 4)) break;
        if (unionUnits([...pick, e]).length <= st.maxWheel) pick.push(e);
      }
      if (pick.length >= 2) {
        words = pick;
        wheel = unionUnits(pick);
      }
    }
  }
  if (!words) throw new Error('Could not make a connect puzzle');

  const set = new Set(words.map((w) => w.word));
  const bonus = usable.filter((e) => !set.has(e.word) && canSpell(e.units, wheel));
  let layout = crossword(words, rand);
  if (layout && layout.placed.length < words.length) {
    // Words that would not cross become bonus words, if enough remain.
    if (layout.placed.length >= 3) {
      const placedSet = new Set(layout.placed.map((p) => p.word));
      bonus.push(...words.filter((w) => !placedSet.has(w.word)));
      words = words.filter((w) => placedSet.has(w.word));
    } else {
      layout = null;
    }
  }
  if (!layout) layout = rowsLayout(words);
  if (!cat) {
    const cats = counts(words.map((w) => w.cat));
    cat = [...cats.entries()].sort((a, b) => b[1] - a[1])[0][0];
  }
  return { wheel: shuffle(wheel, rand), words, bonus, layout, cat, themed: !!cat && words.every((w) => w.cat === cat) };
}

/** Each word on its own row. */
function rowsLayout(words) {
  const width = Math.max(...words.map((w) => w.units.length));
  return {
    rows: words.length,
    cols: width,
    placed: words.map((w, i) => ({ word: w.word, cells: w.units.map((u, j) => [i, j]) })),
    kind: 'rows',
  };
}

/** Simple crossword builder. Returns { rows, cols, placed: [{word, cells}] }. */
function crossword(words, rand) {
  let best = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    const order = attempt === 0 ? [...words].sort((a, b) => b.units.length - a.units.length) : shuffle(words, rand);
    const result = buildCross(order);
    if (!best || result.placed.length > best.placed.length ||
        (result.placed.length === best.placed.length && result.area < best.area)) best = result;
    if (best.placed.length === words.length && attempt > 5) break;
  }
  return best && best.placed.length >= 2 ? best : null;
}

function buildCross(order) {
  const cells = new Map(); // "r,c" -> unit
  const dirsAt = new Map(); // "r,c" -> directions of words using that cell
  const key = (r, c) => `${r},${c}`;
  const placed = [];
  const put = (w, r, c, dir) => {
    const cs = [];
    w.units.forEach((u, i) => {
      const rr = r + (dir === 'v' ? i : 0);
      const cc = c + (dir === 'h' ? i : 0);
      cells.set(key(rr, cc), u);
      dirsAt.set(key(rr, cc), (dirsAt.get(key(rr, cc)) || '') + dir);
      cs.push([rr, cc]);
    });
    placed.push({ word: w.word, cells: cs, dir });
  };
  const fits = (w, r, c, dir) => {
    const dr = dir === 'v' ? 1 : 0;
    const dc = dir === 'h' ? 1 : 0;
    const n = w.units.length;
    if (cells.has(key(r - dr, c - dc)) || cells.has(key(r + dr * n, c + dc * n))) return false;
    let crosses = 0;
    for (let i = 0; i < n; i++) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const v = cells.get(key(rr, cc));
      if (v !== undefined) {
        if (v !== w.units[i] || dirsAt.get(key(rr, cc)).includes(dir)) return false;
        crosses++;
      } else if (cells.has(key(rr + dc, cc + dr)) || cells.has(key(rr - dc, cc - dr))) {
        return false; // would touch a neighbouring word side by side
      }
    }
    return crosses > 0;
  };
  put(order[0], 0, 0, 'h');
  for (const w of order.slice(1)) {
    let done = false;
    for (const p of placed) {
      if (done) break;
      const dir = p.dir === 'h' ? 'v' : 'h';
      for (let i = 0; i < p.cells.length && !done; i++) {
        const [pr, pc] = p.cells[i];
        const pu = cells.get(key(pr, pc));
        for (let j = 0; j < w.units.length && !done; j++) {
          if (w.units[j] !== pu) continue;
          const r = dir === 'v' ? pr - j : pr;
          const c = dir === 'h' ? pc - j : pc;
          if (fits(w, r, c, dir)) {
            put(w, r, c, dir);
            done = true;
          }
        }
      }
    }
  }
  // Normalise to start at 0,0.
  const all = placed.flatMap((p) => p.cells);
  const minR = Math.min(...all.map((x) => x[0]));
  const minC = Math.min(...all.map((x) => x[1]));
  for (const p of placed) p.cells = p.cells.map(([r, c]) => [r - minR, c - minC]);
  const rows = Math.max(...all.map((x) => x[0])) - minR + 1;
  const cols = Math.max(...all.map((x) => x[1])) - minC + 1;
  return { rows, cols, placed: placed.map(({ word, cells: cs }) => ({ word, cells: cs })), area: rows * cols, kind: 'cross' };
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
  const rand = seededRandom(seedFor(`${cfg.id}:memory:${level}`, diff));
  const st = memorySettings(level, diff);
  const usedPics = new Set();
  const usedGloss = new Set();
  const pairs = [];
  for (const e of shuffle(entries.filter((x) => emojiFor(x)), rand)) {
    const pic = emojiFor(e);
    const g = (e.gloss || e.word).toLowerCase();
    if (usedPics.has(pic) || usedGloss.has(g)) continue; // every picture and meaning appears once
    usedPics.add(pic);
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
