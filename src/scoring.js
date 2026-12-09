export function independentScore({ outcome, remainingLives, accuracy, elapsed }, { lives, seconds }) {
  const won = outcome === 'won';
  return Math.round((won ? 400 + 150 * Math.max(0, 1 - elapsed / (seconds || 90)) : 0)
    + 250 * remainingLives / lives + 2 * (accuracy ?? 0));
}
