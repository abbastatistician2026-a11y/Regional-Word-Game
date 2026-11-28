import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshStreaks, recordPlay, reconcile, overallStreak, gameStreak, recentDays } from '../js/streaks.js';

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

test('a freeze is earned every 7 days, at most 2', () => {
  const s = freshStreaks();
  for (let i = 0; i < 21; i++) recordPlay(s, 'guess', day(i));
  assert.equal(s.overall.current, 21);
  assert.equal(s.freezes, 2);
});

test('freezes cover missed days and keep the streak', () => {
  const s = freshStreaks();
  for (let i = 0; i < 7; i++) recordPlay(s, 'guess', day(i));
  assert.equal(s.freezes, 1);
  const ev = recordPlay(s, 'guess', day(8)); // missed day 7
  assert.equal(ev[0].type, 'frozen');
  assert.equal(s.overall.current, 8);
  assert.equal(s.freezes, 0);
  assert.equal(gameStreak(s, 'guess', day(8)), 1, 'game streaks are not frozen');
  const week = recentDays(s, day(8));
  assert.equal(week[5].state, 'frozen');
});

test('missing more days than freezes ends the streak', () => {
  const s = freshStreaks();
  for (let i = 0; i < 7; i++) recordPlay(s, 'guess', day(i));
  assert.equal(overallStreak(s, day(8)), 7, 'still alive with one freeze');
  assert.equal(overallStreak(s, day(9)), 0);
  const ev = reconcile(s, day(9));
  assert.deepEqual(ev, [{ type: 'lost', length: 7 }]);
  recordPlay(s, 'guess', day(9));
  assert.equal(s.overall.current, 1);
  assert.equal(s.overall.best, 7);
});
