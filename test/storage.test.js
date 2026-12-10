import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPacks, writePacks } from '../src/packs.js';
import { preferences, updatePreferences } from '../src/preferences.js';
import { records } from '../src/player-records.js';
import { getCharacter, saveCharacter } from '../src/characters.js';

function storage(t, contents) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: contents });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
}

test('valid stored data survives malformed records, preferences and packs', (t) => {
  const id = 'ab'.repeat(16);
  const values = new Map([
    ['last-letter-preferences', JSON.stringify({ master: 'invalid', musicVolume: 130, crt: false, avatar: 'unknown' })],
    ['last-letter-records', JSON.stringify({ games: 9, fastest: 'invalid', recent: [null], unlocked: false })],
    ['last-letter-packs', JSON.stringify([null, { id, name: 'Old pack', words: ['Arcade', 'Cabinet'] }])],
  ]);
  storage(t, { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) });
  assert.equal(preferences().master, 65);
  assert.equal(preferences().musicVolume, 100);
  assert.equal(preferences().crt, false);
  assert.equal(preferences().avatar, 'ghost');
  assert.equal(records().games, 9);
  assert.equal(records().fastest, null);
  assert.deepEqual(records().recent, []);
  assert.equal(getPacks()[0].id, id);
});

test('blocked browser storage retains settings and packs for the page lifetime', (t) => {
  const unavailable = () => { throw new Error('Storage unavailable'); };
  storage(t, { getItem: unavailable, setItem: unavailable });
  assert.equal(getCharacter(), 'classic');
  saveCharacter('wizard');
  assert.equal(getCharacter(), 'wizard');
  updatePreferences({ master: 42 });
  assert.equal(preferences().master, 42);
  writePacks([{ id: 'ba'.repeat(16), name: 'Temporary', words: ['Arcade', 'Cabinet'] }]);
  assert.equal(getPacks()[0].name, 'Temporary');
});
