import { canonicalAnswerKey } from './words.js';
import { wordAnswer } from './word-format.js';

export const WORD_HISTORY_KEY = 'last-letter-word-history';
const MAX_ANSWERS = 12_000;
const MAX_FILTERS = 64;

export function createWordHistory(saved) {
  const draws = Number.isSafeInteger(saved?.draws) && saved.draws >= 0 && saved.draws < Number.MAX_SAFE_INTEGER / 2
    ? saved.draws : 0;
  const validPair = (pair, validKey) => Array.isArray(pair) && typeof pair[0] === 'string' && validKey(pair[0]) &&
    Number.isSafeInteger(pair[1]) && pair[1] >= 0 && pair[1] <= draws;
  const answerId = (key) => /^[A-Z0-9]{2,90}$/.test(key);
  return {
    draws,
    last: typeof saved?.last === 'string' && answerId(saved.last) ? saved.last : null,
    answers: new Map((Array.isArray(saved?.answers) ? saved.answers.slice(-MAX_ANSWERS) : [])
      .filter((pair) => validPair(pair, answerId))),
    filters: new Map((Array.isArray(saved?.filters) ? saved.filters.slice(-MAX_FILTERS) : [])
      .filter((pair) => validPair(pair, (key) => key.length <= 12_000))),
  };
}

export function savedWordHistory(history) {
  return { draws: history.draws, last: history.last, answers: [...history.answers], filters: [...history.filters] };
}

export function drawWord(pool, history, filter, random = Math.random) {
  if (!pool.length) return undefined;
  const entries = [...new Map(pool.map((entry) => [canonicalAnswerKey(wordAnswer(entry)), entry]))];
  let cycleStart = history.filters.get(filter) ?? 0;
  let eligible = entries.filter(([key]) => (history.answers.get(key) ?? 0) <= cycleStart);
  if (!eligible.length) {
    cycleStart = history.draws;
    eligible = entries.length > 1 ? entries.filter(([key]) => key !== history.last) : entries;
  }
  const [key, entry] = eligible[Math.floor(random() * eligible.length)];
  history.answers.delete(key);
  history.answers.set(key, ++history.draws);
  if (history.answers.size > MAX_ANSWERS) history.answers.delete(history.answers.keys().next().value);
  history.filters.delete(filter);
  history.filters.set(filter, cycleStart);
  if (history.filters.size > MAX_FILTERS) history.filters.delete(history.filters.keys().next().value);
  history.last = key;
  return entry;
}
