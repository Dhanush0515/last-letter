import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS, addRecord, records } from '../src/player-records.js';

test('records tally weighted accuracy, wins, streaks, personal bests, and achievements', () => {
  let stats = records();
  for (let id = 0; id < 5; id++) {
    stats = addRecord(stats, { id, mode: 'solo', won: true, score: 800 + id, fastest: 12 - id,
      attempts: 3, correct: 3, lives: 1, difficulty: 'Nightmare' });
  }
  const online = { id: 'online', mode: 'shared', won: false, score: 100, fastest: null, correct: 2, attempts: 6, players: 6 };
  stats = addRecord(stats, online);
  assert.equal(addRecord(stats, online), stats);
  stats = addRecord(stats, { id: 7, mode: 'solo', won: false, score: 10, fastest: null, correct: 0, attempts: 1 });
  assert.equal(stats.games, 7);
  assert.equal(stats.wins, 5);
  assert.equal(stats.losses, 2);
  assert.equal(stats.bestScore, 804);
  assert.equal(stats.fastest, 8);
  assert.equal(stats.attempts, 22);
  assert.equal(stats.correct, 17);
  assert.equal(stats.soloStreak, 0);
  assert.equal(stats.bestSoloStreak, 5);
  assert(ACHIEVEMENTS.length >= 12);
  for (const id of ['perfect', 'streak-five', 'nightmare', 'shared', 'six']) assert(stats.unlocked.includes(id));
});
