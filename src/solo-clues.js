import { clueLoaders } from 'virtual:last-letter-solo-clue-index';
import { clueView } from './clue-view.js';
import { answerKey } from './word-format.js';
import { CANONICAL_ANSWERS, DIFFICULTIES } from './words.js';

export async function soloClues(word, settings, mode) {
  if (typeof word !== 'string') {
    return {
      clue: clueView(word, word.category ?? settings, mode),
      secondary: word.secondary,
      aliases: [],
      difficulty: word.difficulty,
    };
  }
  const key = answerKey(word);
  const entry = CANONICAL_ANSWERS.get(key);
  const load = clueLoaders.get(key);
  const batch = load && Object.values(await load())[0];
  const [riddle, secondary] = batch?.[key] ?? [];
  return {
    clue: clueView({ ...entry, riddle }, settings, mode),
    secondary,
    aliases: entry?.aliases ?? [],
    difficulty: DIFFICULTIES[entry?.level],
  };
}
