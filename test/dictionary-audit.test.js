import { megaFestNight } from '../src/dictionary/mega-fest-night.js';
import { megaCityCulture } from '../src/dictionary/mega-city-culture.js';
import { megaCreatorsScreen } from '../src/dictionary/mega-creators-screen.js';
import { megaLocalPlayers } from '../src/dictionary/mega-local-players.js';
import { megaEverydayScreen } from '../src/dictionary/mega-everyday-screen.js';
import { megaCultureLanguage } from '../src/dictionary/mega-culture-language.js';
import { megaFandomFamiliar } from '../src/dictionary/mega-fandom-familiar.js';
import { megaRegionalSports } from '../src/dictionary/mega-regional-sports.js';
import { megaPopCulture } from '../src/dictionary/mega-pop-culture.js';
import { megaFamiliar } from '../src/dictionary/mega-familiar.js';
import { finalRelease } from '../src/dictionary/final-release.js';
import { arcadeRelease } from '../src/dictionary/arcade-release.js';
import { internetRelease } from '../src/dictionary/internet-release.js';
import { regionalRelease } from '../src/dictionary/regional-release.js';
import { releaseVariety } from '../src/dictionary/release-variety.js';
import { storyVariety } from '../src/dictionary/story-variety.js';
import { familiarVariety } from '../src/dictionary/familiar-variety.js';
import { creatorsVariety } from '../src/dictionary/creators-variety.js';
import { popVariety } from '../src/dictionary/pop-variety.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indiaVariety } from '../src/dictionary/india-variety.js';
import { variety } from '../src/dictionary/variety.js';
import { cricket } from '../src/dictionary/cricket.js';
import { culture } from '../src/dictionary/culture.js';
import { memes } from '../src/dictionary/memes.js';
import { internet } from '../src/dictionary/internet.js';
import { general } from '../src/dictionary/general.js';
import { popular } from '../src/dictionary/popular.js';
import { interests } from '../src/dictionary/interests.js';
import { india } from '../src/dictionary/india.js';
import { english } from '../src/dictionary/english.js';
import { original } from '../src/dictionary/original.js';
import { topics } from '../src/dictionary/topics.js';
import { ALPHABET, createRound } from '../src/round.js';
import { answerKey, formatWord } from '../src/word-format.js';
import { CATEGORIES, DIFFICULTIES, MIXED_CATEGORY, WORD_PACKS } from '../src/words.js';

test('every source answer is unique, ASCII-playable and solvable through letter guesses', () => {
  const marked = new Set();
  const sources = [original, topics, { 'General English': english }, cricket, india, interests, popular, general, internet, memes, culture, variety, indiaVariety, popVariety, creatorsVariety, familiarVariety, storyVariety, releaseVariety, regionalRelease, internetRelease, arcadeRelease, finalRelease, megaFamiliar, megaPopCulture, megaRegionalSports, megaFandomFamiliar, megaCultureLanguage, megaEverydayScreen, megaLocalPlayers, megaCreatorsScreen, megaCityCulture, megaFestNight];
  for (const source of sources) {
    if (source === cricket) assert.equal(marked.size, 2102);
    if (source === india) assert.equal(marked.size, 2198);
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
  assert.equal(marked.size, 5600);
  assert.deepEqual(new Set(WORD_PACKS[MIXED_CATEGORY].flat().map(answerKey)), marked);
});

test('difficulty adjustments keep familiar clues accessible and specialized entries challenging', () => {
  const tiers = (category, key) => WORD_PACKS[category].findIndex((words) => words.includes(key));
  assert.equal(tiers('General English', 'Toothbrush'), 0);
  assert.equal(tiers('General English', 'Wallet'), 0);
  assert.equal(tiers('General English', 'Antigen'), 2);
  assert.equal(tiers('General English', 'Polybutene'), 3);
  assert.equal(tiers('Gaming', 'Shovel Knight'), 1);
  assert.equal(tiers('Movies', 'Jurassic Park'), 0);
  assert.deepEqual(WORD_PACKS[MIXED_CATEGORY].map((words) => words.length), [2178, 1790, 948, 684]);
});
