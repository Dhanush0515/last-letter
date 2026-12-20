import { answerKey } from '../src/word-format.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRound } from '../src/round.js';
import { CANONICAL_ANSWERS, CATEGORIES, DIFFICULTIES, MIXED_CATEGORY, WORD_PACKS, pickWord } from '../src/words.js';

test('a letter reveals every occurrence; punctuation and spaces are visible initially', () => {
  const round = createRound({ answer: 'Bee-Bee 2!', lives: 6, seconds: 0 });
  assert.deepEqual(round.snapshot().tiles, [null, null, null, '-', null, null, null, ' ', '2', '!']);
  assert.equal(round.apply('letter', 'e'), 'correct');
  assert.equal(round.apply('letter', 'E'), 'repeat');
  assert.deepEqual(round.snapshot().tiles, [null, 'E', 'E', '-', null, 'E', 'E', ' ', '2', '!']);
  assert.equal(round.apply('letter', 'b'), 'correct');
  assert.equal(round.snapshot().outcome, 'won');
  assert.equal(round.snapshot().accuracy, 100);
});

test('unique misses cost one life and only accepted guesses count toward accuracy', () => {
  const round = createRound({ answer: 'Cote d’Ivoire', lives: 4, seconds: 0 });
  assert.equal(round.apply('word', 'Canada'), 'incorrect');
  assert.equal(round.apply('word', ' canada! '), 'repeat');
  assert.equal(round.apply('letter', 'Z'), 'incorrect');
  assert.equal(round.apply('letter', 'z'), 'repeat');
  assert.equal(round.apply('word', '?!'), 'invalid');
  assert.equal(round.snapshot().remainingLives, 2);
  assert.equal(round.apply('word', 'cote divoire'), 'correct');
  assert.equal(round.snapshot().accuracy, 33);
  assert.equal(round.snapshot().outcome, 'won');
});

test('a random hint costs one life, reveals every match and leaves accuracy alone', () => {
  const round = createRound({ answer: 'Poppy', lives: 4, seconds: 0 }, { random: () => 0.5 });
  assert.equal(round.apply('hint'), 'hint');
  assert.deepEqual(round.snapshot().tiles, [null, 'O', null, null, null]);
  assert.equal(round.snapshot().remainingLives, 3);
  assert.equal(round.snapshot().accuracy, null);
  assert.equal(round.apply('hint'), 'unavailable');
  assert.equal(round.apply('letter', 'o'), 'repeat');
});

test('hints cannot consume the last life and defeat reveals the answer', () => {
  const round = createRound({ answer: 'Apple', lives: 4, seconds: 0 });
  for (const letter of 'BCD') round.apply('letter', letter);
  assert.equal(round.snapshot().hintAvailable, false);
  assert.equal(round.apply('hint'), 'unavailable');
  assert.equal(round.snapshot().answer, null);
  round.apply('letter', 'F');
  assert.equal(round.snapshot().outcome, 'lost');
  assert.equal(round.snapshot().answer, 'Apple');
  assert.equal(round.snapshot().remainingLives, 0);
  assert.equal(round.apply('word', 'Apple'), 'ended');
});

test('guesses at or after the deadline lose and elapsed time stays fixed', () => {
  let time = 1000;
  const round = createRound({ answer: 'Apple', lives: 10, seconds: 30 }, { now: () => time });
  time = 30999;
  assert.equal(round.snapshot().secondsLeft, 1);
  time = 32000;
  assert.equal(round.apply('word', 'Apple'), 'ended');
  time = 90000;
  assert.equal(round.snapshot().outcome, 'timeout');
  assert.equal(round.snapshot().elapsed, 30);
  assert.equal(round.snapshot().secondsLeft, 0);
  assert.equal(round.snapshot().remainingLives, 10);
});

test('untimed rounds report elapsed time and freeze it when won', () => {
  let time = 0;
  const round = createRound({ answer: 'X', lives: 6, seconds: 0 }, { now: () => time });
  time = 1250;
  round.apply('letter', 'x');
  time = 1500;
  assert.equal(round.snapshot().elapsed, 1.25);
  assert.equal(round.snapshot().secondsLeft, null);
});

test('dictionary packs cover all difficulties and rotate unique answers', () => {
  assert.equal(CATEGORIES.length, 51);
  assert.equal(DIFFICULTIES.length, 4);
  const unique = new Set();
  for (const category of CATEGORIES) {
    for (const [index, difficulty] of DIFFICULTIES.entries()) {
      const pack = WORD_PACKS[category][index];
      if (category === 'Cricket' || category === 'IPL') assert.equal(pack.length, 12);
      else if (['Football', 'Automobiles & Motorsport', 'Computers & Programming'].includes(category)) assert(pack.length >= 8);
      else if (['Marvel & DC', 'Brands & Logos', 'Pokemon', 'Everyday Objects', 'Mythical Creatures',
        'Music & Artists', 'Professions', 'Countries & Capitals', 'Celebrities', 'Technology & Gadgets',
        'Gen Z Slang', 'Social Media', 'YouTubers & Streamers', 'Gaming Characters', 'Popular TV & Netflix Shows',
        'Gaming Slang', 'Superheroes & Villains', 'Indian Memes', 'Kannada Memes & Slang', 'Cricket Memes & Nicknames',
        'Indian Content Creators', 'Fast Food & Snacks', 'Things Everyone Knows', 'Emoji Phrases', 'Nostalgia & Childhood'].includes(category)) assert(pack.length >= 5);
      else assert(pack.length >= (['Indian Cinema', 'Kannada Cinema', 'Indian Cuisine', 'Indian Geography',
        'Indian History', 'Indian Culture & Festivals', 'Karnataka Special'].includes(category) ? 4 : 20), `${category} / ${difficulty}`);
      assert.equal(pickWord(category, difficulty, undefined, () => 0), pack[0]);
      assert.equal(pickWord(category, difficulty, pack[0], () => 0), pack[1]);
      if (category === MIXED_CATEGORY) continue;
      assert.equal(new Set(pack.map(answerKey)).size, pack.length);
      for (const word of pack) {
        assert(word.length <= 100 && /[A-Za-z]/.test(word));
        const key = answerKey(word);
        assert(CANONICAL_ANSWERS.get(key).categories.includes(category), word);
        if (CANONICAL_ANSWERS.get(key).category === category) {
          assert(!unique.has(key), word);
          unique.add(key);
        }
      }
    }
  }
  assert.equal(unique.size, 3006);
  assert.deepEqual(new Set(WORD_PACKS[MIXED_CATEGORY].flat().map(answerKey)), unique);
});

test('accented letters match physical keyboard input and full answers ignore normalized punctuation', () => {
  const round = createRound({ answer: 'Crème brûlée', lives: 6, seconds: 0 });
  assert.equal(round.apply('letter', 'e'), 'correct');
  assert.equal(round.snapshot().tiles.filter((letter) => letter === 'E').length, 4);
  assert.equal(round.apply('word', 'crème-brûlée'), 'correct');
});

test('a purchased clue costs one life and consumes the letter hint allowance', () => {
  const round = createRound({ answer: 'Apple', lives: 4, seconds: 0, secondary: 'Try the orchard.' });
  assert.equal(round.snapshot().secondary, null);
  assert.equal(round.apply('hint', 'clue'), 'extra-clue');
  assert.equal(round.snapshot().secondary, 'Try the orchard.');
  assert.equal(round.snapshot().remainingLives, 3);
  assert.equal(round.apply('hint', 'letter'), 'unavailable');
  assert.equal(round.snapshot().attempts, 0);
});

test('an unavailable clue preserves the letter hint, and neither hint can cost the final life', () => {
  const legacy = createRound({ answer: 'Apple', lives: 4, seconds: 0 });
  assert.equal(legacy.apply('hint', 'clue'), 'unavailable');
  assert.equal(legacy.apply('hint', 'letter'), 'hint');
  const round = createRound({ answer: 'Apple', lives: 4, seconds: 0, secondary: 'Try the orchard.' });
  for (const miss of 'BCD') round.apply('letter', miss);
  assert.equal(round.apply('hint', 'letter'), 'unavailable');
  assert.equal(round.apply('hint', 'clue'), 'unavailable');
  assert.equal(round.snapshot().remainingLives, 1);
});

test('precision marks exact positions while classic misses leave the board hidden', () => {
  for (const guessRule of ['classic', 'precision']) {
    const round = createRound({ answer: 'PHONE', lives: 4, seconds: 0, guessRule });
    const precision = guessRule === 'precision';
    assert.deepEqual(round.apply('word', 'PHOTO'), precision ? { feedback: 'incorrect', precisionCount: 3 } : 'incorrect');
    assert.deepEqual(round.snapshot().tiles, precision ? ['P', 'H', 'O', null, null] : Array(5).fill(null));
    assert.equal(round.snapshot().remainingLives, 3);
    assert.equal(round.snapshot().accuracy, 0);
    assert.equal(round.snapshot().outcome, 'playing');
  }
});

test('precision ignores unequal lengths and normalized repeats, and keeps letter and hint reveals available', () => {
  const round = createRound({ answer: 'Banana', lives: 6, seconds: 0, guessRule: 'precision' }, { random: () => 0 });
  assert.equal(round.apply('word', 'BANAN'), 'incorrect');
  assert.deepEqual(round.snapshot().tiles, Array(6).fill(null));
  assert.deepEqual(round.apply('word', 'BANNER'), { feedback: 'incorrect', precisionCount: 3 });
  assert.deepEqual(round.snapshot().tiles, ['B', 'A', 'N', null, null, null]);
  assert.deepEqual(round.snapshot().letters, {});
  assert.equal(round.apply('word', 'BÁN-NER!'), 'repeat');
  assert.equal(round.snapshot().remainingLives, 4);
  assert.equal(round.snapshot().hintAvailable, true);
  assert.equal(round.apply('letter', 'N'), 'correct');
  assert.deepEqual(round.snapshot().tiles, ['B', 'A', 'N', null, 'N', null]);
  assert.equal(round.apply('hint', 'letter'), 'hint');
  assert.deepEqual(round.snapshot().tiles, ['B', 'A', 'N', 'A', 'N', 'A']);
  assert.equal(round.snapshot().remainingLives, 3);
  assert.equal(round.snapshot().accuracy, 33);
  assert.equal(round.snapshot().outcome, 'won');
});

test('precision maps normalized guesses onto multi-word punctuation and accented answers', () => {
  const round = createRound({ answer: 'Café-au lait', lives: 4, seconds: 0, guessRule: 'precision' });
  assert.deepEqual(round.apply('word', 'CAFE AU LAIX'), { feedback: 'incorrect', precisionCount: 9 });
  assert.equal(round.snapshot().tiles.map((tile) => tile ?? '_').join(''), 'CAFE-AU LAI_');
  assert.deepEqual(round.snapshot().precisionPositions, [0, 1, 2, 3, 5, 6, 8, 9, 10]);
  assert.equal(round.apply('letter', 'T'), 'correct');
  assert.equal(round.snapshot().outcome, 'won');
});

test('precision checks completion after misses and an incorrect guess still loses on the last life', () => {
  const round = createRound({ answer: 'Portal 2', lives: 3, seconds: 0, guessRule: 'precision' });
  assert.deepEqual(round.apply('word', 'Portal 3'), { feedback: 'incorrect', precisionCount: 6 });
  assert.equal(round.snapshot().outcome, 'won');
  assert.equal(round.snapshot().accuracy, 0);
  const last = createRound({ answer: 'Portal 2', lives: 1, seconds: 0, guessRule: 'precision' });
  last.apply('word', 'Portal 3');
  assert.equal(last.snapshot().outcome, 'lost');
  assert.equal(last.snapshot().remainingLives, 0);
  assert.equal(last.apply('letter', 'P'), 'ended');
});

test('approved spelling aliases solve the canonical answer without changing displayed tiles', () => {
  const round = createRound({ answer: 'Mysuru Palace', aliases: ['Mysore Palace'], lives: 6, seconds: 30, guessRule: 'precision' });
  assert.equal(round.apply('word', 'mysore palace'), 'correct');
  assert.equal(round.snapshot().answer, 'Mysuru Palace');
  assert.equal(round.snapshot().tiles.join(''), 'MYSURU PALACE');
});
