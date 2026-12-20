import { GUESS_RULES } from '../src/precision.js';
import { CLUE_MODES, DEFAULT_CLUE_SETTINGS, READING_SECONDS } from '../src/clue-options.js';
import { addressBudgets, clientAddress, windowBudget } from './limits.js';
import { validCharacter } from '../src/characters.js';
import { validatePack } from '../src/packs.js';
import { randomInt, randomUUID } from 'node:crypto';
import { createWordHistory } from '../src/word-history.js';
import { buildWordPool } from '../src/word-pool.js';
import { normalizeWordFilters } from '../src/word-filters.js';
import { requiresHeadStartWords, supportsHeadStart } from './chaos.js';
import { signalLabel } from '../src/room-signals.js';
import { CHAOS_MODIFIERS, OPTION_LIMITS, POWER_UPS, chaosRestriction, powerRestriction, validOptions } from '../src/party-options.js';
import { CATEGORIES } from '../src/words.js';
import { AVATARS, MODES, ROUND_COUNTS, TIMER_OPTIONS, LIFE_OPTIONS } from '../src/online-options.js';
import { ActionError, GRACE, Match, requireAction } from './match.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const IDLE = 30 * 60_000;
const MAX_ROOMS = 500;
const UNJOINED_IDLE = 120_000;
const JOIN_DENIED = "Could not join. Check the room code, space, and whether the match has started.";
const tokenPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const lobbyActions = new Set(['settings', 'ready', 'character', 'kick', 'start']);
const settingsKeys = new Set(['mode', 'category', 'difficulty', 'categories', 'excludedCategories', 'difficulties', 'lives', 'seconds', 'rounds', 'source', 'hints', 'readingSeconds', 'clueMode', 'guessRule', 'streaks', 'powerLimit', 'powerTypes', 'chaosLimit', 'chaosTypes', 'secondChance']);
const record = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const guestKey = (name) => name.normalize('NFKC').toLowerCase();
const defaultSettings = { mode: 'duel', category: CATEGORIES[0], difficulty: 'Medium',
  lives: 6, seconds: 0, rounds: 3, source: 'computer', hints: true, ...DEFAULT_CLUE_SETTINGS, guessRule: 'classic', streaks: false, powerLimit: 0, powerTypes: [], chaosLimit: 0, chaosTypes: [], secondChance: false };

function settingsFrom(current, input) {
  const { mode, lives, seconds, rounds, source, hints, readingSeconds, clueMode, guessRule, streaks, powerLimit, chaosLimit, secondChance } = { ...current, ...input };
  const filters = normalizeWordFilters(current, input);
  const powerTypes = Object.hasOwn(input, 'powerTypes') ? input.powerTypes : powerLimit ? current.powerTypes : [];
  const chaosTypes = Object.hasOwn(input, 'chaosTypes') ? input.chaosTypes : chaosLimit ? current.chaosTypes : [];
  requireAction(OPTION_LIMITS.includes(powerLimit) &&
    validOptions(powerTypes, Object.keys(POWER_UPS).filter((type) => !powerRestriction(type, { mode, seconds })), powerLimit ? 4 : 0),
    'Invalid or incompatible power-up settings.');
  const chaosOptions = { mode, seconds, lives, powerLimit, powerTypes };
  requireAction(OPTION_LIMITS.includes(chaosLimit) &&
    validOptions(chaosTypes, Object.keys(CHAOS_MODIFIERS).filter((type) => !chaosRestriction(type, chaosOptions)),
      Math.min(chaosLimit, rounds)), 'Invalid or incompatible Chaos modifiers.');
  requireAction(typeof mode === 'string' && Object.hasOwn(MODES, mode) && filters
    && LIFE_OPTIONS.includes(lives) && TIMER_OPTIONS.includes(seconds) && ROUND_COUNTS.includes(rounds)
    && ['computer', 'players'].includes(source) && typeof hints === 'boolean'
    && READING_SECONDS.includes(readingSeconds) && typeof clueMode === 'string' && Object.hasOwn(CLUE_MODES, clueMode)
    && typeof guessRule === 'string' && Object.hasOwn(GUESS_RULES, guessRule) && typeof streaks === 'boolean' && typeof secondChance === 'boolean', 'Invalid room settings.');
  return { mode, ...filters, lives, seconds, rounds, source, hints, readingSeconds, clueMode, guessRule, streaks, powerLimit, powerTypes, chaosLimit, chaosTypes, secondChance };
}

export function registerRooms(io, { now = () => Math.floor(performance.timeOrigin + performance.now()), tickMs = 250, maxRooms = MAX_ROOMS, trustedHops = 0, onInternalError = () => {} } = {}) {
  const rooms = new Map();
  const sessions = new Map();
  const addressLimits = addressBudgets();
  let nextSweep = 0;

  function publish(room) {
    room.dirty = false;
    const players = room.players.map(({ id, name, avatar, character, connected, ready }) => ({
      id, name, avatar, character, connected, ready,
      ...(room.settings.powerLimit && room.match ? { powersRemaining: room.match.remainingPowers(id) } : {}),
    }));
    for (const player of room.players) {
      if (!player.connected) continue;
      if (player.socket.conn.writeBuffer.length >= 64) {
        player.socket.conn.close();
        continue;
      }
      const view = {
        code: room.code, lobbyId: room.lobbyId, self: player.id, host: room.host, settings: room.settings, players,
        ...(room.settings.powerLimit && !room.match ? { ownLoadout: player.loadout ?? [] } : {}),
        eligibleCount: room.pool.words.length, customFallback: room.pool.customFallback,
        customPack: room.customPack ? { name: room.customPack.name, count: room.customPack.words.length, mix: room.customPack.mix } : null,
        match: room.match ? { ...room.match.view(player.id), matchId: room.matchId } : null,
        serverTime: now(),
      };
      const signature = JSON.stringify({ ...view, serverTime: 0 });
      if (signature !== player.signature) {
        player.signature = signature;
        player.socket.emit('room:state', view);
      }
    }
  }

  function detach(player, event) {
    if (event) player.socket?.emit('room:closed', event);
    if (player.socket) {
      player.socket.data.player = null;
      player.socket.data.unjoinedSince = now();
    }
    player.socket = null;
    player.connected = false;
    player.disconnectedAt = now();
  }

  function remove(room, player, reason) {
    detach(player, reason);
    sessions.delete(player.token);
    room.players = room.players.filter((item) => item !== player);
    room.dirty = true;
  }

  function close(room, reason) {
    for (const player of [...room.players]) remove(room, player, reason);
    rooms.delete(room.code);
  }

  function maintain(room, time = now()) {
    if (room.closed) return;
    for (const player of [...room.players]) {
      if (player.connected || time - player.disconnectedAt < GRACE) continue;
      if (!room.match) remove(room, player);
      else if (player.token !== null) {
        sessions.delete(player.token);
        player.token = null;
      }
    }
    if (!room.players.length || time - room.touched >= IDLE ||
        room.players.every((player) => !player.connected && time - player.disconnectedAt >= GRACE)) {
      room.closed = true;
      close(room, 'Room expired.');
      return;
    }
    if (!room.players.some((player) => player.id === room.host && player.connected)) {
      const host = room.players.find((player) => player.connected)?.id ?? null;
      if (room.host !== host) room.dirty = true;
      room.host = host;
    }
    if (room.match?.tick(time)) room.dirty = true;
  }

  function attach(socket, player) {
    player.connected = true;
    player.socket = socket;
    player.signature = null;
    player.room.dirty = true;
    socket.data.player = player;
    return { token: player.token };
  }

  function start(room) {
    requireAction(room.pool.words.length > 0, 'Choose filters with eligible answers.');
    const maximum = room.settings.mode === 'duel' ? 2 : 6;
    requireAction(room.players.length >= 2 && room.players.length <= maximum, 'Set the correct player count for this mode.');
    requireAction(room.players.every((player) => player.connected && player.ready), 'All players must be connected and ready.');
    room.matchId = randomUUID();
    room.match = new Match(room.settings, room.players, now, room.pool, room.history);
  }

  function lobby(room) {
    room.match = null;
    room.lobbyId = randomUUID();
    for (const player of [...room.players]) {
      if (!player.connected) remove(room, player);
      else {
        player.ready = false;
        player.loadout = [];
      }
    }
  }

  io.on('connection', (socket) => {
    const address = clientAddress(socket.request, trustedHops);
    const general = windowBudget(60, 10_000);
    const guesses = windowBudget(24, 5_000);
    const invalid = windowBudget(10, 10_000);
    let latestSequence = 0;
    socket.data.unjoinedSince = now();
    socket.on('room:action', (input, ack) => {
      const time = now();
      const admitted = general.take(time);
      if (typeof ack !== 'function') return;
      if (!admitted || invalid.blocked(time)) return ack({ ok: false, error: 'Too many actions. Try again shortly.' });
      try {
        requireAction(record(input) && typeof input.action === 'string' && input.action.length <= 16, 'Invalid action.');
        requireAction(Number.isSafeInteger(input.sequence) && input.sequence > latestSequence, 'Action already handled. Refresh the room if needed.');
        latestSequence = input.sequence;
        const { action } = input;
        if (['create', 'join', 'resume'].includes(action) && !addressLimits.take(address, action, time)) {
          return ack({ ok: false, error: 'Too many room requests. Try again in a minute.' });
        }
        if ((action === 'guess' || action === 'power') && !guesses.take(time)) return ack({ ok: false, error: 'Guessing too quickly. Try again shortly.' });
        let player = socket.data.player;
        let room = player?.room;
        if (room && !room.actions.take(time)) return ack({ ok: false, error: 'The room is busy. Try again shortly.' });
        if (room) maintain(room, time);
        if (action === 'resume') {
          requireAction(!socket.data.player, 'Already in a room.');
          requireAction(typeof input.token === 'string' && tokenPattern.test(input.token), 'Session expired.');
          player = sessions.get(input.token);
          requireAction(player && (player.connected || time - player.disconnectedAt < GRACE), 'Session expired.');
          room = player.room;
          maintain(room);
          requireAction(!room.closed && sessions.has(input.token), 'Session expired.');
          sessions.delete(input.token);
          player.token = randomUUID();
          sessions.set(player.token, player);
          if (player.connected) detach(player, 'This session moved to another tab.');
          ack({ ok: true, ...attach(socket, player) });
        } else if (action === 'create' || action === 'join') {
          requireAction(!socket.data.player, 'Leave your current room first.');
          const name = typeof input.name === 'string' ? input.name.normalize('NFKC').trim() : '';
          requireAction(name.length >= 1 && name.length <= 20 && !/[\p{C}<>]/u.test(name)
            && AVATARS.includes(input.avatar), 'Enter a guest name and choose an avatar.');
          const character = input.character ?? 'classic';
          requireAction(validCharacter(character), 'Choose a valid Hangman character.');
          if (action === 'create') {
            requireAction(rooms.size < maxRooms, 'The arcade is full. Try again later.');
            const settings = settingsFrom(defaultSettings, { mode: input.mode ?? 'duel' });
            let code;
            do {
              code = Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
            } while (rooms.has(code));
            room = { code, lobbyId: randomUUID(), settings, players: [], touched: time,
              pool: buildWordPool(settings), history: createWordHistory(), actions: windowBudget(180, 10_000) };
            rooms.set(code, room);
          } else {
            requireAction(typeof input.code === 'string' && /^[a-z]{6}$/i.test(input.code), 'Enter a six-letter room code.');
            room = rooms.get(input.code.toUpperCase());
            requireAction(room, JOIN_DENIED);
            maintain(room);
            requireAction(!room.closed && !room.match && room.players.length < (room.settings.mode === 'duel' ? 2 : 6), JOIN_DENIED);
          }
          requireAction(!room.players.some((member) => guestKey(member.name) === guestKey(name)), 'That guest name is already in this room.');
          player = { id: randomUUID(), token: randomUUID(), name, avatar: input.avatar, character, room, ready: false, signals: windowBudget(3, 6000) };
          room.players.push(player);
          room.host ??= player.id;
          sessions.set(player.token, player);
          ack({ ok: true, ...attach(socket, player) });
        } else {
          requireAction(player && !room.closed && socket.data.player === player, 'Join a room first.');
          if (lobbyActions.has(action)) requireAction(input.lobbyId === room.lobbyId, 'That lobby has changed.');
          const host = player.id === room.host;
          const match = room.match;
          const current = match && input.matchId === room.matchId && input.roundId === match.roundId;
          let feedback;
          let precisionCount;
          let streakBonus;
          let protectedMiss;
          let finalAttempt;
          switch (action) {
            case 'leave':
              if (!match) remove(room, player);
              else {
                detach(player);
                player.disconnectedAt = time - GRACE;
                sessions.delete(player.token);
                player.token = null;
              }
              break;
            case 'settings':
              requireAction(host && !match, 'Only the lobby host can change settings.');
              requireAction(record(input.settings) && Object.keys(input.settings).every((key) => settingsKeys.has(key)), 'Invalid settings.');
              {
                const settings = settingsFrom(room.settings, input.settings);
                requireAction(settings.mode !== 'duel' || room.players.length <= 2, '1V1 supports two players.');
                let customPack = room.customPack;
                if (input.customPack !== undefined) {
                  if (input.customPack === null) customPack = null;
                  else {
                    requireAction(record(input.customPack) && typeof input.customPack.mix === 'boolean', 'Invalid word pack settings.');
                    let pool;
                    try {
                      pool = input.customPack.keep === true ? room.customPack : validatePack(input.customPack);
                    } catch (error) {
                      throw new ActionError(error.message);
                    }
                    requireAction(pool, 'No room pack to keep.');
                    customPack = { name: pool.name, words: pool.words, mix: input.customPack.mix };
                  }
                }
                const pool = buildWordPool(settings, customPack);
                requireAction(!requiresHeadStartWords(settings) || pool.words.every(supportsHeadStart),
                  'Head Start requires every eligible answer to use at least two different letters.');
                if (JSON.stringify([room.settings, room.customPack]) !== JSON.stringify([settings, customPack])) {
                  room.customPack = customPack;
                  room.settings = settings;
                  room.pool = pool;
                  for (const member of room.players) {
                    member.ready = false;
                    member.loadout = (member.loadout ?? []).filter((type) => settings.powerTypes.includes(type))
                      .slice(0, settings.powerLimit);
                  }
                }
              }
              break;
            case 'ready':
              requireAction(!match && typeof input.ready === 'boolean', 'Ready is only available in the lobby.');
              if (input.ready) {
                const selected = Object.hasOwn(input, 'loadout') ? input.loadout : [];
                requireAction(validOptions(selected, room.settings.powerTypes, room.settings.powerLimit), 'Invalid power-up loadout.');
                player.loadout = [...selected];
              }
              player.ready = input.ready;
              break;
            case 'character':
              requireAction(!match && validCharacter(input.character), 'Choose a valid lobby character.');
              player.character = input.character;
              break;
            case 'kick': {
              requireAction(host && !match && input.target !== player.id, 'Only the lobby host can remove other players.');
              const target = room.players.find(({ id }) => id === input.target);
              requireAction(target, 'Player not found.');
              remove(room, target, 'The host removed you from the room.');
              break;
            }
            case 'start':
              requireAction(host && !match, 'Only the lobby host can start a match.');
              start(room);
              break;
            case 'word':
              requireAction(current, 'That round is closed.');
              match.setWord(player.id, input.entry, time);
              break;
            case 'guess':
              requireAction(current, 'That round is closed.');
              {
                const result = match.guess(player.id, input, time);
                if (typeof result === 'string') feedback = result;
                else ({ feedback, precisionCount, streakBonus, protectedMiss, finalAttempt } = result);
              }
              break;
            case 'signal':
              requireAction(current && match.canSignal(player.id, time), 'Reactions are unavailable while you know the answer.');
              requireAction(typeof input.value === 'string' && input.value.length <= 10 && signalLabel(input.kind, input.value), 'Choose a preset reaction or message.');
              if (!player.signals.take(time)) return ack({ ok: false, error: 'Too many reactions. Try again shortly.' });
              for (const member of room.players) {
                if (member.connected && member.socket.conn.writeBuffer.length < 64) member.socket.emit('room:signal', {
                  id: player.id, kind: input.kind, value: input.value, matchId: room.matchId, roundId: match.roundId,
                });
              }
              break;
            case 'predict':
              requireAction(current, 'That round is closed.');
              match.predict(player.id, input.target, time);
              break;
            case 'power':
              requireAction(current, 'That round is closed.');
              match.activatePower(player.id, input, time);
              feedback = 'power-used';
              break;
            case 'next':
              requireAction(host && current && match.phase === 'results', 'Only the host can advance.');
              match.next();
              break;
            case 'rematch':
              requireAction(host && current && match.phase === 'final', 'Only the host can restart a completed match.');
              if (room.settings.powerLimit) lobby(room);
              else start(room);
              break;
            case 'lobby':
              requireAction(host && current && match.phase === 'final', 'Only the host can return everyone to the lobby.');
              lobby(room);
              break;
            default:
              throw new ActionError('Unknown action.');
          }
          if (action !== 'signal' && !['repeat', 'unavailable', 'ended'].includes(feedback)) room.dirty = true;
          ack({ ok: true, feedback, precisionCount, streakBonus, protectedMiss, finalAttempt });
        }
        room.touched = time;
        maintain(room);
        if (!room.closed && room.dirty) publish(room);
      } catch (error) {
        if (!(error instanceof ActionError)) onInternalError();
        invalid.take(time);
        ack({ ok: false, error: error instanceof ActionError ? error.message : 'Unable to process that action.' });
      }
    });

    socket.on('disconnect', () => {
      const player = socket.data.player;
      if (!player) return;
      detach(player);
      player.room.dirty = true;
      maintain(player.room);
      if (!player.room.closed) publish(player.room);
    });
  });

  const interval = setInterval(() => {
    const time = now();
    if (time >= nextSweep) {
      nextSweep = time + 10_000;
      addressLimits.prune(time);
      for (const socket of io.sockets.sockets.values()) {
        if (!socket.data.player && time - socket.data.unjoinedSince >= UNJOINED_IDLE) socket.disconnect(true);
      }
    }
    for (const room of rooms.values()) {
      maintain(room);
      if (!room.closed && room.dirty) publish(room);
    }
  }, tickMs);
  interval.unref();
  return () => {
    clearInterval(interval);
    sessions.clear();
    rooms.clear();
    addressLimits.clear();
  };
}
