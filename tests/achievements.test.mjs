import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS, TITLES, evaluate, titleFor, localName } from '../js/achievements.js';

test('every achievement and title has a name in every learning language', () => {
  for (const item of [...ACHIEVEMENTS, ...TITLES]) {
    for (const id of ['en', 'ta', 'hi', 'kn', 'ur']) assert.ok(item[id] && item[id].trim(), `${item.en} missing ${id}`);
  }
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length, 'unique ids');
  assert.equal(localName(ACHIEVEMENTS[0], 'en'), 'First Step');
});

test('achievements are earned at their goal, and titles rise with them', () => {
  const none = evaluate({});
  assert.equal(none.filter((a) => a.earned).length, 0);
  assert.equal(titleFor(0).en, 'Newcomer');
  const some = evaluate({ levels: 10, streak: 3 });
  assert.deepEqual(some.filter((a) => a.earned).map((a) => a.id), ['first', 'sprout', 'spark']);
  assert.equal(titleFor(3).en, 'Explorer');
  assert.equal(titleFor(ACHIEVEMENTS.length).en, 'Champion');
  assert.equal(titleFor(ACHIEVEMENTS.length).next, null);
  // The top title must be reachable.
  assert.ok(TITLES[TITLES.length - 1].min <= ACHIEVEMENTS.length);
});
