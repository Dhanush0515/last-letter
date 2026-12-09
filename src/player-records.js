const KEY = 'last-letter-records';
const initial = () => ({ games: 0, wins: 0, losses: 0, bestScore: 0, fastest: null,
  attempts: 0, correct: 0, soloStreak: 0, bestSoloStreak: 0, unlocked: [], recent: [] });

export const ACHIEVEMENTS = [
  ['first-game', 'Insert Coin', 'Finish your first game.', (stats) => stats.games === 1],
  ['ten-games', 'Regular', 'Finish 10 games.', (stats) => stats.games >= 10],
  ['first-solo', 'One Player Start', 'Win a solo round.', (_stats, game) => game.mode === 'solo' && game.won],
  ['streak-three', 'Hat Trick', 'Win three solo rounds in a row.', (stats) => stats.soloStreak >= 3],
  ['streak-five', 'On a Roll', 'Win five solo rounds in a row.', (stats) => stats.soloStreak >= 5],
  ['perfect', 'Deadeye', 'Win a solo round with at least three guesses and perfect accuracy.', (_stats, game) =>
    game.mode === 'solo' && game.won && game.attempts >= 3 && game.correct === game.attempts],
  ['speed', 'Quick Draw', 'Solve an answer in 15 seconds or less.', (_stats, game) => game.fastest !== null && game.fastest <= 15],
  ['last-life', 'Last Life', 'Win a solo round with exactly one life left.', (_stats, game) =>
    game.mode === 'solo' && game.won && game.lives === 1],
  ['nightmare', 'Nightmare Breaker', 'Win a built-in solo round on Nightmare.', (_stats, game) =>
    game.mode === 'solo' && game.won && !game.custom && game.difficulty === 'Nightmare'],
  ['word-pack', 'Pack Ace', 'Win a solo round using a custom word pack.', (_stats, game) =>
    game.mode === 'solo' && game.won && game.custom],
  ['duel', 'Duel Champion', 'Win an online 1v1 match.', (_stats, game) => game.mode === 'duel' && game.won],
  ['independent', 'Parallel Play', 'Finish an Independent Race match.', (_stats, game) => game.mode === 'independent'],
  ['turn', 'Next Player', 'Finish a Turn-based match.', (_stats, game) => game.mode === 'turn'],
  ['shared', 'Board Runner', 'Finish a Shared-board Race match.', (_stats, game) => game.mode === 'shared'],
  ['six', 'Full House', 'Finish a six-player match.', (_stats, game) => game.players === 6],
];

export function records() {
  try { return { ...initial(), ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return initial(); }
}

export function addRecord(stats, game) {
  if (stats.recent.some(({ id }) => id === game.id)) return stats;
  const soloStreak = game.mode !== 'solo' ? stats.soloStreak : game.won ? stats.soloStreak + 1 : 0;
  const next = {
    ...stats, games: stats.games + 1, wins: stats.wins + Number(game.won), losses: stats.losses + Number(!game.won),
    bestScore: Math.max(stats.bestScore, game.score),
    fastest: game.fastest === null ? stats.fastest : Math.min(stats.fastest ?? Infinity, game.fastest),
    correct: stats.correct + game.correct, attempts: stats.attempts + game.attempts,
    soloStreak, bestSoloStreak: Math.max(stats.bestSoloStreak, soloStreak),
    recent: [game, ...stats.recent].slice(0, 20),
  };
  next.unlocked = [...new Set([...stats.unlocked, ...ACHIEVEMENTS.filter(([, , , check]) => check(next, game)).map(([id]) => id)])];
  return next;
}

export function record(game) {
  const current = records();
  const next = addRecord(current, { ...game, date: Date.now() });
  if (current !== next) {
    try { localStorage.setItem(KEY, JSON.stringify(next)); }
    catch { /* Play continues if browser storage is unavailable. */ }
  }
  return next.unlocked.length - current.unlocked.length;
}
