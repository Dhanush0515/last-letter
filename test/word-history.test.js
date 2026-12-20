import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWordHistory, drawWord, savedWordHistory } from '../src/word-history.js';
import { buildWordPool, poolDescription } from '../src/word-pool.js';

test('draws in complete cycles, reshuffles and avoids a repeat at each cycle boundary', () => {
  const pool = Array.from({ length: 10 }, (_, index) => `Word ${index}`);
  const history = createWordHistory();
  let last;
  for (let cycle = 0; cycle < 10; cycle++) {
    const draws = pool.map(() => drawWord(pool, history, 'pool', () => cycle % 2 ? 0.999 : 0));
    assert.equal(new Set(draws).size, 10);
    assert.notEqual(draws[0], last);
    last = draws.at(-1);
  }
  assert.equal(history.draws, 100);
});

test('retains normalized identities when the eligible filter changes and restores saved state', () => {
  const history = createWordHistory();
  const random = () => 0;
  assert.equal(drawWord(['Cafe-Jazz', 'Mint Tea'], history, 'drinks', random), 'Cafe-Jazz');
  const restored = createWordHistory(JSON.parse(JSON.stringify(savedWordHistory(history))));
  const rich = { answer: 'Café jazz' };
  assert.equal(drawWord([rich, 'Mint Tea', 'Green Tea'], restored, 'mixed', random), 'Mint Tea');
  assert.equal(drawWord(['Cafe Jazz', rich, 'Green Tea'], restored, 'blends', random), 'Green Tea');
  assert.equal(drawWord(['Cafe Jazz', rich, 'Mint Tea'], restored, 'drinks', random), rich);
  assert.equal(drawWord(['Mint Tea'], restored, 'single', random), 'Mint Tea');
  assert.equal(drawWord(['Mint Tea'], restored, 'single', random), 'Mint Tea');
  assert.equal(drawWord(['Cafe Jazz', 'Mint Tea'], createWordHistory(), 'drinks', random), 'Cafe Jazz');
});

test('custom pool replacement and mixing keep difficulty and deduplicate answers', () => {
  const settings = { category: 'Cricket', difficulty: 'Easy' };
  const words = [{ answer: 'Batting', difficulty: 'Easy', category: 'Custom Cricket' },
    { answer: 'Unlisted Card', difficulty: 'Medium' }];
  const pack = { name: 'Guest pack', words };
  const replacement = buildWordPool(settings, { ...pack, mix: false });
  assert.deepEqual(replacement.words, [words[0]]);
  assert.match(poolDescription(replacement.words.length, 10), /1 eligible.*smaller than the match/);
  const mixed = buildWordPool(settings, { ...pack, mix: true });
  assert.equal(mixed.words.length, 12);
  assert.deepEqual(mixed.words[0], words[0]);
  assert.equal(buildWordPool({ ...settings, difficulty: 'Hard' }, pack).customFallback, true);
});

test('category and difficulty filters build one distinct eligible pool with exclusions', () => {
  const combined = buildWordPool({ categories: ['Cricket', 'IPL'], difficulties: ['Easy', 'Hard'] });
  assert.equal(combined.words.length, 48);
  assert(combined.words.includes('Batting'));
  assert(combined.words.includes('Mumbai Indians'));
  assert(combined.words.includes('Bodyline'));
  assert(!combined.words.includes('Purple Cap'));
  const excluded = buildWordPool({ categories: ['Mixed Categories'], excludedCategories: ['IPL'],
    difficulties: ['Easy', 'Medium', 'Hard', 'Nightmare'] });
  assert.equal(excluded.words.length, 2759);
  assert(!excluded.words.includes('Mumbai Indians'));
  assert(excluded.words.includes('Virat Kohli'));
  assert.equal(new Set(excluded.words).size, excluded.words.length);
  const legacy = buildWordPool({ category: 'IPL', difficulty: 'Easy' });
  assert.equal(legacy.words.length, 12);
  assert.equal(buildWordPool({ categories: ['IPL'], excludedCategories: ['IPL'], difficulties: ['Easy'] }).words.length, 0);
});

test('overlapping cinema selections and transliteration aliases preserve one draw identity', () => {
  const settings = { categories: ['Indian Cinema', 'Kannada Cinema'], difficulties: ['Medium'] };
  const pool = buildWordPool(settings);
  assert.equal(pool.words.filter((word) => word === 'Kantara').length, 1);
  assert.equal(pool.words.filter((word) => word === 'Dia').length, 1);
  const history = createWordHistory();
  const known = drawWord(['Mysuru Palace'], history, 'geo', () => 0);
  assert.equal(known, 'Mysuru Palace');
  assert.equal(drawWord(['Mysore Palace', 'Hampi'], history, 'local', () => 0), 'Hampi');
});
