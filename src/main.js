import { GUESS_RULES, precisionFeedback } from './precision.js';
import { bindRiddle, clueDisplay, clueSettings, readingDisplay, updateReadingClock } from './clue-display.js';
import { gameLetter } from './keyboard-input.js';
import { DEFAULT_CLUE_SETTINGS } from './clue-options.js';
import { localId, readJSON, readStored, writeStored, SESSION_KEY } from './browser-storage.js';
import { openHelp, openPrivacy, openRecords } from './player-screens.js';
import { record } from './player-records.js';
import { independentScore } from './scoring.js';
import { playSound, unlockAudio } from './audio.js';
import { version } from '../package.json';
import { applyDisplay, preferences, updatePreferences } from './preferences.js';
import { openSettings } from './settings-screen.js';
import { getCharacter } from './characters.js';
import { openCharacters } from './character-screen.js';
import { wordAnswer } from './word-format.js';
import { openPacks } from './pack-screen.js';
import { escapeHtml, getPacks, packOptions } from './packs.js';
import './style.css';
import { createRound } from './round.js';
import { CATEGORIES } from './words.js';
import { buildWordPool, poolDescription } from './word-pool.js';
import { bindFilterControls, selectedWordFilters, wordFilterControls } from './word-filter-controls.js';
import { normalizeWordFilters } from './word-filters.js';
import { createWordHistory, drawWord, savedWordHistory, WORD_HISTORY_KEY } from './word-history.js';
import { createStreak, updateStreak } from './streaks.js';
import { drawArcade, react } from './art.js';

const app = document.querySelector('#app');
document.querySelector('.version').textContent = `V${version}`;
applyDisplay();
const settings = { category: CATEGORIES[0], difficulty: 'Medium', lives: 6, seconds: 0, streaks: false, ...DEFAULT_CLUE_SETTINGS, guessRule: preferences().guessRule };
const timers = [0, 30, 60, 90, 120];
const keyboard = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
let round;
let soloId;
let soloCustom;
let clock;
let soloAnswer;
let soloDifficulty;
let soloStreak;
let soloStartRequest;
let board;
let reading = false;
const now = () => performance.now();
document.addEventListener('pointerdown', unlockAudio);
document.addEventListener('keydown', unlockAudio);
document.addEventListener('click', (event) => {
  const button = event.target.closest('button:not(:disabled)');
  if (button && !button.matches('.key, [data-action="hint"], [data-online="hint"]')) {
    playSound(button.matches('.text-button, .mode') ? 'navigation' : 'select');
  }
}, { capture: true });

function show(markup, title) {
  clearInterval(clock);
  board = null;
  reading = false;
  const moveFocus = app.hasChildNodes();
  app.innerHTML = markup;
  const heading = app.querySelector('h1');
  document.title = title ?? `${heading?.textContent ?? 'Hangman Arcade'} — Last Letter`;
  if (moveFocus) heading?.focus();
}

async function onlineRoute(mode, invite = '') {
  show(`<section class="panel">
    <button class="text-button" data-action="menu">← Main menu</button>
    <h1 class="screen-title" tabindex="-1">ONLINE ARCADE</h1>
    <p role="status">Connecting to the arcade…</p>
  </section>`);
  const screen = app.firstElementChild;
  try {
    const { openOnline } = await import('./online.js');
    if (screen.isConnected) openOnline({ app, show, menu, mode, invite });
  } catch {
    if (screen.isConnected) screen.querySelector('[role="status"]').textContent = 'Online play could not load. Reload and try again.';
  }
}

function menu() {
  show(`
    <section class="hero" aria-labelledby="title">
      <div class="hero-copy">
        <div class="eyebrow"><span class="led"></span> HANGMAN ARCADE</div>
        <h1 id="title" tabindex="-1">LAST <span>LETTER</span></h1>
        <p>Guess the word before<br>you run out of lives.</p>
      </div>
      <div class="arcade-art"><canvas width="92" height="74" aria-hidden="true"></canvas></div>
    </section>
    <section class="modes" aria-labelledby="mode-title">
      <h2 class="section-title" id="mode-title">SELECT MODE</h2>
      <button class="mode solo" data-action="configure">
        <span class="mode-icon" aria-hidden="true">▶</span>
        <span class="mode-copy"><strong>SOLO</strong><small>Pick a category and play</small></span>
        <span class="mode-arrow" aria-hidden="true">→</span>
      </button>
      <div class="locked-modes">
        <button class="mode online-mode" data-action="duel"><span class="mode-icon" aria-hidden="true">×</span><strong>1V1</strong><small>ONLINE</small></button>
        <button class="mode online-mode" data-action="party"><span class="mode-icon" aria-hidden="true">✦</span><strong>PARTY</strong><small>2–6 PLAYERS</small></button>
      </div>
      <nav class="arcade-links" aria-label="Arcade options">
        <button class="text-button" data-action="packs">Word packs</button>
        <button class="text-button" data-action="characters">Characters</button>
        <button class="text-button" data-action="settings">Settings</button>
        <button class="text-button" data-action="help">How to play</button>
        <button class="text-button" data-action="records">Player records</button>
        <button class="text-button" data-action="privacy">Privacy</button>
      </nav>
    </section>`, 'Last Letter — Hangman Arcade');
  drawArcade(app.querySelector('canvas'), 6, 6, getCharacter());
}

function options(values, selected, label = (value) => value) {
  return values.map((value) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${label(value)}</option>`).join('');
}

function configure() {
  show(`
    <section class="panel">
      <button class="text-button" data-action="menu">← Main menu</button>
      <h1 class="screen-title" tabindex="-1">SOLO SETUP</h1>
      <form id="setup">
        <div class="settings">
          ${wordFilterControls(settings)}
          <label>Lives<select name="lives">${options([4, 5, 6, 7, 8, 9, 10], settings.lives)}</select></label>
          <label>Timer<select name="seconds">${options(timers, settings.seconds, (seconds) => seconds ? `${seconds} seconds` : 'Off')}</select></label>
          <details class="word-filter-panel setup-advanced">
            <summary>Round and word pack options</summary>
            <div class="setup-fields">
              <label>Full-word Guessing<select name="guessRule">${options(Object.keys(GUESS_RULES), settings.guessRule, (value) => GUESS_RULES[value])}</select></label>
              <label>Streak scoring<select name="streaks">${options([false, true], settings.streaks, (enabled) => enabled ? 'On' : 'Off')}</select></label>
              ${clueSettings(settings)}
              <label>Custom word pack<select name="pack"><option value="">Built-in only</option>${packOptions(settings.pack)}</select></label>
              <label class="setup-toggle"><input type="checkbox" name="mix" ${settings.mix ? 'checked' : ''}><span>Mix with built-in category</span></label>
            </div>
          </details>
        </div>
        <p id="solo-pool-count" role="status"></p>
        <button class="primary" type="submit">START ROUND <span aria-hidden="true">▶</span></button>
      </form>
    </section>`);
  const form = app.querySelector('#setup');
  bindFilterControls(form);
  const updatePoolCount = () => {
    const choices = new FormData(form);
    const pack = getPacks().find(({ id }) => id === choices.get('pack'));
    const pool = buildWordPool(selectedWordFilters(form),
      pack && { ...pack, mix: choices.has('mix') });
    const count = form.querySelector('#solo-pool-count');
    count.textContent = poolDescription(pool.words.length, 1, pool.customFallback);
    count.classList.toggle('pool-warning', !pool.words.length || pool.customFallback);
    form.querySelector('[type=submit]').disabled = !pool.words.length;
  };
  form.addEventListener('change', updatePoolCount);
  updatePoolCount();
}

async function start() {
  const screen = app.firstElementChild;
  const pack = getPacks().find(({ id }) => id === settings.pack);
  const pool = buildWordPool(settings, pack && { ...pack, mix: settings.mix });
  const history = createWordHistory(readJSON(WORD_HISTORY_KEY));
  const entry = drawWord(pool.words, history, pool.filter);
  if (!entry) return;
  const request = soloStartRequest = {};
  const submittedSettings = { ...settings };
  let clues;
  try {
    const { soloClues } = await import('./solo-clues.js');
    clues = await soloClues(entry, submittedSettings, submittedSettings.clueMode);
  } catch {
    if (screen?.isConnected && request === soloStartRequest) {
      const error = screen.querySelector('[data-clue-load-error]') ?? document.createElement('p');
      error.dataset.clueLoadError = '';
      error.setAttribute('role', 'alert');
      error.textContent = 'This round could not load. Try starting again.';
      if (!error.isConnected) screen.append(error);
    }
    return;
  }
  if (!screen?.isConnected || request !== soloStartRequest) return;
  writeStored(WORD_HISTORY_KEY, JSON.stringify(savedWordHistory(history)));
  soloAnswer = wordAnswer(entry);
  soloId = localId();
  soloCustom = typeof entry !== 'string';
  soloDifficulty = clues.difficulty ?? settings.difficulty;
  const { clue, secondary, aliases } = clues;
  const startedAt = now() + settings.readingSeconds * 1000;
  show(`<section class="panel">
    <button class="text-button" data-action="menu">← Main menu</button>
    <h1 class="screen-title" tabindex="-1">GET READY</h1>
    ${readingDisplay(clue, startedAt)}
  </section>`, 'Get Ready — Last Letter');
  reading = true;
  const countdown = app.querySelector('[data-reading-clock]');
  const tick = () => {
    const remaining = startedAt - now();
    if (remaining <= 0) beginSolo(clue, secondary, startedAt, aliases);
    else updateReadingClock(countdown, remaining);
  };
  clock = setInterval(tick, 100);
  tick();
}

function beginSolo(clue, secondary, startedAt, aliases) {
  soloStreak = settings.streaks ? createStreak() : null;
  playSound('start');
  round = createRound({ ...settings, answer: soloAnswer, secondary, aliases }, { now, startedAt });
  show(`
    <section class="panel">
      <button class="text-button" data-action="menu">← Main menu</button>
      <h1 class="screen-title" tabindex="-1">SOLO ROUND</h1>
      <div class="hud">
        <span>${soloDifficulty.toUpperCase()}</span>
        <span id="lives"></span><span id="timer"></span>
      </div>
      ${clueDisplay(clue)}
      <div class="game-art"><canvas width="92" height="74" aria-hidden="true"></canvas></div>
      <div id="word" class="word" role="img"></div>
      <p id="feedback" class="feedback" role="status">Select a letter or type on your keyboard.</p>
      <div class="keyboard" aria-label="Letter keyboard">${keyboard.map((row) => `
        <div class="key-row">${[...row].map((key) => `<button class="key" data-letter="${key}">${key}</button>`).join('')}</div>
      `).join('')}</div>
      <div class="game-actions">
        <form id="word-guess">
          <label class="visually-hidden" for="guess">Full word guess</label>
          <input id="guess" name="guess" required placeholder="Guess the word" maxlength="100" autocomplete="off">
          <button type="submit">GUESS</button>
        </form>
        <button id="extra-hint" data-action="hint" data-hint="clue" ${secondary ? '' : 'disabled'}>EXTRA CLUE · −1 LIFE</button>
        <button id="hint" data-action="hint" data-hint="letter">REVEAL LETTER · −1 LIFE</button>
      </div>
      <p id="secondary-clue" class="reading-riddle" role="status" hidden></p>
    </section>`, 'Solo Round — Last Letter');
  bindRiddle(app.querySelector('#starting-riddle'));
  board = {
    canvas: app.querySelector('canvas'),
    feedback: app.querySelector('#feedback'),
    lives: app.querySelector('#lives'),
    timer: app.querySelector('#timer'),
    word: app.querySelector('#word'),
    hint: app.querySelector('#hint'),
    extraHint: app.querySelector('#extra-hint'),
    secondary: app.querySelector('#secondary-clue'),
    hasSecondary: Boolean(secondary),
    keys: app.querySelectorAll('[data-letter]'),
  };
  renderRound();
  if (settings.seconds) clock = setInterval(updateClock, 125);
}

function updateClock(state = round.snapshot()) {
  if (state.outcome !== 'playing') {
    results(state);
    return;
  }
  const time = state.secondsLeft;
  board.timer.textContent = time === null ? 'TIMER OFF' : `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`;
  if (time !== null && time <= 10 && !board.warned) {
    board.warned = true;
    playSound('countdown');
  }
  board.timer.classList.toggle('danger', time !== null && time <= 10);
}

const feedbackText = {
  correct: 'Correct guess!',
  incorrect: 'Incorrect guess. One life lost.',
  repeat: 'You already tried that guess.',
  hint: 'Letter revealed. One life lost.',
  'extra-clue': 'Extra clue revealed. One life lost.',
  invalid: 'Enter a letter or a word.',
  unavailable: 'Hint unavailable.',
};

function renderRound(feedback, precisionCount, streakBonus) {
  const state = round.snapshot();
  if (state.outcome !== 'playing') {
    results(state);
    return;
  }
  const lost = settings.lives - state.remainingLives;
  drawArcade(board.canvas, lost, settings.lives, getCharacter());
  react(board.canvas, feedback);
  board.lives.classList.toggle('last-life', state.remainingLives === 1);
  board.canvas.parentElement.classList.toggle('last-life-stage', state.remainingLives === 1);
  board.lives.textContent = `♥ ${state.remainingLives} / ${settings.lives}`;
  board.word.setAttribute('aria-label', state.tiles.map((tile) => tile ?? 'blank').join(' '));
  board.word.innerHTML = state.tiles.map((tile, index) => {
    if (tile === ' ') return '|';
    const status = tile === null ? 'hidden' : state.letters[tile] ?? (state.precisionPositions.includes(index) ? 'precision' : 'punctuation');
    return `<span class="tile ${status}">${escapeHtml(tile)}</span>`;
  }).join('').split('|').map((word) => `<span class="word-group" aria-hidden="true">${word}</span>`).join('');
  if (feedback) {
    board.feedback.textContent = streakBonus ? `${soloStreak.length} correct in a row · +${streakBonus} points!`
      : precisionCount ? precisionFeedback(precisionCount) : feedbackText[feedback];
    board.feedback.dataset.feedback = streakBonus ? 'streak' : feedback;
  }
  board.hint.disabled = !state.hintAvailable;
  board.extraHint.disabled = !state.hintAvailable || !board.hasSecondary;
  board.secondary.hidden = !state.secondary;
  if (state.secondary) board.secondary.textContent = state.secondary;
  for (const key of board.keys) {
    const status = state.letters[key.dataset.letter];
    key.setAttribute('aria-disabled', String(Boolean(status)));
    if (status) key.dataset.status = status;
  }
  updateClock(state);
}

function results(state) {
  const win = state.outcome === 'won';
  playSound(win ? 'victory' : 'defeat');
  const unlocked = record({ id: soloId, mode: 'solo', won: win, score: independentScore(state, settings) + (soloStreak?.points ?? 0),
    fastest: win ? state.elapsed : null, attempts: state.attempts, correct: state.correct,
    difficulty: soloDifficulty, lives: state.remainingLives, custom: soloCustom });
  show(`
    <section class="panel results">
      <div class="game-art"><canvas width="92" height="74" aria-hidden="true"></canvas></div>
      <h1 class="screen-title ${win ? 'success' : 'danger'}" tabindex="-1">${win ? 'VICTORY!' : 'GAME OVER'}</h1>
      <p>${state.outcome === 'timeout' ? 'Time ran out. The answer was' : win ? 'You solved' : 'The answer was'}</p>
      <p id="answer" class="answer"></p>
      ${unlocked ? `<p class="achievement-toast">${unlocked} achievement${unlocked === 1 ? '' : 's'} unlocked</p>` : ''}
      <dl class="stats">
        <div><dt>TIME</dt><dd>${state.elapsed.toFixed(1)}s</dd></div>
        <div><dt>ACCURACY</dt><dd>${state.accuracy === null ? '—' : `${state.accuracy}%`}</dd></div>
        <div><dt>LIVES LEFT</dt><dd>${state.remainingLives} / ${settings.lives}</dd></div>
        ${soloStreak?.points ? `<div><dt>STREAK BONUS</dt><dd>+${soloStreak.points}</dd></div>` : ''}
      </dl>
      <button class="primary" data-action="replay">PLAY AGAIN <span aria-hidden="true">▶</span></button>
      <button class="text-button" data-action="menu">← Main menu</button>
    </section>`);
  app.querySelector('#answer').textContent = state.answer;
  const canvas = app.querySelector('canvas');
  drawArcade(canvas, win ? settings.lives : settings.lives - state.remainingLives, settings.lives, getCharacter());
  react(canvas, win ? 'victory' : 'defeat');
}

function guess(action, value) {
  if (!board) return;
  const reveals = Boolean(soloStreak) && action === 'letter' && round.hasHiddenLetter(value);
  const result = round.apply(action, value);
  const { feedback, precisionCount } = typeof result === 'string' ? { feedback: result } : result;
  const streakBonus = updateStreak(soloStreak, feedback, reveals);
  if (streakBonus) playSound('streak');
  else if (['correct', 'incorrect', 'hint', 'extra-clue'].includes(feedback)) playSound(feedback === 'extra-clue' ? 'hint' : feedback);
  renderRound(feedback, precisionCount, streakBonus);
}

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { action, letter } = button.dataset;
  if (letter && button.getAttribute('aria-disabled') !== 'true') guess('letter', letter);
  if (action === 'settings') openSettings({ app, show, menu });
  if (action === 'characters') openCharacters({ app, show, menu });
  if (action === 'packs') openPacks({ app, show, menu });
  if (action === 'configure') configure();
  if (action === 'duel' || action === 'party') void onlineRoute(action);
  if (action === 'menu' && ((!board && !reading) || confirm('Abandon this solo round?'))) menu();
  if (action === 'help') openHelp({ app, show, menu });
  if (action === 'privacy') openPrivacy({ app, show, menu });
  if (action === 'records') openRecords({ app, show, menu });
  if (action === 'replay') start();
  if (action === 'hint') guess('hint', button.dataset.hint);
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  if (event.target.id === 'setup') {
    const filters = normalizeWordFilters(settings, selectedWordFilters(event.target));
    if (!filters) return;
    Object.assign(settings, {
      ...filters,
      pack: data.get('pack'),
      mix: data.has('mix'),
      streaks: data.get('streaks') === 'true',
      lives: Number(data.get('lives')),
      seconds: Number(data.get('seconds')),
      readingSeconds: Number(data.get('readingSeconds')),
      clueMode: data.get('clueMode'),
      guessRule: updatePreferences({ guessRule: data.get('guessRule') }).guessRule,
    });
    start();
  } else if (event.target.id === 'word-guess') {
    event.target.reset();
    guess('word', data.get('guess'));
  }
});

document.addEventListener('keydown', (event) => {
  const letter = board && gameLetter(event);
  if (!letter) return;
  event.preventDefault();
  guess('letter', letter);
});

const invite = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '';
if (/^[A-Z]{6}$/.test(invite) || readStored(SESSION_KEY, 'sessionStorage')) {
  void onlineRoute('party', /^[A-Z]{6}$/.test(invite) ? invite : '');
} else {
  menu();
}
