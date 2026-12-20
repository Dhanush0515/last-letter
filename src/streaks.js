const bonuses = new Map([[3, 50], [5, 100], [7, 150]]);

export function createStreak() {
  return { length: 0, awarded: new Set(), points: 0 };
}

export function updateStreak(streak, feedback, revealedManualLetter) {
  if (!streak) return 0;
  if (feedback === 'incorrect') {
    streak.length = 0;
    return 0;
  }
  if (feedback !== 'correct' || !revealedManualLetter) return 0;
  const length = ++streak.length;
  const bonus = bonuses.get(length) ?? 0;
  if (!bonus || streak.awarded.has(length)) return 0;
  streak.awarded.add(length);
  streak.points += bonus;
  return bonus;
}
