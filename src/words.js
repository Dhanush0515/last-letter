import { megaFestNight } from './dictionary/mega-fest-night.js';
import { megaCityCulture } from './dictionary/mega-city-culture.js';
import { megaCreatorsScreen } from './dictionary/mega-creators-screen.js';
import { megaLocalPlayers } from './dictionary/mega-local-players.js';
import { megaEverydayScreen } from './dictionary/mega-everyday-screen.js';
import { megaCultureLanguage } from './dictionary/mega-culture-language.js';
import { megaFandomFamiliar } from './dictionary/mega-fandom-familiar.js';
import { megaRegionalSports } from './dictionary/mega-regional-sports.js';
import { megaPopCulture } from './dictionary/mega-pop-culture.js';
import { megaFamiliar } from './dictionary/mega-familiar.js';
import { finalRelease } from './dictionary/final-release.js';
import { arcadeRelease } from './dictionary/arcade-release.js';
import { internetRelease } from './dictionary/internet-release.js';
import { regionalRelease } from './dictionary/regional-release.js';
import { releaseVariety } from './dictionary/release-variety.js';
import { storyVariety } from './dictionary/story-variety.js';
import { familiarVariety } from './dictionary/familiar-variety.js';
import { creatorsVariety } from './dictionary/creators-variety.js';
import { popVariety } from './dictionary/pop-variety.js';
import { indiaVariety } from './dictionary/india-variety.js';
import { variety } from './dictionary/variety.js';
import { culture } from './dictionary/culture.js';
import { memes } from './dictionary/memes.js';
import { internet } from './dictionary/internet.js';
import { general } from './dictionary/general.js';
import { popular } from './dictionary/popular.js';
import { interests } from './dictionary/interests.js';
import { original } from './dictionary/original.js';
import { topics } from './dictionary/topics.js';
import { india } from './dictionary/india.js';
import { additionalMemberships, spellingAliases } from './dictionary/memberships.js';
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

for (const source of [cricket, india, interests, popular, general, internet, memes, culture, variety, indiaVariety, popVariety, creatorsVariety, familiarVariety, storyVariety, releaseVariety, regionalRelease, internetRelease, arcadeRelease, finalRelease, megaFamiliar, megaPopCulture, megaRegionalSports, megaFandomFamiliar, megaCultureLanguage, megaEverydayScreen, megaLocalPlayers, megaCreatorsScreen, megaCityCulture, megaFestNight]) {
  for (const [category, levels] of Object.entries(source)) {
    const pool = named[category] ??= DIFFICULTIES.map(() => []);
    for (const [index, level] of levels.entries()) {
      for (const answer of level.split('|')) {
        const word = formatWord(answer);
        const key = answerKey(word);
        if (seen.has(key)) throw new Error(`Duplicate dictionary answer: ${word}`);
        seen.add(key);
        pool[index].push(word);
      }
    }
  }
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

export const CANONICAL_ANSWERS = new Map();
for (const [category, levels] of Object.entries(named)) {
  for (const [level, words] of levels.entries()) {
    for (const answer of words) {
      const key = answerKey(answer);
      CANONICAL_ANSWERS.set(key, { answer, category, level, categories: [category], aliases: [] });
    }
  }
}

for (const [category, answers] of Object.entries(additionalMemberships)) {
  const levels = named[category] ??= DIFFICULTIES.map(() => []);
  for (const answer of answers) {
    const entry = CANONICAL_ANSWERS.get(answerKey(answer));
    if (!entry || entry.categories.includes(category)) throw new Error(`Invalid category membership: ${answer} / ${category}`);
    entry.categories.push(category);
    levels[entry.level].push(entry.answer);
  }
}

const aliasKeys = new Map();
for (const [canonical, aliases] of Object.entries(spellingAliases)) {
  const key = answerKey(canonical);
  const entry = CANONICAL_ANSWERS.get(key);
  if (!entry) throw new Error(`Unknown answer for spelling alias: ${canonical}`);
  for (const alias of aliases) {
    const aliasKey = answerKey(alias);
    if (aliasKey.length < 2 || alias.length > 60 || !/^[A-Za-z0-9 .,'!?&:;()\-]+$/.test(alias) ||
        CANONICAL_ANSWERS.has(aliasKey) || aliasKeys.has(aliasKey)) throw new Error(`Invalid or duplicate spelling alias: ${alias}`);
    aliasKeys.set(aliasKey, key);
    entry.aliases.push(alias);
  }
}

export function canonicalAnswerKey(answer) {
  const key = answerKey(answer);
  return aliasKeys.get(key) ?? key;
}

export const WORD_PACKS = {
  ...named,
  [MIXED_CATEGORY]: DIFFICULTIES.map((_, index) => [...new Set(Object.values(named).flatMap((levels) => levels[index]))]),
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
