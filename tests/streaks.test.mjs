import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshStreaks, recordPlay, reconcile, overallStreak, gameStreak, recentDays, earnsShield, bestGameStreak } from '../js/streaks.js';

const day = (n) => {
  const d = new Date(Date.UTC(2026, 10, 1 + n));
  return d.toISOString().slice(0, 10);
};

test('streak grows on consecutive days and counts once per day', () => {
  const s = freshStreaks();
  recordPlay(s, 'guess', day(0));
  recordPlay(s, 'search', day(0));
  assert.equal(s.overall.current, 1);
  recordPlay(s, 'guess', day(1));
  recordPlay(s, 'guess', day(2));
  assert.equal(s.overall.current, 3);
  assert.equal(gameStreak(s, 'guess', day(2)), 3);
  assert.equal(gameStreak(s, 'search', day(2)), 0);
  assert.ok(s.badges.includes(3));
});

test('shields: first on day 20, then every 30 days (50, 80…), at most 2', () => {
  const s = freshStreaks();
  for (let i = 0; i < 19; i++) recordPlay(s, 'guess', day(i));
  assert.equal(s.freezes, 0, 'none before day 20');
  recordPlay(s, 'guess', day(19));
  assert.equal(s.freezes, 1, 'one on day 20');
  for (let i = 20; i < 49; i++) recordPlay(s, 'guess', day(i));
  assert.equal(s.freezes, 1, 'none between 21 and 49');
  recordPlay(s, 'guess', day(49));
  assert.equal(s.freezes, 2, 'another on day 50');
  for (let i = 50; i < 80; i++) recordPlay(s, 'guess', day(i));
  assert.equal(s.freezes, 2, 'never more than 2');
  assert.ok(earnsShield(110) && !earnsShield(30) && !earnsShield(7));
});

test('shields cover missed days and keep the streak', () => {
  const s = freshStreaks();
  for (let i = 0; i < 20; i++) recordPlay(s, 'guess', day(i));
  assert.equal(s.freezes, 1);
  const ev = recordPlay(s, 'guess', day(21)); // missed day 20
  assert.equal(ev[0].type, 'frozen');
  assert.equal(s.overall.current, 21);
  assert.equal(s.freezes, 0);
  assert.equal(gameStreak(s, 'guess', day(21)), 1, 'game streaks are not protected');
  const week = recentDays(s, day(21));
  assert.equal(week[5].state, 'frozen');
});

test('best game streak: the game with the longest running streak', () => {
  const s = freshStreaks();
  for (let i = 0; i < 5; i++) recordPlay(s, 'search', day(i));
  for (let i = 3; i < 5; i++) recordPlay(s, 'guess', day(i));
  assert.deepEqual(bestGameStreak(s, day(4)), { game: 'search', current: 5, best: 5 });
  assert.equal(bestGameStreak(s, day(7)), null, 'all lapsed');
});

test('missing more days than shields ends the streak', () => {
  const s = freshStreaks();
  for (let i = 0; i < 20; i++) recordPlay(s, 'guess', day(i));
  assert.equal(overallStreak(s, day(21)), 20, 'still alive with one shield');
  assert.equal(overallStreak(s, day(22)), 0);
  const ev = reconcile(s, day(22));
  assert.deepEqual(ev, [{ type: 'lost', length: 20 }]);
  recordPlay(s, 'guess', day(22));
  assert.equal(s.overall.current, 1);
  assert.equal(s.overall.best, 20);
});
