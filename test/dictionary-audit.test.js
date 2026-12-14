import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cricket } from '../src/dictionary/cricket.js';
import { english } from '../src/dictionary/english.js';
import { original } from '../src/dictionary/original.js';
import { topics } from '../src/dictionary/topics.js';
import { ALPHABET, createRound } from '../src/round.js';
import { answerKey, formatWord } from '../src/word-format.js';
import { CATEGORIES, DIFFICULTIES, MIXED_CATEGORY, WORD_PACKS } from '../src/words.js';

test('every source answer is unique, ASCII-playable and solvable through letter guesses', () => {
  const marked = new Set();
  const sources = [original, topics, { 'General English': english }, cricket];
  for (const source of sources) {
    if (source === cricket) assert.equal(marked.size, 2102);
    for (const [category, levels] of Object.entries(source)) {
      assert(CATEGORIES.includes(category));
      assert.equal(levels.length, DIFFICULTIES.length);
      for (const level of levels) {
        for (const title of level.split('|')) {
          const word = formatWord(title);
          const key = answerKey(word);
          assert(!marked.has(key), `Duplicate answer: ${title}`);
          marked.add(key);
          assert.match(word, /^[A-Za-z0-9 .,'!?&:;()\-]+$/);
          assert(word.length <= 60);
          const answer = word.toUpperCase();
          const letters = new Set([...answer].filter((letter) => ALPHABET.includes(letter)));
          assert(letters.size >= 2, title);
          const round = createRound({ answer: title, lives: 4, seconds: 0 });
          const masked = [...answer].map((character) => letters.has(character) ? null : character);
          assert.deepEqual(round.snapshot().tiles, masked, title);
          for (const letter of letters) assert.equal(round.apply('letter', letter), 'correct', title);
          assert.equal(round.snapshot().tiles.join(''), answer, title);
          assert.equal(round.snapshot().outcome, 'won', title);
          const phraseRound = createRound({ answer: title, lives: 4, seconds: 0 });
          assert.equal(phraseRound.apply('word', key.toLowerCase()), 'correct', title);
        }
      }
    }
  }
  assert.equal(marked.size, 2198);
  assert.deepEqual(new Set(WORD_PACKS[MIXED_CATEGORY].flat().map(answerKey)), marked);
});
