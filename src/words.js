import { original } from './dictionary/original.js';
import { topics } from './dictionary/topics.js';
import { cricket } from './dictionary/cricket.js';
import { difficultyAdjustments } from './dictionary/difficulty-adjustments.js';
import { english } from './dictionary/english.js';
import { answerKey, formatWord, wordAnswer } from './word-format.js';

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Nightmare'];
export const MIXED_CATEGORY = 'Mixed Categories';
const seen = new Set();
const named = Object.fromEntries(Object.keys(topics).map((category) => [
  category, DIFFICULTIES.map((_, index) => [original[category]?.[index], topics[category][index]]
    .filter(Boolean).join('|').split('|').map(formatWord).filter((word) => {
      const key = answerKey(word);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })),
]));

for (const [index, level] of english.entries()) {
  for (const word of level.split('|')) {
    const key = answerKey(word);
    if (seen.has(key)) continue;
    seen.add(key);
    named['General English'][index].push(word);
  }
}

for (const [category, levels] of Object.entries(cricket)) {
  named[category] = levels.map((level) => level.split('|').map((answer) => {
    const word = formatWord(answer);
    const key = answerKey(word);
    if (seen.has(key)) throw new Error(`Duplicate dictionary answer: ${word}`);
    seen.add(key);
    return word;
  }));
}

for (const [category, levels] of Object.entries(difficultyAdjustments)) {
  const targets = new Map();
  for (const [difficulty, answers] of Object.entries(levels)) {
    const index = DIFFICULTIES.indexOf(difficulty);
    for (const answer of answers.split('|')) {
      const key = answerKey(answer);
      if (index === -1 || targets.has(key)) throw new Error(`Invalid difficulty adjustment: ${answer}`);
      targets.set(key, index);
    }
  }
  const adjusted = DIFFICULTIES.map(() => []);
  for (const [index, words] of named[category].entries()) {
    for (const word of words) {
      const key = answerKey(word);
      adjusted[targets.get(key) ?? index].push(word);
      targets.delete(key);
    }
  }
  if (targets.size) throw new Error(`Missing answers for difficulty adjustment in ${category}`);
  named[category] = adjusted;
}

export const WORD_PACKS = {
  ...named,
  [MIXED_CATEGORY]: DIFFICULTIES.map((_, index) => Object.values(named).flatMap((levels) => levels[index])),
};
export const CATEGORIES = Object.keys(WORD_PACKS);

export function pickFrom(pool, previous, random = Math.random) {
  const key = previous && answerKey(previous);
  const alternatives = pool.filter((word) => answerKey(wordAnswer(word)) !== key);
  const available = alternatives.length ? alternatives : pool;
  return available[Math.floor(random() * available.length)];
}

export function pickWord(category, difficulty, previous, random = Math.random) {
  return pickFrom(WORD_PACKS[category][DIFFICULTIES.indexOf(difficulty)], previous, random);
}
