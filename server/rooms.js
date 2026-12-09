import { validCharacter } from '../src/characters.js';
import { validatePack } from '../src/packs.js';
import { randomInt, randomUUID } from 'node:crypto';
import { CATEGORIES, DIFFICULTIES } from '../src/words.js';
import { AVATARS, MODES, ROUND_COUNTS, TIMER_OPTIONS, LIFE_OPTIONS } from '../src/online-options.js';
import { GRACE, Match, requireAction } from './match.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const IDLE = 30 * 60_000;
const MAX_ROOMS = 500;
const defaultSettings = { mode: 'duel', category: CATEGORIES[0], difficulty: 'Medium',
  lives: 6, seconds: 0, rounds: 3, source: 'computer', hints: true };

function settingsFrom(current, input) {
  const { mode, category, difficulty, lives, seconds, rounds, source, hints } = { ...current, ...input };
  requireAction(Object.hasOwn(MODES, mode) && CATEGORIES.includes(category) && DIFFICULTIES.includes(difficulty)
    && LIFE_OPTIONS.includes(lives) && TIMER_OPTIONS.includes(seconds) && ROUND_COUNTS.includes(rounds)
    && ['computer', 'players'].includes(source) && typeof hints === 'boolean', 'Invalid room settings.');
  return { mode, category, difficulty, lives, seconds, rounds, source, hints };
}

export function registerRooms(io, { now = Date.now, tickMs = 250 } = {}) {
  const rooms = new Map();
  const sessions = new Map();

  function publish(room) {
    const players = room.players.map(({ id, name, avatar, character, connected, ready }) => ({ id, name, avatar, character, connected, ready }));
    for (const player of room.players) {
      if (!player.connected) continue;
      const view = {
        code: room.code, self: player.id, host: room.host, settings: room.settings, players,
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
    if (player.socket) player.socket.data.player = null;
    player.socket = null;
    player.connected = false;
    player.disconnectedAt = now();
  }

  function remove(room, player, reason) {
    detach(player, reason);
    sessions.delete(player.token);
    room.players = room.players.filter((item) => item !== player);
  }

  function close(room, reason) {
    for (const player of [...room.players]) remove(room, player, reason);
    rooms.delete(room.code);
  }

  function maintain(room) {
    const time = now();
    if (room.closed) return;
    if (!room.match) {
      for (const player of [...room.players]) {
        if (!player.connected && time - player.disconnectedAt >= GRACE) remove(room, player);
      }
    }
    if (!room.players.length || time - room.touched >= IDLE ||
        room.players.every((player) => !player.connected && time - player.disconnectedAt >= GRACE)) {
      room.closed = true;
      close(room, 'Room expired.');
      return;
    }
    if (!room.players.some((player) => player.id === room.host && player.connected)) {
      room.host = room.players.find((player) => player.connected)?.id ?? null;
    }
    room.match?.tick();
    if (room.match?.previous) room.previous = room.match.previous;
  }

  function attach(socket, player) {
    player.connected = true;
    player.socket = socket;
    player.signature = null;
    socket.data.player = player;
    return { token: player.token };
  }

  function start(room) {
    const maximum = room.settings.mode === 'duel' ? 2 : 6;
    requireAction(room.players.length >= 2 && room.players.length <= maximum, 'Set the correct player count for this mode.');
    requireAction(room.players.every((player) => player.connected && player.ready), 'All players must be connected and ready.');
    room.matchId = randomUUID();
    room.match = new Match(room.settings, room.players, now, room.customPack, room.previous);
  }

  function lobby(room) {
    room.match = null;
    for (const player of [...room.players]) {
      if (!player.connected) remove(room, player);
      else player.ready = false;
    }
  }

  io.on('connection', (socket) => {
    let budget = 40;
    let windowStart = now();
    socket.on('room:action', (input, ack) => {
      if (typeof ack !== 'function') return;
      try {
        const time = now();
        if (time - windowStart >= 1000) {
          budget = 40;
          windowStart = time;
        }
        requireAction(budget-- > 0, 'Too many actions. Try again shortly.');
        requireAction(input && typeof input === 'object' && !Array.isArray(input), 'Invalid action.');
        const { action } = input;
        let player = socket.data.player;
        let room = player?.room;
        if (room) maintain(room);
        if (action === 'resume') {
          requireAction(!socket.data.player, 'Already in a room.');
          requireAction(typeof input.token === 'string' && input.token.length === 36, 'Session expired.');
          player = sessions.get(input.token);
          requireAction(player && (player.connected || time - player.disconnectedAt < GRACE), 'Session expired.');
          room = player.room;
          maintain(room);
          requireAction(!room.closed && sessions.has(input.token), 'Session expired.');
          if (player.connected) detach(player, 'This session moved to another tab.');
          ack({ ok: true, ...attach(socket, player) });
        } else if (action === 'create' || action === 'join') {
          requireAction(!socket.data.player, 'Leave your current room first.');
          const name = typeof input.name === 'string' ? input.name.trim() : '';
          requireAction(name.length >= 1 && name.length <= 20 && !/[\u0000-\u001f\u007f]/.test(name)
            && AVATARS.includes(input.avatar), 'Enter a guest name and choose an avatar.');
          const character = input.character ?? 'classic';
          requireAction(validCharacter(character), 'Choose a valid Hangman character.');
          if (action === 'create') {
            requireAction(rooms.size < MAX_ROOMS, 'The arcade is full. Try again later.');
            const settings = settingsFrom(defaultSettings, { mode: input.mode ?? 'duel' });
            let code;
            do {
              code = Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
            } while (rooms.has(code));
            room = { code, settings, players: [], touched: time };
            rooms.set(code, room);
          } else {
            requireAction(typeof input.code === 'string' && /^[a-z]{6}$/i.test(input.code), 'Enter a six-letter room code.');
            room = rooms.get(input.code.toUpperCase());
            requireAction(room, 'Room not found.');
            maintain(room);
            requireAction(!room.closed && !room.match, 'Room unavailable or match already started.');
            requireAction(room.players.length < (room.settings.mode === 'duel' ? 2 : 6), 'Room is full.');
          }
          player = { id: randomUUID(), token: randomUUID(), name, avatar: input.avatar, character, room, ready: false };
          room.players.push(player);
          room.host ??= player.id;
          sessions.set(player.token, player);
          ack({ ok: true, ...attach(socket, player) });
        } else {
          requireAction(player && !room.closed && socket.data.player === player, 'Join a room first.');
          const host = player.id === room.host;
          const match = room.match;
          const current = match && input.matchId === room.matchId && input.roundId === match.roundId;
          let feedback;
          switch (action) {
            case 'leave':
              if (!match) remove(room, player);
              else {
                detach(player);
                player.disconnectedAt = time - GRACE;
                sessions.delete(player.token);
              }
              break;
            case 'settings':
              requireAction(host && !match, 'Only the lobby host can change settings.');
              requireAction(input.settings && typeof input.settings === 'object' && !Array.isArray(input.settings), 'Invalid settings.');
              {
                const settings = settingsFrom(room.settings, input.settings);
                requireAction(settings.mode !== 'duel' || room.players.length <= 2, '1V1 supports two players.');
                let customPack = room.customPack;
                if (input.customPack !== undefined) {
                  if (input.customPack === null) customPack = null;
                  else {
                    requireAction(typeof input.customPack.mix === 'boolean', 'Invalid word pack settings.');
                    const pool = input.customPack.keep === true ? room.customPack : validatePack(input.customPack);
                    requireAction(pool, 'No room pack to keep.');
                    customPack = { name: pool.name, words: pool.words, mix: input.customPack.mix };
                  }
                }
                if (JSON.stringify([room.settings, room.customPack]) !== JSON.stringify([settings, customPack])) {
                  room.customPack = customPack;
                  room.settings = settings;
                  for (const member of room.players) member.ready = false;
                }
              }
              break;
            case 'ready':
              requireAction(!match && typeof input.ready === 'boolean', 'Ready is only available in the lobby.');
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
              match.setWord(player.id, input.value);
              break;
            case 'guess':
              requireAction(current, 'That round is closed.');
              feedback = match.guess(player.id, input);
              break;
            case 'next':
              requireAction(host && current && match.phase === 'results', 'Only the host can advance.');
              match.next();
              break;
            case 'rematch':
              requireAction(host && current && match.phase === 'final', 'Only the host can restart a completed match.');
              start(room);
              break;
            case 'lobby':
              requireAction(host && current && match.phase === 'final', 'Only the host can return everyone to the lobby.');
              lobby(room);
              break;
            default:
              throw new Error('Unknown action.');
          }
          ack({ ok: true, feedback });
        }
        room.touched = time;
        maintain(room);
        if (!room.closed) publish(room);
      } catch (error) {
        ack({ ok: false, error: error.message });
      }
    });

    socket.on('disconnect', () => {
      const player = socket.data.player;
      if (!player) return;
      detach(player);
      maintain(player.room);
      if (!player.room.closed) publish(player.room);
    });
  });

  const interval = setInterval(() => {
    for (const room of rooms.values()) {
      maintain(room);
      if (!room.closed) publish(room);
    }
  }, tickMs);
  interval.unref();
  return () => clearInterval(interval);
}
