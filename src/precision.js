import { answerKey } from './word-format.js';

export const GUESS_RULES = { classic: 'Classic', precision: 'Precision' };

export function revealPositionMatches(solution, guess, letters, positions) {
  if (guess.length !== answerKey(solution).length) return 0;
  let offset = 0;
  let count = 0;
  for (let index = 0; index < solution.length; index++) {
    const tile = solution[index];
    if (!/[A-Z0-9]/.test(tile)) continue;
    const match = guess[offset++] === tile;
    if (match && /[A-Z]/.test(tile) && !letters.has(tile) && !positions.has(index)) {
      positions.add(index);
      count++;
    }
  }
  return count;
}

export function precisionFeedback(count) {
  return `Incorrect guess! ${count} ${count === 1 ? 'position' : 'positions'} revealed. −1 life.`;
}
