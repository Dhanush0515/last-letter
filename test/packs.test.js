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
