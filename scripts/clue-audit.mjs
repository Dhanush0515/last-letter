import { pathToFileURL } from 'node:url';
import { dictionaryEntries } from '../src/clues.js';
import { writtenClues } from '../src/dictionary/riddles.js';
import { containsAnswer } from '../src/word-entries.js';
import { answerKey } from '../src/word-format.js';
import { CATEGORIES, DIFFICULTIES, MIXED_CATEGORY, WORD_PACKS } from '../src/words.js';

export function auditClues(entries, authored) {
  const errors = [];
  const seenRiddles = new Map();
  const seenExtra = new Map();
  const missingPrimary = [];
  const missingSecondary = [];
  const answers = new Set();
  for (const [key, pair] of Object.entries(authored)) {
    if (!entries.has(key)) errors.push(`${key}: no matching built-in answer`);
    if (!Array.isArray(pair) || pair.length !== 2) errors.push(`${key}: expected exactly two clues`);
  }
  for (const [key, entry] of entries) {
    const { answer, category, difficulty, riddle, secondary, aliases = [] } = entry;
    const normalized = answerKey(answer);
    if (key !== normalized || answers.has(normalized)) errors.push(`${answer}: invalid or duplicate normalized answer`);
    answers.add(normalized);
    if (category === MIXED_CATEGORY || !CATEGORIES.includes(category)) errors.push(`${answer}: invalid category`);
    if (!DIFFICULTIES.includes(difficulty)) errors.push(`${answer}: invalid difficulty`);
    if (!/^[A-Za-z0-9 .,'!?&:;()\-]+$/.test(answer)) errors.push(`${answer}: invalid answer characters`);
    if (!riddle) missingPrimary.push(answer);
    if (!secondary) missingSecondary.push(answer);
    if (Object.hasOwn(authored, key) && (!riddle || !secondary)) errors.push(`${answer}: incomplete authored pair`);
    if (riddle && secondary && answerKey(riddle) === answerKey(secondary)) errors.push(`${answer}: extra clue duplicates the riddle`);
    for (const [text, seen, label] of [[riddle, seenRiddles, 'riddle'], [secondary, seenExtra, 'extra clue']]) {
      if (!text) continue;
      if (typeof text !== 'string' || text.length < 18 || text.length > 240 ||
          /[\p{C}<>]/u.test(text) || !/\p{L}/u.test(text)) {
        errors.push(`${answer}: malformed ${label}`);
        continue;
      }
      if (containsAnswer(text, answer) || aliases.some((alias) => containsAnswer(text, alias))) errors.push(`${answer}: answer appears in ${label}`);
      if (/\b(?:todo|placeholder|coming soon|letter counts?|begins with the letter|ends with the letter|spelling pattern|fill this in)\b/i.test(text)) {
        errors.push(`${answer}: placeholder or spelling-based ${label}`);
      }
      const normalized = answerKey(text);
      if (seen.has(normalized)) errors.push(`${answer}: ${label} duplicates ${seen.get(normalized)}`);
      seen.set(normalized, answer);
    }
  }
  return { errors, missingPrimary, missingSecondary, primary: entries.size - missingPrimary.length,
    secondary: entries.size - missingSecondary.length, total: entries.size };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const result = auditClues(dictionaryEntries, writtenClues);
  console.log(`${result.total} answers; ${result.primary} primary riddles; ${result.secondary} extra clues.`);
  console.log(`Missing: ${result.missingPrimary.length} primary; ${result.missingSecondary.length} extra.`);
  if (process.argv.includes('--categories')) {
    console.table(CATEGORIES.map((category) => ({
      category,
      ...Object.fromEntries(DIFFICULTIES.map((difficulty, index) => [difficulty, WORD_PACKS[category][index].length])),
      total: WORD_PACKS[category].flat().length,
    })));
  }
  if (process.argv.includes('--list-missing')) console.log(result.missingPrimary.join('\n'));
  for (const error of result.errors) console.error(error);
  const strict = process.argv.includes('--strict') || process.argv.includes('--require-complete');
  if (result.errors.length || (strict && (result.missingPrimary.length || result.missingSecondary.length))) {
    process.exitCode = 1;
  }
}
