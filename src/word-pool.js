import { packEntries } from './packs.js';
import { answerKey, wordAnswer } from './word-format.js';
import { DIFFICULTIES, WORD_PACKS } from './words.js';

export function buildWordPool({ category, difficulty }, pack) {
  const builtIn = WORD_PACKS[category][DIFFICULTIES.indexOf(difficulty)];
  const custom = packEntries(pack, difficulty);
  if (!custom.length) {
    return { words: builtIn, filter: JSON.stringify([category, difficulty]), customFallback: Boolean(pack) };
  }
  const customKeys = custom.map(({ answer }) => answerKey(answer)).sort();
  const words = pack.mix
    ? [...new Map([...builtIn, ...custom].map((entry) => [answerKey(wordAnswer(entry)), entry])).values()]
    : custom;
  return { words, filter: JSON.stringify([category, difficulty, pack.mix === true, customKeys]), customFallback: false };
}

export function poolDescription(count, rounds = 1, customFallback = false) {
  const size = count === 1 ? '1 eligible answer.' : `${count} eligible answers.`;
  const warning = count < rounds ? ' This pool is smaller than the match. Some answers will repeat.' : '';
  const fallback = customFallback ? ' The pack has no entries for this difficulty. Using the built-in category.' : '';
  return size + warning + fallback;
}
