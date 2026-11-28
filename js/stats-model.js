// Learning statistics: pure functions, no DOM, fully tested (tests/stats-model.test.mjs).
//
// Everything a player sees is written in plain English and is always an estimate with a
// range. Nothing here may ever claim certainty. The words "guarantee", "100%", "certain",
// "definitely" and "will improve" are banned from player-facing text (a test checks this file).
//
// Research behind the models (described to players in plain words on the Insights screen):
//  - Forgetting curve: memory of a new word fades over time unless it is practised
//    (Ebbinghaus, 1885; many later replications).
//  - Spaced practice: practising on several separate days helps memory more than the same
//    amount of practice in one sitting (Cepeda, Pashler, Vul, Wixted & Rohrer, 2006,
//    Psychological Bulletin, a review of hundreds of studies).

// ---------------- Small statistics helpers ----------------

export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function median(xs) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function quantile(xs, q) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export function movingAverage(xs, k = 7) {
  return xs.map((_, i) => mean(xs.slice(Math.max(0, i - k + 1), i + 1)));
}

/** Simple straight-line fit y = a + b·x, with the standard error of the slope. */
export function linearTrend(xs, ys) {
  const n = xs.length;
  if (n < 3) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let sse = 0;
  for (let i = 0; i < n; i++) sse += (ys[i] - (intercept + slope * xs[i])) ** 2;
  const se = Math.sqrt(sse / Math.max(1, n - 2) / sxx);
  // 80% range for the slope (normal approximation; t-quantile for small samples).
  const z = n >= 30 ? 1.2816 : [0, 0, 0, 1.886, 1.638, 1.533, 1.476, 1.44, 1.415, 1.397, 1.383][n] || 1.33;
  return { slope, intercept, low: slope - z * se, high: slope + z * se, n };
}

/** Seeded random numbers so a projection does not jump around between redraws. */
function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------- Memory model (per word) ----------------
// Each word has a "strength" in days. The chance of still remembering it after t days is
// exp(-t / strength). Practising after a gap raises strength more than practising again
// straight away (spaced practice). A miss lowers it.

export function recall(m, today) {
  if (!m) return 0;
  return Math.exp(-Math.max(0, today - m.last) / Math.max(0.5, m.s));
}

export function practise(m, today, ok) {
  if (!m) return { s: ok ? 1.5 : 0.8, last: today, n: 1, ok: ok ? 1 : 0 };
  const r = recall(m, today);
  const gap = today - m.last;
  let s = m.s;
  if (!ok) s = Math.max(0.8, s * 0.5);
  else if (gap < 0.5) s *= 1.1; // same day again: small gain
  else s *= 1.5 + 2 * (1 - r); // after a gap: bigger gain, more if it had started to fade
  return { s: Math.min(s, 365), last: today, n: m.n + 1, ok: m.ok + (ok ? 1 : 0) };
}

/** Expected number of words remembered today, and how many are strong / fading / weak. */
export function memorySummary(memory, today) {
  let expected = 0;
  let variance = 0;
  const buckets = { strong: 0, fading: 0, weak: 0 };
  const fading = [];
  for (const [word, m] of Object.entries(memory)) {
    const p = recall(m, today);
    expected += p;
    variance += p * (1 - p);
    if (p >= 0.8) buckets.strong++;
    else if (p >= 0.5) { buckets.fading++; fading.push([word, p]); } else { buckets.weak++; fading.push([word, p]); }
  }
  fading.sort((a, b) => b[1] - a[1]);
  const sd = Math.sqrt(variance);
  return {
    met: Object.keys(memory).length,
    expected,
    low: Math.max(0, Math.floor(expected - 1.28 * sd)),
    high: Math.ceil(expected + 1.28 * sd),
    buckets,
    toReview: fading.slice(0, 8).map(([w]) => w),
  };
}

// ---------------- Daily summaries ----------------

/** Turn the stored day records into tidy arrays for the last `n` days (oldest first). */
export function lastDays(days, todayKey, n) {
  const out = [];
  const [y, m, d] = todayKey.split('-').map(Number);
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    const key = dt.toISOString().slice(0, 10);
    const rec = days[key] || null;
    out.push({ key, label: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), minutes: rec ? rec.ms / 60000 : 0, rec });
  }
  return out;
}

/** Learning speed: new words met per active minute, per day played (for projections). */
export function dailyRates(days) {
  return Object.values(days)
    .filter((r) => r.ms >= 60000)
    .map((r) => (r.newWords || 0) / (r.ms / 60000));
}

/**
 * "What if" projection: words likely remembered after playing `minutesPerDay` for `days`
 * more days. Uses the player's own daily learning speeds (resampled at random, many times)
 * and the memory model, and never goes beyond the words the app contains.
 * Returns per-day { low, mid, high } (the middle 80% of simulated outcomes).
 */
export function project({ rates, minutesPerDay, days, metNow, rememberedNow, poolSize, seed = 7, runs = 300 }) {
  const usable = rates.length ? rates : [0.5]; // before any data: a cautious starting guess
  const rand = rng(seed);
  const paths = [];
  for (let r = 0; r < runs; r++) {
    let met = metNow;
    let remembered = rememberedNow;
    const path = [];
    for (let d = 1; d <= days; d++) {
      // Some days are missed: assume the player plays on about 6 days out of 7.
      if (rand() < 6 / 7) {
        const rate = usable[Math.floor(rand() * usable.length)] * (0.8 + 0.4 * rand());
        const fresh = Math.min(poolSize - met, rate * minutesPerDay);
        met += fresh;
        // Regular practice keeps most words; new words start out less certain.
        // Words met once are often forgotten; practice brings some back. Kept deliberately modest.
        remembered = Math.min(met, remembered * 0.99 + fresh * 0.5 + (met - remembered) * 0.05);
      } else {
        remembered *= 0.97;
      }
      path.push(remembered);
    }
    paths.push(path);
  }
  return Array.from({ length: days }, (_, d) => {
    const vals = paths.map((p) => p[d]);
    return { low: Math.round(quantile(vals, 0.1)), mid: Math.round(quantile(vals, 0.5)), high: Math.round(quantile(vals, 0.9)) };
  });
}

// ---------------- Stages (the app's own, not official levels) ----------------

export const STAGES = [
  { min: 0, name: 'Starter', text: 'You are taking your first steps.' },
  { min: 25, name: 'Explorer', text: 'You know a good handful of everyday words.' },
  { min: 75, name: 'Builder', text: 'You can recognise many common words on sight.' },
  { min: 150, name: 'Foundation', text: 'You have a solid base of everyday words.' },
  { min: 250, name: 'Strong foundation', text: 'You know most of the everyday words in this app.' },
];

export function stageFor(remembered) {
  let s = STAGES[0];
  for (const x of STAGES) if (remembered >= x.min) s = x;
  const next = STAGES[STAGES.indexOf(s) + 1] || null;
  return { ...s, next, toNext: next ? Math.max(0, Math.ceil(next.min - remembered)) : 0 };
}

// ---------------- Plain-English insight cards ----------------

const round = (x) => Math.round(x);
const fmtMin = (m) => (m < 1 ? 'under a minute' : `${round(m)} minute${round(m) === 1 ? '' : 's'}`);

/**
 * Insight cards from the player's data. Each card appears only when there is enough data.
 * a = { days (object of day records), todayKey, memory summary, levelTimes {game: [sec...]}, sessions [] }
 */
export function insights(a) {
  const cards = [];
  const daysPlayed = Object.values(a.days).filter((r) => r.ms >= 30000).length;
  const last14 = lastDays(a.days, a.todayKey, 14);
  const minutes14 = last14.map((d) => d.minutes);
  const active14 = minutes14.filter((m) => m > 0.5);

  if (daysPlayed < 2) {
    cards.push({ icon: '🌱', title: 'Your insights are growing', text: 'Play on a few different days and this page will start to show your patterns. Two or three days of play is usually enough for the first insights.' });
    return cards;
  }

  // Time
  if (active14.length >= 2) {
    const avg = mean(active14);
    cards.push({ icon: '⏱️', title: 'Your practice time', text: `On the days you played in the last two weeks, you practised for about ${fmtMin(avg)} a day, on ${active14.length} of 14 days.` });
  }

  // Consistency (spaced practice)
  const spread = active14.length / 14;
  if (spread < 0.5 && mean(active14) > 15) {
    cards.push({ icon: '📅', title: 'Tip: shorter, more often', text: 'Research on memory suggests that practising a little on many days usually helps you remember more than one long session. Try splitting your time across more days.' });
  } else if (spread >= 0.7) {
    cards.push({ icon: '🌟', title: 'Great habit', text: `You played on ${active14.length} of the last 14 days. Regular practice like this is one of the habits most strongly linked to remembering new words.` });
  }

  // Pace per game
  for (const [game, name] of [['guess', 'Guess the Word'], ['search', 'Word Search'], ['connect', 'Word Connect']]) {
    const t = a.levelTimes[game] || [];
    if (t.length < 6) continue;
    const trend = linearTrend(t.map((_, i) => i), t);
    if (!trend) continue;
    const per10 = -trend.slope * 10;
    const perLevel = Math.abs(trend.slope);
    const speedText = perLevel >= 1 ? `about ${round(perLevel)} second${round(perLevel) === 1 ? '' : 's'} per level` : `about ${round(Math.abs(per10))} seconds every 10 levels`;
    if (trend.high < 0) {
      cards.push({ icon: '⚡', title: `Getting faster at ${name}`, text: `Over your last ${t.length} levels you have been getting quicker, by ${speedText}. Your typical level now takes about ${round(median(t.slice(-5)))} seconds.` });
    } else if (trend.low > 0) {
      cards.push({ icon: '🧗', title: `${name} is getting harder`, text: `Levels are taking you a little longer (${speedText}). That is normal: words get longer as levels rise.` });
    } else {
      cards.push({ icon: '🎯', title: `Steady at ${name}`, text: `Your typical level takes about ${round(median(t))} seconds, and your speed has stayed fairly steady.` });
    }
  }

  // Sessions
  if (a.sessions.length >= 3) {
    const lv = a.sessions.map((s) => s.levels);
    const mins = a.sessions.map((s) => s.ms / 60000);
    cards.push({ icon: '🎮', title: 'Your play sessions', text: `A typical session lasts about ${fmtMin(median(mins))} and you finish about ${round(median(lv))} level${round(median(lv)) === 1 ? '' : 's'} in it.` });
  }

  // Memory
  if (a.memory && a.memory.met >= 5) {
    const m = a.memory;
    cards.push({ icon: '🧠', title: 'Words you likely remember', text: `You have met ${m.met} words. Our memory model estimates you remember about ${round(m.expected)} of them today (likely between ${m.low} and ${m.high}).` });
    if (m.buckets.fading + m.buckets.weak >= 3) {
      cards.push({ icon: '🔁', title: 'Some words are fading', text: `${m.buckets.fading + m.buckets.weak} words have not been practised for a while. A quick review in your Word Book can help bring them back.` });
    }
  }
  return cards;
}

/** Words used in player-facing text that must never appear (tested). */
export const BANNED = [/guarantee/i, /100\s*%/, /\bcertain(ly)?\b/i, /\bdefinitely\b/i, /\bwill improve\b/i, /\bproven\b/i];
