import { writtenClues } from './dictionary/riddles.js';
import { answerKey } from './word-format.js';
import { DIFFICULTIES, MIXED_CATEGORY, WORD_PACKS } from './words.js';

export const dictionaryEntries = new Map();
for (const [category, levels] of Object.entries(WORD_PACKS)) {
  if (category === MIXED_CATEGORY) continue;
  for (const [index, words] of levels.entries()) {
    for (const answer of words) {
      const key = answerKey(answer);
      const [riddle, secondary] = Object.hasOwn(writtenClues, key) ? writtenClues[key] : [];
      dictionaryEntries.set(key, { answer, category, difficulty: DIFFICULTIES[index], riddle, secondary });
    }
  }
}

export function secondaryClue(answer) {
  return dictionaryEntries.get(answerKey(answer))?.secondary ?? null;
}

export function clueFor(answer, category, mode, custom) {
  const entry = custom ?? dictionaryEntries.get(answerKey(answer));
  const riddle = entry?.riddle ?? null;
  return {
    category: mode === 'riddle' && riddle ? null : entry?.category ?? category,
    riddle: mode === 'category' ? null : riddle,
    ...(mode !== 'category' && !riddle ? { missingRiddle: true } : {}),
  };
}
