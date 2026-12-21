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
    <section><h2>Word library</h2><p>Explore 4,000 built-in answers across 50 themed categories, each with a starting riddle and an extra clue.</p></section>
    <section><h2>Guess the answer</h2><p>Type a letter or tap a key. Correct guesses reveal every occurrence. A wrong letter or full-word guess costs a life. Repeating a guess is free. If enabled, spend one life to reveal a letter or an available extra clue. You can pick only one, and need at least two lives.</p></section>
    <section><h2>Streak bonuses</h2><p>When enabled, newly revealed letters earn bonuses at three, five, and seven consecutive correct manual guesses. Each milestone pays once per round. Wrong accepted guesses break the streak. Hints and repeated guesses leave it alone.</p></section>
    <section><h2>Full-word guessing</h2><p>Classic is the default. Precision still charges one life for a wrong guess but reveals exact positions if the normalized answer and guess have the same length. Guess a letter normally to reveal all its copies. Position reveals give no points and leave your paid hint available.</p></section>
    <section><h2>Read the starting clue</h2><p>Each round starts with 5–10 seconds to read the category, riddle, or both. Guessing and the game timer start after the countdown. Revisit a riddle for free by hovering over the stars, tapping them, or activating them with the keyboard. An entry without a written riddle shows its category.</p></section>
    <section><h2>Solo</h2><p>Choose one or more categories and difficulties, then set lives and the timer. Use Mixed for all four difficulties and Exclude to remove specific categories. The count shows how many answers match. Solo remembers used answers across reloads. You can reset that history in Settings. Solve the answer before your lives or time run out.</p></section>
    <section><h2>Power-ups and Chaos</h2><p>The host can independently enable personal loadouts and match modifiers. Confirm your loadout when you ready up. Each power-up can be spent once in the match, with one activation per round. An active Chaos modifier is announced during reading. It uses no personal inventory.</p></section>
    <section><h2>Second Chance</h2><p>If the host enables it, losing your last life to a wrong guess can give you one final full-word attempt. You have up to eight seconds within the current round or turn deadline. Letter guesses, hints, and power-ups are unavailable during this attempt.</p></section>
    <section><h2>Online 1V1</h2><p>Start or join a two-player room. Race on separate boards with a computer word, or submit a secret word for each other.</p></section>
    <section><h2>Independent race</h2><p>Up to six players solve the same secret independently. Finishers rank ahead of other players; points and speed break round ties.</p></section>
    <section><h2>Turn-based</h2><p>Take turns on one shared board. Each correct new letter earns 100 points. A turn lasts 15 seconds; missing it costs one life. Players with no lives spectate.</p></section>
    <section><h2>Reactions and predictions</h2><p>Send a preset reaction or message in your room. If you already know the answer, wait until results. After elimination, pick a predicted winner when at least two competitors are still active. Predictions leave scores unchanged.</p></section>
    <section><h2>Shared-board race</h2><p>Everyone can guess at the same time. The first accepted reveal earns 100 points per new letter, and a full-word solve adds 300 points. Wrong guesses cost individual lives.</p></section>
  </div>`);
}

export function openPrivacy(context) {
  screen(context, 'PRIVACY', `<div class="guide">
    <section><h2>On this browser</h2><p>Your statistics, recent matches, achievements, personal word packs, Solo word history, guest profile, and settings are stored in this browser. Clear this site's data to remove them. Browser data and statistics do not sync across devices.</p></section>
    <section><h2>During online play</h2><p>The game server temporarily keeps room settings, guest names, match progress, room word history, and words submitted for play in memory. Other players see your guest profile and match results. Answers are revealed at the end of the round.</p></section>
    <section><h2>Invitations and reconnects</h2><p>Anyone with the room code can try to join its lobby. Your current tab temporarily stores a credential so you can reconnect within 90 seconds. Rooms expire after inactivity or when the server restarts.</p></section>
    <section><h2>Connection data</h2><p>The game temporarily uses network addresses to limit abuse. The host may also keep normal connection logs. Last Letter has no game accounts, advertising integrations, or built-in analytics.</p></section>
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
