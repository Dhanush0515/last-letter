import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gameLetter } from '../src/keyboard-input.js';

test('the game accepts one deliberate ASCII letter key outside editable fields', () => {
  assert.equal(gameLetter({ key: 'e' }), 'E');
  assert.equal(gameLetter({ key: 'Q', shiftKey: true }), 'Q');
  for (const key of ['Enter', 'Escape', '1', 'é', 'ß']) assert.equal(gameLetter({ key }), null);
  for (const flag of ['repeat', 'defaultPrevented', 'isComposing', 'ctrlKey', 'metaKey', 'altKey']) {
    assert.equal(gameLetter({ key: 'e', [flag]: true }), null, flag);
  }
  assert.equal(gameLetter({ key: 'e', target: { closest: () => ({}) } }), null);
});
