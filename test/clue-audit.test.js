import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dictionaryEntries } from '../src/clues.js';
import { clueBatches, writtenClues } from '../src/dictionary/riddles.js';
import { auditClues } from '../scripts/clue-audit.mjs';

test('the development clue batch is valid and all original answers remain in the catalog', () => {
  const snapshot = auditClues(dictionaryEntries, writtenClues);
  assert.deepEqual(snapshot.errors, []);
  assert.equal(snapshot.total, 2102);
  assert.equal(snapshot.primary, clueBatches.flatMap((batch) => Object.keys(batch)).length);
  assert.equal(snapshot.secondary, snapshot.primary);
  assert.equal(snapshot.missingPrimary.length, snapshot.total - snapshot.primary);
});

test('the audit identifies unknown keys, missing extra clues, answer leakage and repeated clues', () => {
  const riddle = 'The pear wears a coat of green.';
  const fixtures = new Map([
    ['PEAR', { answer: 'Pear', category: 'Food and Drinks', difficulty: 'Easy', riddle }],
    ['BEAR', { answer: 'Bear', category: 'Animals', difficulty: 'Easy', riddle, secondary: 'My letter counts are a placeholder.' }],
  ]);
  const audit = auditClues(fixtures, { PEAR: [riddle], BEAR: [riddle, 'placeholder'], BAD: ['riddle', 'clue'] });
  assert(audit.errors.some((item) => /expected exactly two clues/.test(item)));
  assert(audit.errors.some((item) => /contains|appears/.test(item)));
  assert(audit.errors.some((item) => /duplicates PEAR/i.test(item)));
  assert(audit.errors.some((item) => /no matching built-in/.test(item)));
  assert(audit.errors.some((item) => /placeholder/.test(item)));
  assert.deepEqual(audit.missingSecondary, ['Pear']);
});
