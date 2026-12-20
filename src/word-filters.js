import { CATEGORIES, DIFFICULTIES, MIXED_CATEGORY } from './words.js';

export const NAMED_CATEGORIES = CATEGORIES.filter((name) => name !== MIXED_CATEGORY);

export function normalizeWordFilters(current, change = {}) {
  const categories = Object.hasOwn(change, 'categories') ? change.categories
    : Object.hasOwn(change, 'category') ? [change.category] : current.categories ?? [current.category];
  const excludedCategories = Object.hasOwn(change, 'excludedCategories') ? change.excludedCategories
    : Object.hasOwn(change, 'category') ? [] : current.excludedCategories ?? [];
  const difficulties = Object.hasOwn(change, 'difficulties') ? change.difficulties
    : Object.hasOwn(change, 'difficulty') ? [change.difficulty] : current.difficulties ?? [current.difficulty];
  const valid = (values, allowed) => Array.isArray(values) && values.length <= allowed.length &&
    new Set(values).size === values.length && values.every((value) => allowed.includes(value));
  if (!valid(categories, CATEGORIES) || !valid(excludedCategories, NAMED_CATEGORIES) || !valid(difficulties, DIFFICULTIES)) return null;
  if (Object.hasOwn(change, 'category') && !CATEGORIES.includes(change.category)) return null;
  if (Object.hasOwn(change, 'difficulty') && !DIFFICULTIES.includes(change.difficulty)) return null;

  const included = NAMED_CATEGORIES.filter((name) => categories.includes(MIXED_CATEGORY) || categories.includes(name));
  const eligibleCategories = included.filter((name) => !excludedCategories.includes(name));
  const selectedDifficulties = DIFFICULTIES.filter((name) => difficulties.includes(name));
  if (!eligibleCategories.length || !selectedDifficulties.length) return null;
  return {
    category: eligibleCategories.length === 1 ? eligibleCategories[0] : MIXED_CATEGORY,
    difficulty: selectedDifficulties[0],
    categories: included,
    excludedCategories: NAMED_CATEGORIES.filter((name) => excludedCategories.includes(name)),
    difficulties: selectedDifficulties,
  };
}
