import { packEntries } from './packs.js';
import { wordAnswer } from './word-format.js';
import { canonicalAnswerKey, DIFFICULTIES, WORD_PACKS } from './words.js';
import { normalizeWordFilters } from './word-filters.js';

export function buildWordPool(settings, pack) {
  const filters = normalizeWordFilters(settings);
  if (!filters) return { words: [], filter: '', customFallback: false };
  const { categories, excludedCategories, difficulties } = filters;
  const included = categories.filter((category) => !excludedCategories.includes(category));
  const levels = difficulties.map((difficulty) => DIFFICULTIES.indexOf(difficulty));
  const builtIn = [...new Map(included.flatMap((category) => levels
    .flatMap((level) => WORD_PACKS[category][level]))
    .map((answer) => [canonicalAnswerKey(answer), answer])).values()];
  // Preserve the history key from the single-category rotation checkpoint.
  const scope = included.length === 1 && difficulties.length === 1
    ? [included[0], difficulties[0]] : [included, difficulties];
  const custom = packEntries(pack, difficulties);
  if (!custom.length) {
    return { words: builtIn, filter: JSON.stringify(scope), customFallback: Boolean(pack) };
  }
  const customKeys = custom.map(({ answer }) => canonicalAnswerKey(answer)).sort();
  const words = pack.mix
    ? [...new Map([...builtIn, ...custom].map((entry) => [canonicalAnswerKey(wordAnswer(entry)), entry])).values()]
    : custom;
  return { words, filter: JSON.stringify([...scope, pack.mix === true, customKeys]), customFallback: false };
}

export function poolDescription(count, rounds = 1, customFallback = false) {
  if (!count) return 'Choose categories and difficulties with eligible answers.';
  const size = count === 1 ? '1 eligible answer.' : `${count} eligible answers.`;
  const warning = count < rounds ? ' This pool is smaller than the match. Some answers will repeat.' : '';
  const fallback = customFallback ? ' The pack has no entries for the selected difficulties. Using the built-in category.' : '';
  return size + warning + fallback;
}
