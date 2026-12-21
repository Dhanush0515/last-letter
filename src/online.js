import { gameLetter } from './keyboard-input.js';
import { GUESS_RULES, precisionFeedback } from './precision.js';
import { bindRiddle, clueDisplay, clueSettings, readingDisplay, updateReadingClock } from './clue-display.js';
import { readStored, writeStored, SESSION_KEY } from './browser-storage.js';
import { preferences, updatePreferences } from './preferences.js';
import { record } from './player-records.js';
import { playSound } from './audio.js';
import { CHARACTERS, characterOptions, getCharacter, saveCharacter } from './characters.js';
import { drawArcade, react } from './art.js';
import { escapeHtml, getPacks, packOptions } from './packs.js';
import { io } from 'socket.io-client';
import { buildWordPool, poolDescription } from './word-pool.js';
import { bindFilterControls, refreshFilterControls, selectedWordFilters, wordFilterControls } from './word-filter-controls.js';
import { normalizeWordFilters } from './word-filters.js';
import { QUICK_MESSAGES, REACTIONS, signalLabel } from './room-signals.js';
import { CHAOS_MODIFIERS, OPTION_LIMITS, PARTY_PRESETS, POWER_UPS, chaosRestriction, powerRestriction } from './party-options.js';
import { AVATARS, MODES, ROUND_COUNTS, TIMER_OPTIONS, LIFE_OPTIONS } from './online-options.js';
import { avatar } from './avatars.js';

const keys = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const MAX_QUEUED_LETTERS = 8;
const options = (values, selected, label = (value) => value) => values.map((value) =>
  `<option value="${value}" ${value === selected ? 'selected' : ''}>${label(value)}</option>`).join('');
const messages = { correct: 'Correct guess!', incorrect: 'Incorrect guess. One life lost.',
  repeat: 'Already guessed.', hint: 'Letter revealed. One life lost.', 'extra-clue': 'Extra clue revealed. One life lost.', ended: 'Your round is over.',
  'power-used': 'Power-up activated.', unavailable: 'Hint unavailable.', invalid: 'Enter a guess.' };

export function openOnline({ app, show, menu, mode, invite = '' }) {
  const socket = io({ autoConnect: false });
  let state;
  let sequence = 0;
  let offset = 0;
  let feedback = '';
  let pending;
  const queuedLetters = new Set();
  let activeLetter;
  let lastScreen;
  let closed = false;
  let warnedDeadline;
  let justResumed = false;
  let matchAwards = 0;
  let changedLives = new Set();

  show('<section class="panel" id="online"></section>');
  const root = app.querySelector('#online');

  function clock() {
    for (const node of root.querySelectorAll('[data-deadline]')) {
      const remaining = Number(node.dataset.deadline) - performance.now() - offset;
      if (node.hasAttribute('data-reading-clock')) {
        updateReadingClock(node, remaining);
        continue;
      }
      const seconds = Math.max(0, Math.ceil(remaining / 1000));
      node.classList.toggle('danger', seconds <= 10);
      if (node.hasAttribute('data-round-clock') && seconds > 0 && seconds <= 10 && warnedDeadline !== node.dataset.deadline) {
        warnedDeadline = node.dataset.deadline;
        playSound('countdown');
      }
      const display = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      if (node.textContent !== display) node.textContent = display;
    }
  }

  function message(text) {
    feedback = text;
    const element = root.querySelector('#online-feedback');
    if (element) element.textContent = text;
  }

  function send(action, payload = {}, onAccepted) {
    if (!socket.connected) {
      if (!state) socket.connect();
      message('Connecting to the arcade. Try again in a moment.');
      return false;
    }
    if (pending) return false;
    const request = Symbol(action);
    pending = request;
    socket.timeout(5000).emit('room:action', {
      action, sequence: ++sequence, lobbyId: state?.lobbyId, matchId: state?.match?.matchId, roundId: state?.match?.roundId,
      turnVersion: state?.match?.turnVersion, ...payload,
    }, (error, response) => {
      if (closed || pending !== request) return;
      pending = undefined;
      if (action === 'guess' && payload.kind === 'letter') activeLetter = undefined;
      if (error || !response?.ok) clearLetters();
      else {
        updateKeys();
        queueMicrotask(drainLetters);
      }
      if (error) return message('The server did not respond. Try again.');
      if (!response) return message('The server sent no response. Try again.');
      if (response.token) writeStored(SESSION_KEY, response.token, 'sessionStorage');
      if (!response.ok) {
        if (action === 'resume') {
          writeStored(SESSION_KEY, null, 'sessionStorage');
          state = null;
          render();
        }
        return message(response.error);
      }
      onAccepted?.();
      if (action === 'leave') exit();
      else if (action === 'resume') {
        justResumed = true;
        message('Reconnected. Your room is restored.');
      }
      else if (response.feedback) {
        if (response.streakBonus) playSound('streak');
        else if (['correct', 'incorrect', 'hint', 'extra-clue'].includes(response.feedback)) playSound(response.feedback === 'extra-clue' ? 'hint' : response.feedback);
        message(response.finalAttempt ? response.feedback === 'correct' ? 'Correct final guess!' : 'Final guess missed.'
          : response.protectedMiss ? response.precisionCount
          ? `Incorrect guess! ${response.precisionCount} positions revealed. Protection saved a life.`
          : 'Incorrect guess. Protection saved a life.' : response.streakBonus ? `Streak bonus · +${response.streakBonus} points!`
          : response.precisionCount ? precisionFeedback(response.precisionCount) : messages[response.feedback] ?? '');
        const status = root.querySelector('#online-feedback');
        if (status) status.dataset.feedback = response.streakBonus ? 'streak' : response.feedback;
        const activeRound = state?.match?.roundId;
        requestAnimationFrame(() => {
          if (state?.match?.phase === 'play' && state.match.roundId === activeRound) react(root.querySelector('.online-stage canvas'), response.feedback);
        });
      }
      else message('');
    });
    return true;
  }

  function updateKeys() {
    const match = state?.match;
    if (match?.phase !== 'play') return;
    for (const key of root.querySelectorAll('.key[data-letter]')) {
      const letter = key.dataset.letter;
      const status = match.letters[letter] ?? '';
      const waiting = letter === activeLetter || queuedLetters.has(letter);
      if (key.dataset.status !== status) key.dataset.status = status;
      if (waiting) key.dataset.pending = 'true';
      else delete key.dataset.pending;
      key.disabled = !match.canGuess;
      key.setAttribute('aria-disabled', String(Boolean(status) || waiting));
    }
  }

  function clearLetters() {
    queuedLetters.clear();
    activeLetter = undefined;
    updateKeys();
  }

  function drainLetters() {
    if (pending || !socket.connected || !state?.match?.canGuess) return;
    for (const letter of queuedLetters) {
      queuedLetters.delete(letter);
      if (state.match.letters[letter]) continue;
      activeLetter = letter;
      send('guess', { kind: 'letter', value: letter });
      break;
    }
    updateKeys();
  }

  function submitLetter(letter) {
    if (!state?.match?.canGuess || state.match.letters[letter] ||
        activeLetter === letter || queuedLetters.has(letter)) return;
    if (!socket.connected) return message('Connection lost. Reconnecting…');
    if (pending && state.settings.mode === 'turn') return message('One guess per turn. Waiting for the server.');
    if (queuedLetters.size >= MAX_QUEUED_LETTERS) return message('Letter queue full. Try again shortly.');
    queuedLetters.add(letter);
    updateKeys();
    drainLetters();
  }

  function exit() {
    closed = true;
    writeStored(SESSION_KEY, null, 'sessionStorage');
    if (invite) history.replaceState(null, '', location.pathname);
    clearInterval(timer);
    document.removeEventListener('keydown', onKey);
    socket.disconnect();
    menu();
  }

  const playerName = (id) => escapeHtml(state.players.find((player) => player.id === id)?.name ?? 'Player');

  function cards(match) {
    return `<ul class="player-cards">${state.players.map((player) => {
      const progress = match?.progress?.find(({ id }) => id === player.id);
      const labels = [
        player.id === state.host && 'Host',
        player.id === state.self && 'You',
        !player.connected ? 'Disconnected' : !match ? (player.ready ? 'Ready' : 'Not ready') : '',
        match?.turn === player.id && 'Turn',
        progress && `${progress.outcome === 'playing' ? '' : `${progress.outcome} · `}♥ ${progress.lives}`,
        Number.isInteger(player.powersRemaining) && `${player.powersRemaining} power-ups left`,
        progress?.revealed !== undefined && `${progress.revealed} found`,
        progress && progress.points > 0 && `${progress.points} pts`,
        !match && player.character && CHARACTERS[player.character]?.name,
      ].filter(Boolean).join(' · ');
      return `<li class="player-card ${progress?.lives === 1 ? 'last-life' : ''} ${match?.turn === player.id ? 'acting' : ''} ${changedLives.has(player.id) ? 'life-lost' : ''}">
        ${avatar(player.avatar)}<div><strong>${escapeHtml(player.name)}</strong><small>${labels}</small></div>
        ${!match && state.self === state.host && player.id !== state.self ?
          `<button type="button" data-online="kick" data-player="${player.id}" aria-label="Remove ${escapeHtml(player.name)}">×</button>` : ''}
      </li>`;
    }).join('')}</ul>`;
  }

  function entry() {
    const profile = preferences();
    return `<h1 class="screen-title" tabindex="-1">${mode === 'duel' ? 'ONLINE 1V1' : 'PARTY ARCADE'}</h1>
      <form id="online-entry">
        <div class="settings">
          <label>Guest name<input name="name" data-preserve maxlength="20" required autocomplete="nickname" value="${escapeHtml(profile.nickname)}"></label>
          <label>Room code<input name="code" data-preserve maxlength="6" pattern="[A-Za-z]{6}" value="${escapeHtml(invite)}" placeholder="ABCDEF" autocomplete="off"></label>
        </div>
        <fieldset class="avatar-picker"><legend>Choose an avatar</legend>
          ${AVATARS.map((name) => `<label><input type="radio" name="avatar" value="${name}" ${name === profile.avatar ? 'checked' : ''}>${avatar(name)}<span>${name}</span></label>`).join('')}
        </fieldset>
        <div class="online-buttons"><button class="primary" value="create" formnovalidate>Create room</button>
          <button class="primary" value="join">Join room</button></div>
      </form>`;
  }

  function lobby(host) {
    const settings = state.settings;
    const ready = state.players.find(({ id }) => id === state.self).ready;
    return `<h1 class="screen-title" tabindex="-1">ROOM ${state.code}</h1>
      <div class="room-share">
        <button class="online-button" data-online="copy">Copy invitation link</button>
        <button class="online-button" data-online="code">Copy room code</button>
        <input class="copy-fallback" aria-label="Invitation to copy" readonly hidden>
      </div>
      ${cards()}
      <label class="lobby-character">Hangman character<select id="room-character">${characterOptions(state.players.find(({ id }) => id === state.self).character)}</select></label>
      <form id="online-settings">
        <fieldset class="settings" ${host ? '' : 'disabled'}>
          <legend>Match settings</legend>
          <div class="setup-fields setup-identity">
            <label>Preset<select data-party-preset>
              <option value="">Custom</option>
              ${Object.entries(PARTY_PRESETS).map(([id, { name }]) => `<option value="${id}">${name}</option>`).join('')}
            </select></label>
            <label>Game mode<select name="mode">${options(Object.keys(MODES), settings.mode, (key) => MODES[key])}</select></label>
          </div>
          ${wordFilterControls(settings)}
          <label>Wrong-guess limit<select name="lives">${options(LIFE_OPTIONS, settings.lives)}</select></label>
          <label>Round timer<select name="seconds">${options(TIMER_OPTIONS, settings.seconds, (s) => s ? `${s}s` : 'Off')}</select></label>
          <label>Rounds<select name="rounds">${options(ROUND_COUNTS, settings.rounds)}</select></label>
          <details class="word-filter-panel setup-advanced" id="host-round-options">
            <summary>Round and word pack options</summary>
            <div class="setup-fields">
              <label>Full-word Guessing<select name="guessRule">${options(Object.keys(GUESS_RULES), settings.guessRule, (value) => GUESS_RULES[value])}</select></label>
              ${clueSettings(settings)}
              <label>Secret words<select name="source">${options(['computer', 'players'], settings.source, (key) =>
                key === 'computer' ? 'Computer-selected' : 'Player-selected')}</select></label>
              <label>Second Chance<select name="secondChance">${options(['on', 'off'], settings.secondChance ? 'on' : 'off')}</select></label>
              <label>Streak scoring<select name="streaks">${options(['on', 'off'], settings.streaks ? 'on' : 'off')}</select></label>
              <label>Hints<select name="hints">${options(['on', 'off'], settings.hints ? 'on' : 'off')}</select></label>
              ${host ? `<label>Custom word pack<select name="pack">
                <option value="">Built-in only</option>
                ${state.customPack ? `<option value="current" selected>Current: ${escapeHtml(state.customPack.name)} (${state.customPack.count})</option>` : ''}
                ${packOptions()}
              </select></label>
              <label>Mix with built-in category<select name="mix">${options(['no', 'yes'], state.customPack?.mix ? 'yes' : 'no')}</select></label>` : ''}
            </div>
          </details>
          ${powerSettings(settings)}
          ${chaosSettings(settings)}
        </fieldset>
        ${!host && state.customPack ? `<p>Custom pack: ${escapeHtml(state.customPack.name)} · ${state.customPack.count} entries${state.customPack.mix ? ' + built-in category' : ''}</p>` : ''}
        <p id="online-pool-count" role="status"></p>
        ${host ? '<button class="online-button" id="save-room-settings" type="submit">Save settings</button>' : ''}
      </form>
      ${settings.powerLimit ? loadoutControls(settings, ready) : ''}
      <div class="online-buttons">
        <button class="primary" data-online="ready">${ready ? 'Unready' : settings.powerLimit ? 'Confirm loadout &amp; ready' : 'Ready'}</button>
        ${host ? '<button class="primary" data-online="start">Start match</button>' : ''}
      </div>`;
  }

  function powerSettings(settings) {
    return `<details id="host-power-settings" class="word-filter-panel">
      <summary>Personal power-ups</summary>
      <label>Maximum per player<select name="powerLimit">${options(OPTION_LIMITS, settings.powerLimit,
        (limit) => limit ? String(limit) : 'Off')}</select></label>
      <div class="power-choices">${Object.entries(POWER_UPS).map(([type, { name, description }]) =>
        `<label>
          <span><input type="checkbox" name="powerTypes" value="${type}" ${settings.powerTypes.includes(type) ? 'checked' : ''}> ${name}</span>
          <small>${description} <span data-power-restriction="${type}"></span></small>
        </label>`).join('')}</div>
    </details>`;
  }

  function chaosSettings(settings) {
    return `<details id="host-chaos-settings" class="word-filter-panel">
      <summary>Chaos modifiers</summary>
      <label>Maximum per match<select name="chaosLimit">${options(OPTION_LIMITS, settings.chaosLimit,
        (limit) => limit ? String(limit) : 'Off')}</select></label>
      <div class="power-choices">${Object.entries(CHAOS_MODIFIERS).map(([type, { name, description }]) =>
        `<label>
          <span><input type="checkbox" name="chaosTypes" value="${type}" ${settings.chaosTypes.includes(type) ? 'checked' : ''}> ${name}</span>
          <small>${description} <span data-chaos-restriction="${type}"></span></small>
        </label>`).join('')}</div>
    </details>`;
  }

  function syncPartySettings(form) {
    const config = { mode: form.elements.mode.value, seconds: Number(form.elements.seconds.value) };
    const enabled = Number(form.elements.powerLimit.value) > 0;
    for (const input of form.querySelectorAll('[name=powerTypes]')) {
      const reason = powerRestriction(input.value, config);
      input.disabled = !enabled || Boolean(reason);
      if (input.disabled) input.checked = false;
      form.querySelector(`[data-power-restriction="${input.value}"]`).textContent = reason;
    }
    Object.assign(config, {
      lives: Number(form.elements.lives.value),
      powerLimit: Number(form.elements.powerLimit.value),
      powerTypes: [...form.querySelectorAll('[name=powerTypes]:checked')].map(({ value }) => value),
    });
    const chaosEnabled = Number(form.elements.chaosLimit.value) > 0;
    for (const input of form.querySelectorAll('[name=chaosTypes]')) {
      const reason = chaosRestriction(input.value, config);
      input.disabled = !chaosEnabled || Boolean(reason);
      if (input.disabled) input.checked = false;
      form.querySelector(`[data-chaos-restriction="${input.value}"]`).textContent = reason;
    }
  }

  function chaosAnnouncement(match) {
    const chaos = match.chaos;
    if (!chaos) return '';
    const { name, description } = CHAOS_MODIFIERS[chaos.type];
    const details = chaos.type === 'lucky' ? `${description} This round applies ${POWER_UPS[chaos.effect].name} to everyone.` : description;
    return `<aside class="chaos-announcement" aria-label="Active Chaos modifier"><strong>${name}</strong><p>${details}</p></aside>`;
  }

  function loadoutControls(settings, ready) {
    return `<form id="online-loadout"><fieldset ${ready ? 'disabled' : ''}>
      <legend>Your power-up loadout</legend>
      <p>Choose up to ${settings.powerLimit}. Each gets one use in the match.</p>
      <div class="power-choices">${settings.powerTypes.map((type) => `<label>
        <span><input type="checkbox" name="loadout" value="${type}" ${state.ownLoadout?.includes(type) ? 'checked' : ''}>
          ${POWER_UPS[type].name}</span>
        <small>${POWER_UPS[type].description}</small>
      </label>`).join('')}</div>
    </fieldset></form>`;
  }

  function powerPanel(match) {
    const powers = match.powerUps;
    return `<section id="online-powers" ${powers ? '' : 'hidden'}>${powers ? `
      <h2>Power-ups</h2>
      <div class="power-choices">${powers.inventory.map(({ type, spent, available }) => `<div>
        <button class="online-button" type="button" data-online="power" data-power="${type}" ${available ? '' : 'disabled'}
          data-power-state="${type === 'shield' && powers.shield ? 'active' : spent ? 'spent' : available ? 'available' : 'waiting'}">
          ${POWER_UPS[type].name}
          ${type === 'shield' && powers.shield ? ' · Active' : spent ? ' · Spent' : available ? '' : ' · Unavailable'}
        </button>
        <small>${POWER_UPS[type].description}</small>
      </div>`).join('')}</div>
      <p>${powers.usedThisRound ? 'Personal activation used this round.' :
        powers.inventory.length ? 'One activation per round.' : 'No powers selected.'}</p>` : ''}</section>`;
  }

  function signalsPanel(match) {
    return `<details class="room-signals">
      <summary>Reactions &amp; quick messages</summary>
      <p class="room-signal-lock" ${match.signalsAllowed ? 'hidden' : ''}>Sending opens after this round when you know the answer.</p>
      <fieldset id="online-signal-controls" ${match.signalsAllowed ? '' : 'disabled'}>
        <legend class="visually-hidden">Send a preset</legend>
        <div class="signal-buttons">${Object.entries(REACTIONS).map(([id, [emoji, label]]) =>
          `<button class="online-button" type="button" data-online="signal" data-kind="reaction" data-signal="${id}" aria-label="${label}">${emoji}</button>`).join('')}</div>
        <div class="signal-buttons">${Object.entries(QUICK_MESSAGES).map(([id, label]) =>
          `<button class="online-button" type="button" data-online="signal" data-kind="quick" data-signal="${id}">${label}</button>`).join('')}</div>
      </fieldset>
    </details>
    <p id="room-signal-feed" role="status" hidden></p>`;
  }

  function predictionsPanel(match) {
    const choices = match.predictionChoices ?? [];
    return `<section id="online-prediction" ${match.prediction || choices.length ? '' : 'hidden'}>
      ${match.prediction ? `<p>Prediction locked · ${playerName(match.prediction)}</p>` : choices.length ? `
        <h2>Predict the round winner</h2>
        <p>Pick one remaining player. Predictions leave match scores unchanged.</p>
        <div class="signal-buttons">${choices.map((id) => `<button class="online-button" type="button" data-online="predict" data-player="${id}">
          ${playerName(id)}</button>`).join('')}</div>` : ''}
    </section>`;
  }

  function sendSignal(button) {
    const match = state?.match;
    if (!socket.connected || !match?.signalsAllowed) return;
    socket.timeout(3000).emit('room:action', {
      action: 'signal', sequence: ++sequence, matchId: match.matchId, roundId: match.roundId,
      kind: button.dataset.kind, value: button.dataset.signal,
    }, (error, response) => {
      if (closed || state?.match?.matchId !== match.matchId || state?.match?.roundId !== match.roundId) return;
      if (error) message('The reaction did not send. Try again.');
      else if (!response?.ok) message(response?.error ?? 'The reaction did not send.');
    });
  }

  function gameplay(match) {
    const heading = `<h1 class="screen-title" tabindex="-1">ROUND ${match.number} / ${state.settings.rounds}</h1>`;
    if (match.phase === 'words') return `${heading}${cards()}
      <p>Word selection ends in <strong data-deadline="${match.deadline}"></strong>.</p>
      ${match.canSet ? `<form id="online-secret" class="online-form">
        <label>Secret word<input name="value" type="password" data-preserve required maxlength="90" autocomplete="off"></label>
        <label>Category<input name="category" data-preserve required maxlength="36"></label>
        <label>Starting riddle<input name="riddle" data-preserve required maxlength="200"></label>
        <label>Extra clue (optional)<input name="secondary" data-preserve maxlength="180"></label>
        <button class="online-button">Lock in word</button>
      </form>` : `<p>${match.submitted.includes(state.self) ? 'Secret word locked in.' : 'Waiting for the word setter.'}</p>`}`;
    if (match.phase === 'reading') return `${heading}${cards()}${chaosAnnouncement(match)}${readingDisplay(match.clue, match.deadline)}${powerPanel(match)}`;
    const board = match.tiles.map((tile, index) => tile === ' ' ? '|' :
      `<span class="tile ${tile === null ? 'hidden' : match.letters[tile] ?? (match.precisionPositions.includes(index) ? 'precision' : 'punctuation')}">${escapeHtml(tile)}</span>`)
      .join('').split('|').map((word) => `<span class="word-group" aria-hidden="true">${word}</span>`).join('');
    const disabled = !match.canGuess;
    const wordDisabled = disabled && !match.secondChance;
    const turn = match.turn === state.self ? 'Your turn' : match.turn ? `${playerName(match.turn)}’s turn` : '';
    return `${heading}${cards(match)}${chaosAnnouncement(match)}
      <div class="hud"><span>${MODES[state.settings.mode]}</span>
        <span>${turn}${match.turnDeadline ? ` · <strong data-deadline="${match.turnDeadline}"></strong>` : ''}</span>
        <span>${match.deadline ? `Round <strong data-round-clock data-deadline="${match.deadline}"></strong>` : 'Timer off'}</span>
      </div>
      <p id="online-round-notice" ${match.spectator ? 'class="spectator"' : !match.canGuess && !turn && !match.secondChance ? '' : 'hidden'}>
        ${match.spectator ? 'Spectating this round' : 'Waiting for the other players.'}</p>
      <p id="online-second-chance" class="chaos-announcement" ${match.secondChance ? '' : 'hidden'}>
        ${match.secondChance ? `<strong>Second Chance</strong> · One full-word guess in <strong data-deadline="${match.secondChance.deadline}"></strong>` : ''}</p>
      ${clueDisplay(match.clue)}
      <div class="game-art online-stage"><canvas width="92" height="74" aria-hidden="true"></canvas></div>
      <div class="word" role="img" aria-label="${escapeHtml(match.tiles.map((tile) => tile ?? 'blank').join(' '))}">${board}</div>
      <div class="keyboard" aria-label="Letter keyboard">${keys.map((row) => `<div class="key-row">${[...row].map((letter) =>
        `<button class="key" data-online="letter" data-letter="${letter}" ${disabled ? 'disabled' : ''} aria-disabled="${Boolean(match.letters[letter])}"
          data-status="${match.letters[letter] ?? ''}">${letter}</button>`).join('')}</div>`).join('')}</div>
      <div class="game-actions"><form id="online-guess">
        <label class="visually-hidden" for="online-word">Full word guess</label>
        <input id="online-word" data-preserve name="value" required maxlength="100" placeholder="Guess the word" autocomplete="off" ${wordDisabled ? 'disabled' : ''}>
        <button id="online-guess-submit" ${wordDisabled ? 'disabled' : ''}>${match.secondChance ? 'FINAL GUESS' : 'GUESS'}</button>
      </form>
      <button id="online-extra-hint" data-online="hint" data-hint="clue" ${disabled || !match.hint || !match.extraClueAvailable ? 'disabled' : ''}>EXTRA CLUE · −1 LIFE</button>
      <button id="online-letter-hint" data-online="hint" data-hint="letter" ${disabled || !match.hint ? 'disabled' : ''}>REVEAL LETTER · −1 LIFE</button></div>
      ${powerPanel(match)}
      <p id="online-secondary" class="reading-riddle" role="status" ${match.secondary ? '' : 'hidden'}>${escapeHtml(match.secondary ?? '')}</p>
      ${predictionsPanel(match)}
      ${signalsPanel(match)}`;
  }

  function results(match, host) {
    const final = match.phase === 'final';
    const winners = match.totals.filter(({ rank }) => rank === 1);
    const ordinal = (value) => value === 1 ? '1st' : value === 2 ? '2nd' : value === 3 ? '3rd' : `${value}th`;
    const leaderboard = (rows, label) => `<section><h2>${label}</h2><ol class="rank-list">${rows.map((row) =>
      `<li><span>${ordinal(row.rank)} · ${playerName(row.id)}</span>
        <strong>${row.points} pts</strong>${row.answer ? `<small>${escapeHtml(row.answer)} · ${row.outcome} · ♥ ${row.remainingLives}${row.elapsed === undefined ? '' :
        ` · ${row.elapsed.toFixed(1)}s · ${row.accuracy === null ? '—' : `${row.accuracy}%`}`}</small>` : ''}</li>`).join('')}</ol></section>`;
    return `<div class="game-art online-stage"><canvas width="92" height="74" aria-hidden="true"></canvas></div>
      <h1 class="screen-title" tabindex="-1">${final ? 'MATCH COMPLETE' : 'ROUND COMPLETE'}</h1>
      ${final ? `<p class="podium-title">${winners.length > 1 ? 'Tied winners' : winners[0].id === state.self ? 'Victory!' : 'Winner'} ·
        ${winners.map(({ id }) => playerName(id)).join(', ')}</p>
        <div class="podium">${match.totals.filter(({ rank }) => rank <= 3).map(({ rank, id }) =>
          `<div><strong>${ordinal(rank)}</strong>${avatar(state.players.find((player) => player.id === id)?.avatar)}<span>${playerName(id)}</span></div>`).join('')}</div>` : ''}
      ${matchAwards && final ? `<p class="achievement-toast">${matchAwards} achievement${matchAwards === 1 ? '' : 's'} unlocked</p>` : ''}
      ${leaderboard(match.report, 'Round leaderboard')}${leaderboard(match.totals, 'Match leaderboard')}
      ${match.correctPredictions.length ? `<section><h2>Correct predictions</h2><ul class="rank-list">
        ${match.correctPredictions.map(({ voter, target }) => `<li>${playerName(voter)} picked ${playerName(target)}</li>`).join('')}</ul></section>` : ''}
      ${signalsPanel(match)}
      ${host ? `<div class="online-buttons">${final ? '<button class="primary" data-online="rematch">Rematch</button><button class="primary" data-online="lobby">Return to lobby</button>'
        : '<button class="primary" data-online="next">Next round</button>'}</div>` : '<p>Waiting for the host.</p>'}`;
  }

  function updatePlayingScreen(match) {
    // Keep the keyboard, input, clue control, feedback region and artwork mounted.
    const view = document.createElement('template');
    view.innerHTML = gameplay(match);
    for (const selector of ['.player-cards', '.hud', '#online-round-notice', '.word', '#online-secondary', '#online-powers', '#online-second-chance', '#online-prediction']) {
      const current = root.querySelector(selector);
      const next = view.content.querySelector(selector);
      const label = next.getAttribute('aria-label');
      if (label !== null && current.getAttribute('aria-label') !== label) current.setAttribute('aria-label', label);
      current.hidden = next.hidden;
      current.className = next.className;
      if (selector === '.hud' && current.dataset.source === next.innerHTML) continue;
      if (current.innerHTML !== next.innerHTML) current.innerHTML = next.innerHTML;
      if (selector === '.hud') current.dataset.source = next.innerHTML;
    }
    for (const selector of ['#online-word', '#online-guess-submit', '#online-extra-hint', '#online-letter-hint']) {
      const control = root.querySelector(selector);
      const next = view.content.querySelector(selector);
      control.disabled = next.disabled;
      if (selector === '#online-guess-submit' && control.textContent !== next.textContent) control.textContent = next.textContent;
    }
    root.querySelector('#online-signal-controls').disabled = !match.signalsAllowed;
    root.querySelector('.room-signal-lock').hidden = match.signalsAllowed;
    updateKeys();
  }

  function updateLobbyPool() {
    const form = root.querySelector('#online-settings');
    if (!form) return;
    const result = form.querySelector('#online-pool-count');
    const showPool = (count, rounds, fallback) => {
      result.textContent = poolDescription(count, rounds, fallback);
      result.classList.toggle('pool-warning', !count || count < rounds || fallback);
    };
    if (state.host !== state.self) {
      showPool(state.eligibleCount, state.settings.rounds, state.customFallback);
      return;
    }
    const inputs = new FormData(form);
    const packId = inputs.get('pack');
    const filters = selectedWordFilters(form);
    const rounds = Number(inputs.get('rounds'));
    const mix = inputs.get('mix') === 'yes';
    const normalized = normalizeWordFilters(state.settings, filters);
    const submit = form.querySelector('#save-room-settings');
    submit.disabled = !normalized;
    if (!normalized) {
      showPool(0);
      return;
    }
    if (packId === 'current') {
      const matchesSaved = JSON.stringify(normalized) === JSON.stringify(normalizeWordFilters(state.settings));
      if (matchesSaved && mix === state.customPack.mix) showPool(state.eligibleCount, rounds, state.customFallback);
      else {
        result.textContent = 'Save settings to check the room pack’s eligible answer count.';
        result.classList.add('pool-warning');
      }
      return;
    }
    const pack = getPacks().find(({ id }) => id === packId);
    const pool = buildWordPool(filters, pack && { ...pack, mix });
    showPool(pool.words.length, rounds, pool.customFallback);
  }

  function render() {
    const match = state?.match;
    const phaseTitles = { words: 'Secret Word', reading: 'Get Ready', play: 'Online Round', results: 'Round Results', final: 'Match Results' };
    const title = match ? phaseTitles[match.phase] : state ? 'Online Lobby' : 'Online Arcade';
    document.title = `${title} — Last Letter`;
    const screen = match ? `${match.matchId}:${match.number}:${match.phase}` : state?.code ?? 'entry';
    const same = screen === lastScreen;
    if (same && match?.phase === 'play') {
      updatePlayingScreen(match);
      paintStage(match, true);
      clock();
      return;
    }
    const oldActive = document.activeElement;
    const active = root.contains(oldActive) ? oldActive : null;
    const focusKey = active?.id || active?.name || active?.dataset.online;
    const formValues = same ? new Map([...root.querySelectorAll('[data-preserve], #online-settings select')].map((field) => [field.name, field.value])) : new Map();
    const oldFilterForm = same ? root.querySelector('#online-settings') : null;
    const filterDraft = oldFilterForm && state?.host === state?.self ? selectedWordFilters(oldFilterForm) : null;
    const powerDraft = filterDraft ? new FormData(oldFilterForm).getAll('powerTypes') : null;
    const chaosDraft = filterDraft ? new FormData(oldFilterForm).getAll('chaosTypes') : null;
    const openSections = new Set([...oldFilterForm?.querySelectorAll('details[id][open]') ?? []].map(({ id }) => id));
    const filterScroll = oldFilterForm?.querySelector('.filter-groups').scrollTop ?? 0;
    const oldLoadout = same ? root.querySelector('#online-loadout') : null;
    const loadoutDraft = oldLoadout?.querySelector('fieldset:enabled') ? new FormData(oldLoadout).getAll('loadout') : null;
    const filterSearch = oldFilterForm?.querySelector('[data-category-search]').value ?? '';
    const filterOpen = oldFilterForm?.querySelector('details.word-filter-panel').open ?? false;
    const host = state?.host === state?.self;
    root.innerHTML = `<button class="text-button" data-online="leave">← ${state ? 'Leave room' : 'Main menu'}</button>
      ${!state ? entry() : !match ? lobby(host) : ['play', 'reading', 'words'].includes(match.phase) ? gameplay(match) : results(match, host)}
      <p class="feedback" id="online-feedback" role="status"></p>`;
    bindRiddle(root.querySelector('.riddle-reveal button'));
    updateKeys();
    for (const field of root.querySelectorAll('[data-preserve], #online-settings select')) {
      if (formValues.has(field.name)) field.value = formValues.get(field.name);
    }
    const filterForm = root.querySelector('#online-settings');
    if (filterForm) {
      if (filterDraft) {
        for (const checkbox of filterForm.querySelectorAll('input[type=checkbox][name]')) {
          const values = checkbox.name === 'powerTypes' ? powerDraft : checkbox.name === 'chaosTypes' ? chaosDraft : filterDraft[checkbox.name];
          if (values) checkbox.checked = values.includes(checkbox.value);
        }
      }
      bindFilterControls(filterForm);
      syncPartySettings(filterForm);
      for (const section of filterForm.querySelectorAll('details[id]')) section.open = openSections.has(section.id);
      if (filterOpen || filterSearch) {
        filterForm.querySelector('details.word-filter-panel').open = filterOpen;
        const search = filterForm.querySelector('[data-category-search]');
        search.value = filterSearch;
        search.dispatchEvent(new Event('input', { bubbles: true }));
        filterForm.querySelector('.filter-groups').scrollTop = filterScroll;
      }
    }
    if (loadoutDraft && root.querySelector('#online-loadout fieldset:enabled')) {
      for (const checkbox of root.querySelectorAll('[name=loadout]')) checkbox.checked = loadoutDraft.includes(checkbox.value);
    }
    updateLobbyPool();
    if (!same) root.querySelector('h1').focus();
    else if (focusKey) {
      const target = [...root.querySelectorAll('button, input, select')].find((field) =>
        (field.id || field.name || field.dataset.online) === focusKey &&
        (active.type !== 'checkbox' || field.value === active.value) && field.dataset.letter === active.dataset.letter &&
        field.dataset.player === active.dataset.player && field.dataset.power === active.dataset.power && !field.disabled);
      (target ?? root.querySelector('h1')).focus({ preventScroll: true });
      if (target?.type === 'text' || target?.type === 'password') target.setSelectionRange(active.selectionStart, active.selectionEnd);
    }
    paintStage(match, same);
    lastScreen = screen;
    message(feedback);
    clock();
  }

  function paintStage(match, same) {
    const stage = root.querySelector('.online-stage canvas');
    if (stage) {
      const player = state.players.find(({ id }) => id === state.self);
      const progress = match.progress?.find(({ id }) => id === state.self);
      const finished = match.report?.find(({ id }) => id === state.self);
      const won = match.phase === 'final' ? match.totals[0].points === match.totals.find(({ id }) => id === state.self)?.points : finished?.rank === 1;
      const maximum = match.roundLives ?? state.settings.lives;
      const lost = Math.max(0, maximum - (progress?.lives ?? finished?.remainingLives ?? maximum));
      stage.parentElement.classList.toggle('last-life-stage', progress?.lives === 1);
      const frame = [won ? maximum : lost, maximum, player.character].join(':');
      if (stage.dataset.frame !== frame) {
        drawArcade(stage, won ? maximum : lost, maximum, player.character);
        stage.dataset.frame = frame;
      }
      if (!same && match.report) {
        react(stage, won ? 'victory' : 'defeat');
        playSound(won ? 'victory' : 'defeat');
      }
    }
  }

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-online]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const action = button.dataset.online;
    if (action === 'leave') {
      if (state?.match && state.match.phase !== 'final' && !confirm('Leave this room and abandon the match?')) return;
      if (state && socket.connected) send('leave');
      else exit();
    } else if (action === 'copy' || action === 'code') {
      const url = new URL(location.pathname, location.origin);
      url.searchParams.set('room', state.code);
      try {
        await navigator.clipboard.writeText(action === 'code' ? state.code : url.href);
        message(action === 'code' ? 'Room code copied.' : 'Invitation copied.');
      } catch {
        const field = root.querySelector('.copy-fallback');
        if (!field) return;
        field.hidden = false;
        field.value = action === 'code' ? state.code : url.href;
        field.focus();
        field.select();
        message('Copy the selected text to share.');
      }
    } else if (action === 'ready') {
      const ready = !state.players.find(({ id }) => id === state.self).ready;
      const form = root.querySelector('#online-loadout');
      const loadout = ready && form ? new FormData(form).getAll('loadout') : [];
      if (loadout.length > state.settings.powerLimit) return message(`Choose at most ${state.settings.powerLimit} power-ups.`);
      send(action, { ready, loadout });
    } else if (action === 'signal') sendSignal(button);
    else if (action === 'predict') send('predict', { target: button.dataset.player });
    else if (action === 'power') {
      if (!send(action, { power: button.dataset.power }) && pending) message('Wait for the current action before using a power-up.');
    } else if (action === 'kick') send(action, { target: button.dataset.player });
    else if (action === 'letter') submitLetter(button.dataset.letter);
    else if (action === 'hint') {
      if (!send('guess', { kind: action, value: button.dataset.hint }) && pending) message('Wait for the current guess before using a hint.');
    }
    else send(action);
  });

  function applyPartyPreset(form, preset) {
    const { difficulties, secondChance, streaks, name, ...values } = preset;
    for (const [field, value] of Object.entries(values)) form.elements[field].value = String(value);
    form.elements.secondChance.value = secondChance ? 'on' : 'off';
    form.elements.streaks.value = streaks ? 'on' : 'off';
    form.elements.chaosLimit.value = '0';
    for (const input of form.querySelectorAll('[name=difficulties]')) input.checked = difficulties.includes(input.value);
    for (const input of form.querySelectorAll('[name=powerTypes]')) input.checked = preset.powerLimit > 0;
    refreshFilterControls(form);
    message(`${name} preset applied. You can edit the settings before saving.`);
  }

  root.addEventListener('change', (event) => {
    const form = event.target.closest('form');
    if (form?.id === 'online-settings') {
      const preset = event.target.matches('[data-party-preset]') && PARTY_PRESETS[event.target.value];
      if (preset) applyPartyPreset(form, preset);
      else if (!event.target.matches('[data-party-preset]')) form.querySelector('[data-party-preset]').value = '';
      syncPartySettings(form);
      updateLobbyPool();
    }
    if (event.target.id !== 'room-character') return;
    saveCharacter(event.target.value);
    send('character', { character: event.target.value });
  });

  root.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    if (form.id === 'online-entry') {
      const action = event.submitter?.value ?? 'join';
      updatePreferences({ nickname: data.get('name').trim(), avatar: data.get('avatar') ?? 'ghost' });
      send(action, { name: data.get('name'), code: data.get('code'), avatar: data.get('avatar'), character: getCharacter(),
        mode: mode === 'duel' ? 'duel' : 'independent' });
    } else if (form.id === 'online-settings') {
      const settings = { ...Object.fromEntries(data), ...selectedWordFilters(form) };
      if (!normalizeWordFilters(state.settings, settings)) return;
      for (const key of ['lives', 'seconds', 'rounds', 'readingSeconds']) settings[key] = Number(settings[key]);
      settings.hints = settings.hints === 'on';
      settings.streaks = settings.streaks === 'on';
      settings.secondChance = settings.secondChance === 'on';
      settings.powerLimit = Number(settings.powerLimit);
      settings.powerTypes = data.getAll('powerTypes');
      settings.chaosLimit = Number(settings.chaosLimit);
      settings.chaosTypes = data.getAll('chaosTypes');
      if (settings.chaosTypes.length > Math.min(settings.chaosLimit, settings.rounds)) {
        message('Choose at most one Chaos modifier per round, within the limit you set.');
        return;
      }
      const { pack, mix } = settings;
      delete settings.pack;
      delete settings.mix;
      const localPack = getPacks().find(({ id }) => id === pack);
      const update = pack === 'current' ? { keep: true } : localPack ? { name: localPack.name, words: localPack.words } : null;
      send('settings', { settings, customPack: update && { ...update, mix: mix === 'yes' } });
    } else if (form.id === 'online-secret') {
      send('word', { entry: { answer: data.get('value'), category: data.get('category'),
        riddle: data.get('riddle'), secondary: data.get('secondary') } });
    } else if (form.id === 'online-guess') {
      const value = data.get('value');
      const sent = send('guess', { kind: 'word', value }, () => {
        if (form.elements.value.value === value) form.reset();
      });
      if (!sent && pending) message('Wait for the current guess before submitting your answer.');
    }
  });

  function onKey(event) {
    const letter = state?.match?.canGuess && gameLetter(event);
    if (!letter) return;
    event.preventDefault();
    submitLetter(letter);
  }

  socket.on('connect', () => {
    const token = readStored(SESSION_KEY, 'sessionStorage');
    if (token) send('resume', { token });
    else message('');
  });
  socket.on('disconnect', (reason) => {
    pending = undefined;
    clearLetters();
    if (reason === 'io server disconnect' && !state) message('Connection idle. Select Create room or Join room to reconnect.');
    else message('Connection lost. Reconnecting…');
  });
  socket.on('connect_error', () => message('The arcade server is unavailable. Retrying…'));
  socket.on('room:state', (next) => {
    if (state && next.players.some(({ id }) => !state.players.some((player) => player.id === id))) playSound('join');
    if (next.match?.phase === 'play' && state?.match?.phase === 'reading') playSound('start');
    if (next.host !== state?.host || JSON.stringify([next.settings, next.customPack]) !== JSON.stringify([state?.settings, state?.customPack])) lastScreen = null;
    if (!justResumed && (next.match?.phase !== state?.match?.phase || next.match?.roundId !== state?.match?.roundId)) feedback = '';
    justResumed = false;
    const previousLives = new Map(state?.match?.progress?.map(({ id, lives }) => [id, lives]));
    changedLives = new Set(next.match?.progress?.filter(({ id, lives }) => lives < previousLives.get(id)).map(({ id }) => id));
    if (next.match?.matchId !== state?.match?.matchId) matchAwards = 0;
    if (next.match?.phase === 'final' && next.match.performance) {
      const standing = next.match.totals.find(({ id }) => id === next.self);
      matchAwards = Math.max(matchAwards, record({ id: next.match.matchId, mode: next.settings.mode, won: standing.rank === 1,
        score: standing.points, players: next.players.length, ...next.match.performance }));
    }
    const priorMatch = state?.match;
    state = next;
    if (!next.match?.canGuess || next.match.matchId !== priorMatch?.matchId || next.match.roundId !== priorMatch?.roundId ||
        next.match.turnVersion !== priorMatch?.turnVersion) clearLetters();
    offset = state.serverTime - performance.now();
    render();
  });
  socket.on('room:signal', ({ id, kind, value, matchId, roundId }) => {
    const match = state?.match;
    const label = signalLabel(kind, value);
    const feed = root.querySelector('#room-signal-feed');
    if (!label || !feed || matchId !== match?.matchId || roundId !== match.roundId) return;
    const profile = preferences();
    const name = state.players.find((player) => player.id === id)?.name ?? 'Player';
    feed.hidden = false;
    feed.textContent = `${name} · ${label}`;
    if (profile.reactionSounds) playSound('select');
    if (profile.reactionMotion && !profile.reducedMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      feed.animate?.([{ opacity: .4 }, { opacity: 1 }], { duration: 180 });
    }
  });
  socket.on('room:closed', (reason) => {
    state = null;
    clearLetters();
    writeStored(SESSION_KEY, null, 'sessionStorage');
    render();
    message(reason);
  });

  const timer = setInterval(clock, 250);
  document.addEventListener('keydown', onKey);
  render();
  socket.connect();
}
