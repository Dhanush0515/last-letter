import { clueView } from './clue-view.js';
import { writtenClues } from './dictionary/riddles.js';
import { answerKey } from './word-format.js';
import { CANONICAL_ANSWERS, DIFFICULTIES } from './words.js';

export const dictionaryEntries = new Map();
for (const [key, { answer, category, categories, level, aliases }] of CANONICAL_ANSWERS) {
  const [riddle, secondary] = Object.hasOwn(writtenClues, key) ? writtenClues[key] : [];
  dictionaryEntries.set(key, { answer, category, categories, difficulty: DIFFICULTIES[level], aliases, riddle, secondary });
}

export function builtInAliases(answer) {
  return dictionaryEntries.get(answerKey(answer))?.aliases ?? [];
}

export function secondaryClue(answer) {
  return dictionaryEntries.get(answerKey(answer))?.secondary ?? null;
}

export function clueFor(answer, category, mode, custom) {
  const entry = custom ?? dictionaryEntries.get(answerKey(answer));
  return clueView(entry, category, mode);
}
