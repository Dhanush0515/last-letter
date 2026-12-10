import { writtenClues } from './dictionary/riddles.js';
import { answerKey, formatWord } from './word-format.js';

export const READING_SECONDS = [5, 6, 7, 8, 9, 10];
export const DEFAULT_CLUE_SETTINGS = { readingSeconds: 8, clueMode: 'both' };
export const CLUE_MODES = {
  both: 'Category + Riddle',
  category: 'Category Only',
  riddle: 'Riddle Only',
};

const riddles = new Map(Object.entries({
  APPLE: 'I wear a thin jacket and hide a tiny star at my center. What am I?',
  BEACH: 'The sea erases my footprints, but I never take a step. What am I?',
  CLOCK: 'My hands are always busy, but I never pick anything up. What am I?',
  ANCHOR: 'Drop me when you want to stay, and lift me when you want to go. What am I?',
  COMPASS: 'I can point the way without taking a single step. What am I?',
  LANTERN: 'Carry me through the dark and I make a little island of light. What am I?',
  ORCHARD: 'My rows wear blossoms in spring and carry a harvest in fall. What am I?',
  UMBRELLA: 'I bloom over your head when clouds spill their drink. What am I?',
  PENGUIN: 'I wear a tuxedo, trade flying for swimming, and waddle ashore. What am I?',
  TETRIS: 'Make a whole row and I make it disappear. Run out of room and I win. What am I?',
  PACMAN: 'I eat my way through a maze and turn the tables on ghosts. Who am I?',
  MINECRAFT: 'My worlds are made of blocks, and a night outside can make you wish you had built a door. What am I?',
  ONEPIECE: 'A pirate crew chases a legendary treasure across seas full of strange powers. What story is this?',
  JAWS: 'Summer beachgoers discover the danger beneath a lone fin. What film am I?',
  JAPAN: 'I am an island nation where cherry blossoms draw crowds and bullet trains cross the country. What am I?',
  GRAVITY: 'I keep your feet on the ground and the Moon on its path. What am I?',
  PINOCCHIO: 'I came from a workshop, and every lie made part of me grow. Who am I?',
  MEDUSA: 'A hero used a reflection because looking straight at me was perilous. Who am I?',
}));

function spellingRiddle(answer) {
  const words = formatWord(answer).match(/[a-z0-9]+/gi) ?? [];
  const letters = answerKey(answer).replace(/[0-9]/g, '');
  const vowels = [...letters].filter((letter) => 'AEIOU'.includes(letter)).length;
  const shape = words.map((word) => word.replace(/[^a-z]/gi, '').length).join('–');
  const extras = letters.length - new Set(letters).size;
  return `My letter counts read ${shape}. I contain ${vowels} vowel${vowels === 1 ? '' : 's'} (A, E, I, O or U), and ${extras} of my letters repeat an earlier one. What am I?`;
}

export function secondaryClue(answer) {
  return Object.hasOwn(writtenClues, answerKey(answer)) ? writtenClues[answerKey(answer)][1] : null;
}

export function clueFor(answer, category, mode, custom) {
  const riddle = custom?.riddle ?? (Object.hasOwn(writtenClues, answerKey(answer)) ? writtenClues[answerKey(answer)][0] : riddles.get(answerKey(answer))) ?? spellingRiddle(answer);
  return {
    category: mode === 'riddle' && !(custom && !custom.riddle) ? null : category,
    riddle: mode === 'category' ? null : custom ? custom.riddle ?? null : riddle,
  };
}
