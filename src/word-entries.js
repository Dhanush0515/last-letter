import { DIFFICULTIES } from './words.js';
import { answerKey, formatWord } from './word-format.js';

export function containsAnswer(clue, answer) {
  const parts = formatWord(clue).toUpperCase().match(/[A-Z0-9]+/g) ?? [];
  const key = answerKey(answer);
  for (let start = 0; start < parts.length; start++) {
    let text = '';
    for (let end = start; end < parts.length && text.length < key.length; end++) {
      text += parts[end];
      if (text === key) return true;
    }
  }
  return false;
}

const safeText = (text) => typeof text === 'string' && !/[\p{C}<>]/u.test(text);

export function validateEntry(input, { requireRiddle = false, maxAnswerLength = 60, minLetters = 1, minKeyLength = 2 } = {}) {
  const source = typeof input === 'string' ? { answer: input } : input;
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('Enter an answer or entry object.');
  const raw = source.answer;
  const answer = typeof raw === 'string' && raw.length <= 90 ? formatWord(raw) : '';
  if (answer.length > maxAnswerLength || answerKey(answer).length < minKeyLength ||
      (answer.match(/[a-z]/gi)?.length ?? 0) < minLetters || !/^[a-z0-9 '",.!?&:;()\-]+$/i.test(answer)) {
    throw new Error(`Use letters and up to ${maxAnswerLength} characters for the answer.`);
  }

  if (requireRiddle && answer.split(' ').some((part) => part.length > 32)) {
    throw new Error('Player-selected answers allow up to 32 characters per word.');
  }
  const entry = { answer };
  for (const [field, label, limit] of [
    ['category', 'Category', 36], ['riddle', 'Starting riddle', 200], ['secondary', 'Extra clue', 180],
  ]) {
    const rawText = source[field];
    if (rawText === undefined || rawText === '') continue;
    if (!safeText(rawText) || rawText.trim().length > limit) throw new Error(`${label} must use plain text and at most ${limit} characters.`);
    const text = rawText.trim();
    if (!text) continue;
    if (!/\p{L}/u.test(text)) throw new Error(`${label} must contain letters.`);
    if (containsAnswer(text, answer)) throw new Error(`${label} contains the answer.`);
    entry[field] = text;
  }
  if (source.difficulty !== undefined && source.difficulty !== '') {
    if (!DIFFICULTIES.includes(source.difficulty)) throw new Error('Choose a difficulty: Easy, Medium, Hard or Nightmare.');
    entry.difficulty = source.difficulty;
  }
  if (requireRiddle && (!entry.category || !entry.riddle)) throw new Error('Enter a category and a starting riddle.');
  if (entry.secondary && entry.riddle && answerKey(entry.secondary) === answerKey(entry.riddle)) {
    throw new Error('The extra clue must differ from the starting riddle.');
  }
  return entry;
}
