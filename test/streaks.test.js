import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStreak, updateStreak } from '../src/streaks.js';

test('streak thresholds pay once per round and ignore non-manual or rejected inputs', () => {
  const streak = createStreak();
  assert.equal(updateStreak(streak, 'correct', true), 0);
  for (const feedback of ['hint', 'extra-clue', 'repeat', 'invalid', 'ended']) {
    assert.equal(updateStreak(streak, feedback, false), 0);
  }
  assert.equal(updateStreak(streak, 'correct', false), 0);
  assert.equal(streak.length, 1);
  assert.equal(updateStreak(streak, 'correct', true), 0);
  assert.equal(updateStreak(streak, 'correct', true), 50);
  assert.equal(updateStreak(streak, 'incorrect', false), 0);
  assert.equal(streak.length, 0);
  assert.deepEqual(Array.from({ length: 7 }, () => updateStreak(streak, 'correct', true)),
    [0, 0, 0, 0, 100, 0, 150]);
  assert.equal(streak.points, 300);
  assert.equal(createStreak().points, 0);
});
