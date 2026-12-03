// Daily streaks and streak freezes. Pure logic: the caller passes today's date key.
//
// - Overall streak: days in a row on which the player finished at least one puzzle in any game.
// - Game streaks: the same, but for each game separately.
// - Streak shields (stored as "freezes") protect the daily streak: each missed day uses one
//   automatically. The first is earned on day 20 of a streak, then one more every 30 days
//   (days 50, 80, 110…). At most 2 can be held.
// Streaks are shared across languages: playing in any language counts.

export const MAX_FREEZES = 2;
export const FIRST_SHIELD = 20;
export const SHIELD_EVERY = 30;
/** Does reaching this streak length earn a shield? Days 20, 50, 80, 110… */
export const earnsShield = (n) => n === FIRST_SHIELD || (n > FIRST_SHIELD && (n - FIRST_SHIELD) % SHIELD_EVERY === 0);
export const STREAK_BADGES = [3, 7, 14, 30, 50, 100, 200, 365];
const KEEP_DAYS = 60;

/** "2026-11-28" -> whole days since 1970, independent of time zone. */
export function dayNumber(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export function freshStreaks() {
  return {
    overall: { current: 0, best: 0, last: null },
    games: {},
    freezes: 0,
    days: {}, // dayNumber -> 'played' | 'frozen'
    badges: [],
  };
}

export function normalizeStreaks(s) {
  const f = freshStreaks();
  return { ...f, ...(s || {}), overall: { ...f.overall, ...((s && s.overall) || {}) }, games: { ...((s && s.games) || {}) } };
}

/**
 * Bring streaks up to today: use freezes for missed days, or end streaks.
 * Returns events: { type: 'frozen', days, saved } | { type: 'lost', length }.
 */
export function reconcile(s, todayKey) {
  const t = dayNumber(todayKey);
  const events = [];
  const o = s.overall;
  if (o.last !== null && o.current > 0) {
    const missed = t - o.last - 1;
    if (missed > 0) {
      if (s.freezes >= missed) {
        s.freezes -= missed;
        for (let i = 1; i <= missed; i++) s.days[o.last + i] = 'frozen';
        o.last = t - 1;
        events.push({ type: 'frozen', days: missed, saved: o.current });
      } else {
        events.push({ type: 'lost', length: o.current });
        o.current = 0;
      }
    }
  }
  for (const g of Object.values(s.games)) {
    if (g.last !== null && t - g.last > 1) g.current = 0;
  }
  for (const k of Object.keys(s.days)) if (Number(k) < t - KEEP_DAYS) delete s.days[k];
  return events;
}

/**
 * Record that a puzzle in `game` was finished today.
 * Returns events: reconcile's events, plus { type: 'day', current } the first time each day,
 * { type: 'freeze' } when a freeze is earned, { type: 'badge', days } for milestones,
 * and { type: 'game', game, current } the first time each day for that game.
 */
export function recordPlay(s, game, todayKey) {
  const events = reconcile(s, todayKey);
  const t = dayNumber(todayKey);
  const o = s.overall;
  if (o.last !== t) {
    o.current = o.last === t - 1 && o.current > 0 ? o.current + 1 : 1;
    o.last = t;
    o.best = Math.max(o.best, o.current);
    s.days[t] = 'played';
    events.push({ type: 'day', current: o.current });
    if (earnsShield(o.current) && s.freezes < MAX_FREEZES) {
      s.freezes++;
      events.push({ type: 'freeze' });
    }
    for (const b of STREAK_BADGES) {
      if (o.current >= b && !s.badges.includes(b)) {
        s.badges.push(b);
        events.push({ type: 'badge', days: b });
      }
    }
  }
  const g = (s.games[game] = s.games[game] || { current: 0, best: 0, last: null });
  if (g.last !== t) {
    g.current = g.last === t - 1 && g.current > 0 ? g.current + 1 : 1;
    g.last = t;
    g.best = Math.max(g.best, g.current);
    events.push({ type: 'game', game, current: g.current });
  }
  return events;
}

/** The game with the longest running streak today: { game, current, best } or null. */
export function bestGameStreak(s, todayKey) {
  let top = null;
  for (const [game, g] of Object.entries(s.games)) {
    const current = gameStreak(s, game, todayKey);
    if (current > 0 && (!top || current > top.current)) top = { game, current, best: g.best };
  }
  return top;
}

/** The current streak to show for a game (0 if it has lapsed). */
export function gameStreak(s, game, todayKey) {
  const g = s.games[game];
  if (!g || g.last === null) return 0;
  return dayNumber(todayKey) - g.last <= 1 ? g.current : 0;
}

/** Overall streak to show; 0 if it would end today without a play. */
export function overallStreak(s, todayKey) {
  const o = s.overall;
  if (o.last === null || o.current === 0) return 0;
  const missed = dayNumber(todayKey) - o.last - 1;
  return missed <= 0 || s.freezes >= missed ? o.current : 0;
}

/** Last n days, oldest first: [{ day, state: 'played'|'frozen'|null, today }] */
export function recentDays(s, todayKey, n = 7) {
  const t = dayNumber(todayKey);
  return Array.from({ length: n }, (_, i) => {
    const day = t - (n - 1 - i);
    return { day, state: s.days[day] || null, today: day === t };
  });
}
