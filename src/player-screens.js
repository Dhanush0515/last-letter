import { MODES } from './online-options.js';
import { ACHIEVEMENTS, records } from './player-records.js';

function screen({ app, show, menu }, title, markup) {
  show(`<section class="panel">
    <button class="text-button" data-player-back>← Main menu</button>
    <h1 class="screen-title" tabindex="-1">${title}</h1>${markup}
  </section>`);
  app.querySelector('[data-player-back]').addEventListener('click', menu);
}

export function openHelp(context) {
  screen(context, 'HOW TO PLAY', `<div class="guide">
    <section><h2>Guess the answer</h2><p>Type a letter or tap a key. Correct guesses reveal every occurrence. A wrong letter or full-word guess costs a life. Repeating a guess is free. If enabled, a hint reveals a letter for one life while you have two or more left.</p></section>
    <section><h2>Solo</h2><p>Choose your category, difficulty, lives, and timer. Try a built-in category or a personal word pack. Solve the answer before your lives or time run out.</p></section>
    <section><h2>Online 1V1</h2><p>Start or join a two-player room. Race on separate boards with a computer word, or submit a secret word for each other.</p></section>
    <section><h2>Independent race</h2><p>Up to six players solve the same secret independently. Finishers rank ahead of other players; points and speed break round ties.</p></section>
    <section><h2>Turn-based</h2><p>Take turns on one shared board. Each correct new letter earns 100 points. A turn lasts 15 seconds; missing it costs one life. Players with no lives spectate.</p></section>
    <section><h2>Shared-board race</h2><p>Everyone can guess at the same time. The first accepted reveal earns 100 points per new letter, and a full-word solve adds 300 points. Wrong guesses cost individual lives.</p></section>
  </div>`);
}

export function openRecords(context) {
  const stats = records();
  const values = [
    ['Games played', stats.games], ['Wins', stats.wins], ['Losses', stats.losses], ['Best score', stats.bestScore],
    ['Fastest solve', stats.fastest === null ? '—' : `${stats.fastest.toFixed(1)}s`],
    ['Guess accuracy', stats.attempts ? `${Math.round(100 * stats.correct / stats.attempts)}%` : '—'],
    ['Solo streak', stats.soloStreak], ['Best solo streak', stats.bestSoloStreak],
  ];
  screen(context, 'PLAYER RECORDS', `
    <dl class="stats record-grid">${values.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <h2>Achievements · ${stats.unlocked.length} / ${ACHIEVEMENTS.length}</h2>
    <ul class="achievement-list">${ACHIEVEMENTS.map(([id, name, description]) => `<li class="${stats.unlocked.includes(id) ? 'unlocked' : ''}">
      <strong>${name}</strong><small>${description}</small><span>${stats.unlocked.includes(id) ? 'Unlocked' : 'Locked'}</span>
    </li>`).join('')}</ul>
    <h2>Recent games</h2>
    ${stats.recent.length ? `<ol class="rank-list">${stats.recent.map((game) => `<li><span>${MODES[game.mode] ?? 'Solo'} · ${game.won ? 'Win' : 'Loss'}</span>
      <strong>${game.score} pts</strong><small>${new Date(game.date).toLocaleDateString()}</small></li>`).join('')}</ol>` : '<p>Your finished games will appear here.</p>'}
  `);
}
