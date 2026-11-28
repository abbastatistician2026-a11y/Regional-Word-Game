import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  linearTrend, movingAverage, recall, practise, memorySummary, project, stageFor, insights, lastDays, BANNED, median,
} from '../js/stats-model.js';

test('linear trend finds a clear slope with a range around it', () => {
  const xs = Array.from({ length: 20 }, (_, i) => i);
  const ys = xs.map((x) => 100 - 2 * x + (x % 3) - 1);
  const t = linearTrend(xs, ys);
  assert.ok(Math.abs(t.slope + 2) < 0.2);
  assert.ok(t.low < t.slope && t.slope < t.high);
  assert.equal(linearTrend([1, 2], [1, 2]), null, 'too little data');
});

test('moving average and median', () => {
  assert.deepEqual(movingAverage([2, 4, 6], 2), [2, 3, 5]);
  assert.equal(median([5, 1, 3]), 3);
});

test('memory fades with time and spaced practice helps more than cramming', () => {
  const m = practise(null, 0, true);
  assert.ok(recall(m, 0) > recall(m, 3));
  // Two practices a day apart vs two on the same day
  const spaced = practise(practise(null, 0, true), 1, true);
  const crammed = practise(practise(null, 0, true), 0.01, true);
  assert.ok(spaced.s > crammed.s, 'spaced practice builds a stronger memory');
  assert.ok(practise(m, 1, false).s < m.s, 'a miss weakens memory');
});

test('memory summary gives a range that contains the estimate', () => {
  const mem = {};
  for (let i = 0; i < 40; i++) mem[`w${i}`] = { s: 1 + (i % 10), last: 10 - (i % 5), n: 2, ok: 2 };
  const s = memorySummary(mem, 10);
  assert.equal(s.met, 40);
  assert.ok(s.low <= s.expected && s.expected <= s.high);
  assert.equal(s.buckets.strong + s.buckets.fading + s.buckets.weak, 40);
});

test('projection has a widening range, grows with more practice, and never exceeds the words in the app', () => {
  const base = { rates: [1, 1.5, 0.7, 2], days: 60, metNow: 20, rememberedNow: 15, poolSize: 300 };
  const a = project({ ...base, minutesPerDay: 5 });
  const b = project({ ...base, minutesPerDay: 20 });
  assert.equal(a.length, 60);
  assert.ok(b[59].mid > a[59].mid, 'more minutes, more words');
  assert.ok(a.every((d) => d.low <= d.mid && d.mid <= d.high));
  assert.ok(b.every((d) => d.high <= 300));
  assert.ok(a[59].high - a[59].low >= a[0].high - a[0].low, 'less sure further ahead');
});

test('stages are the app\'s own', () => {
  assert.equal(stageFor(0).name, 'Starter');
  assert.equal(stageFor(160).name, 'Foundation');
  assert.equal(stageFor(30).toNext, 45);
});

const DAY = (k, ms, extra = {}) => [k, { ms, sessions: 1, levels: {}, answers: 0, correct: 0, newWords: 3, ...extra }];

test('insights need enough data and use plain, careful words', () => {
  const few = insights({ days: Object.fromEntries([DAY('2026-11-28', 600000)]), todayKey: '2026-11-28', levelTimes: {}, sessions: [], memory: null });
  assert.equal(few.length, 1, 'only the "growing" card with one day of data');
  const days = Object.fromEntries(Array.from({ length: 12 }, (_, i) => DAY(`2026-11-${String(17 + i).padStart(2, '0')}`, 8 * 60000)));
  const cards = insights({
    days, todayKey: '2026-11-28',
    levelTimes: { guess: [90, 85, 80, 82, 70, 66, 60, 58, 55, 50] },
    sessions: [{ ms: 600000, levels: 3 }, { ms: 480000, levels: 2 }, { ms: 700000, levels: 4 }],
    memory: { met: 50, expected: 38, low: 33, high: 43, buckets: { strong: 30, fading: 12, weak: 8 } },
  });
  const text = cards.map((c) => `${c.title} ${c.text}`).join(' ');
  assert.match(text, /faster/);
  assert.match(text, /about/);
  for (const bad of BANNED) assert.doesNotMatch(text, bad);
  // No statistics jargon in what players read.
  assert.doesNotMatch(text, /regression|confidence|interval|standard error|p-value|percentile|variance|slope|significan/i);
});

test('no player-facing file uses certain or absolute wording', () => {
  const files = ['js/stats-model.js', 'js/games/insights.js', 'js/games/course.js', 'index.html', 'privacy.html', 'terms.html'];
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    // Ignore code comments and the list of banned words itself.
    const text = fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/export const BANNED.*$/m, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/width\s*=\s*'100%'/g, '');  // a progress bar's width is not text players read
    for (const bad of BANNED) {
      const m = text.match(bad);
      // The legal pages may say "we do not guarantee" — that is a disclaimer, so allow it there.
      if (m && /privacy|terms/.test(f) && /not guarantee|no guarantee|without guarantee/i.test(text.slice(Math.max(0, m.index - 20), m.index + 20))) continue;
      assert.equal(m, null, `${f} contains "${m && m[0]}"`);
    }
  }
});

test('lastDays fills missing days with zero', () => {
  const d = lastDays({ '2026-11-27': { ms: 120000 } }, '2026-11-28', 3);
  assert.deepEqual(d.map((x) => x.minutes), [0, 2, 0]);
});
