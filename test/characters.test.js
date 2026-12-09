import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, characterStage, validCharacter } from '../src/characters.js';

test('eight distinct characters support every configured life count', () => {
  assert.equal(Object.keys(CHARACTERS).length, 8);
  assert.equal(new Set(Object.values(CHARACTERS).map(({ head }) => head.join(''))).size, 8);
  assert(!validCharacter('__proto__'));
  for (let total = 4; total <= 10; total++) {
    const stages = Array.from({ length: total + 1 }, (_, lost) => characterStage(lost, total));
    assert.equal(stages[0], 0);
    assert.equal(stages.at(-1), 6);
    assert(stages.slice(1).every((stage, index) => stage >= stages[index]));
  }
});
