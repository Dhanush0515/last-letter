import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePack, validatePack } from '../src/packs.js';
import { pickFrom } from '../src/words.js';

test('custom packs normalize words and parse TXT, JSON arrays, and JSON exports', () => {
  const words = ['Café-Jazz', 'Mint Tea'];
  const pack = { name: 'Café', words: ['Cafe-Jazz', 'Mint Tea'] };
  assert.deepEqual(parsePack(words.join('\r\n'), 'Café', false), pack);
  assert.deepEqual(parsePack(JSON.stringify(words), 'Café', true), pack);
  assert.deepEqual(parsePack(JSON.stringify(pack), 'unused', true), pack);
  assert.equal(pickFrom(pack.words, 'café jazz', () => 0), 'Mint Tea');
});

test('custom packs reject duplicates, empty sets, unsupported text, and oversized entries or uploads', () => {
  assert.throws(() => validatePack({ name: 'Pack', words: ['Café-Jazz', 'Cafe jazz'] }), /duplicates/);
  assert.throws(() => validatePack({ name: 'Pack', words: [] }), /2–80/);
  assert.throws(() => validatePack({ name: 'Pack', words: ['<script>', 'Snow'] }), /letters/);
  assert.throws(() => validatePack({ name: 'Pack', words: ['a'.repeat(61), 'Snow'] }), /60 characters/);
  assert.throws(() => parsePack('é'.repeat(6001), 'Pack', false), /12 KB/);
});

test('rich TXT and JSON entries round-trip while legacy entries remain playable at any difficulty', async () => {
  const { formatPackLine, packEntries } = await import('../src/packs.js');
  const rich = { answer: 'Café Mocha', category: 'Drinks', difficulty: 'Medium',
    riddle: 'A morning wake-up call met a bar of chocolate.', secondary: 'Espresso is mixed with milk and cocoa.' };
  const pack = { name: 'Café menu', words: [rich, 'Fruit Punch'] };
  const txt = pack.words.map(formatPackLine).join('\n');
  const expected = { ...pack, words: [{ ...rich, answer: 'Cafe Mocha' }, 'Fruit Punch'] };
  assert.deepEqual(parsePack(txt, pack.name, false), expected);
  assert.deepEqual(parsePack(JSON.stringify(pack), '', true), expected);
  assert.deepEqual(packEntries(expected, 'Hard'), [{ answer: 'Fruit Punch', category: 'Café menu' }]);
  assert.equal(packEntries(expected, 'Medium')[0].category, 'Drinks');
});

test('rich entries reject direct answer disclosure, invalid fields, and oversized aggregate payloads', () => {
  const bad = (entry) => validatePack({ name: 'Test', words: [entry, 'Bread'] });
  assert.throws(() => bad({ answer: 'Café Mocha', riddle: 'Try cafe-mocha.' }), /contains the answer/);
  assert.throws(() => bad({ answer: 'Pear', riddle: '<b>fruit</b>' }), /plain text/);
  assert.throws(() => bad({ answer: 'Pear', difficulty: 'Expert' }), /difficulty/i);
  const veryLong = { riddle: 'Long custom clue. '.repeat(10), secondary: 'More details. '.repeat(10) };
  assert.throws(() => validatePack({ name: 'Test', words: Array.from({ length: 60 }, (_, i) => ({ ...veryLong, answer: `Answer ${i}` })) }), /12 KB/);
});
