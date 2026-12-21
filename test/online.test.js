import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { io as connect } from 'socket.io-client';
import { createArcade } from '../server/index.js';
import { dictionaryEntries } from '../src/clues.js';
import { independentScore } from '../server/match.js';
import { WORD_PACKS } from '../src/words.js';

const submittedWords = {
  'Secret Alpha': 'I go first in a hidden sequence.',
  'Private Beta': 'I follow the first trial while the doors are still shut.',
  Cocoa: 'I begin in a pod and end up warming cold hands.',
  Banana: 'I travel in a bunch and wear a peel with its own handle.',
  Apple: 'I wear a thin jacket and hide a tiny star at my center.',
  Lantern: 'Carry me through the dark and I make a little island of light.',
};
const playerWord = (answer) => ({ entry: { answer, category: 'General English', riddle: submittedWords[answer] } });

async function arcade(t, options = {}) {
  let time = 10_000;
  const { http, close } = await createArcade({ roomOptions: { now: () => time, tickMs: 10, ...options } });
  http.listen(0, '127.0.0.1');
  await once(http, 'listening');
  const url = `http://127.0.0.1:${http.address().port}`;
  const clients = [];
  t.after(async () => {
    for (const socket of clients) socket.disconnect();
    await close();
  });
  let count = 0;

  async function client() {
    let sequence = 0;
    const socket = connect(url, { forceNew: true, reconnection: false });
    clients.push(socket);
    const player = {
      socket,
      send(action, extra = {}) {
        const { matchId, roundId, turnVersion } = this.state?.match ?? {};
        return socket.timeout(1000).emitWithAck('room:action', { action, sequence: ++sequence, lobbyId: this.state?.lobbyId, matchId, roundId, turnVersion, ...extra });
      },
      async ok(action, extra) {
        const result = await this.send(action, extra);
        assert.equal(result.ok, true, result.error);
        return result;
      },
      async reject(action, extra, expected) {
        const response = await this.send(action, extra);
        assert.equal(response.ok, false);
        assert.match(response.error, expected);
      },
      async until(check) {
        if (this.state && check(this.state)) return this.state;
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            socket.off('room:state', update);
            reject(new Error(`Missing room update in phase ${this.state?.match?.phase ?? 'lobby'}`));
          }, 1500);
          function update(state) {
            if (!check(state)) return;
            clearTimeout(timer);
            socket.off('room:state', update);
            resolve(state);
          }
          socket.on('room:state', update);
        });
      },
    };
    socket.on('room:state', (state) => { player.state = state; });
    await once(socket, 'connect');
    return player;
  }

  async function member(action, extras) {
    const player = await client();
    const response = await player.ok(action, { name: `Guest ${++count}`, avatar: 'ghost', ...extras });
    player.token = response.token;
    await player.until(() => true);
    return player;
  }

  async function room(mode, number = 2) {
    const host = await member('create', { mode });
    const { code } = host.state;
    const players = [host];
    for (let index = 1; index < number; index++) players.push(await member('join', { code }));
    await host.until((state) => state.players.length === number);
    return players;
  }

  async function setup(players, settings, { holdReading = false, loadouts } = {}) {
    const [host] = players;
    await host.ok('settings', { settings });
    await Promise.all(players.map((player, index) => player.ok('ready', {
      ready: true, ...(loadouts ? { loadout: loadouts[index] } : {}),
    })));
    await host.until((state) => state.players.every(({ ready }) => ready));
    await host.ok('start');
    await Promise.all(players.map((player) => player.until(({ match }) => match?.phase === 'words' || match?.phase === 'reading')));
    if (!holdReading && host.state.match.phase === 'reading') await finishReading(players);
  }

  async function finishReading(players) {
    const states = await Promise.all(players.map((player) => player.until(({ match }) => match?.phase === 'reading')));
    time = states[0].match.deadline;
    await Promise.all(players.map((player) => player.until(({ match }) => match?.phase === 'play')));
  }
  return { room, client, setup, finishReading, advance: (ms) => { time += ms; }, url };
}

test('room limits, private invitations, validated host settings, and removal', async (t) => {
  const { room, client, url } = await arcade(t);
  assert.deepEqual(await (await fetch(`${url}/health`)).json(), { ok: true });
  const [host, guest, ...others] = await room('shared', 6);
  assert.match(host.state.code, /^[A-Z]{6}$/);
  assert(!JSON.stringify(host.state).includes(guest.token));
  const outside = await client();
  const details = { code: host.state.code, name: 'Extra', avatar: 'bat' };
  await outside.reject('join', details, /could not join/i);
  await outside.reject('start', {}, /join/i);
  await guest.reject('settings', { settings: { lives: 4 } }, /host/i);
  await host.reject('settings', { settings: { lives: 3 } }, /invalid/i);
  await host.reject('settings', { settings: { mode: 'duel' } }, /two/i);
  await host.reject('start', {}, /ready/i);
  const target = others[0].state.self;
  await host.ok('kick', { target });
  await host.until(({ players }) => !players.some(({ id }) => id === target));
  await outside.ok('join', details);
});

test('1v1 private player submissions, synchronized rounds, scoring, and rematches', async (t) => {
  const { room, setup, advance, finishReading } = await arcade(t);
  const players = await room('duel');
  const [host, guest] = players;
  await setup(players, { rounds: 3, source: 'players', lives: 4, seconds: 30 });
  await host.ok('word', playerWord('Secret Alpha'));
  await host.reject('word', { value: 'Replacement' }, /cannot/i);
  await guest.until(({ match }) => match.submitted.length === 1);
  assert(!JSON.stringify(guest.state).includes('Secret Alpha'));
  await guest.ok('word', playerWord('Private Beta'));
  await finishReading(players);
  assert.equal(host.state.match.deadline, guest.state.match.deadline);
  for (const player of players) {
    const serialized = JSON.stringify(player.state);
    assert(!serialized.includes('Secret Alpha') && !serialized.includes('Private Beta'));
    assert(!Object.hasOwn(player.state.match, 'answer'));
  }
  const guess = (player, kind, value) => player.ok('guess', { kind, value });
  assert.equal((await guess(host, 'word', 'wrong')).feedback, 'incorrect');
  assert.equal((await guess(host, 'word', 'wrong!')).feedback, 'repeat');
  assert.equal((await guess(host, 'hint')).feedback, 'hint');
  assert.equal((await guess(host, 'hint')).feedback, 'unavailable');
  advance(3000);
  await guess(host, 'word', 'Private Beta');
  await host.until(({ match }) => !match.canGuess);
  assert(!JSON.stringify(host.state).includes('Private Beta'));
  advance(27_000);
  const { match } = await host.until(({ match }) => match.phase === 'results');
  assert.equal(match.report[0].id, host.state.self);
  assert.equal(match.report[0].points, 760);
  assert.equal(match.report[1].outcome, 'timeout');
  await guest.until(({ match }) => match.phase === 'results');
  await guest.reject('next', {}, /host/i);
  await host.ok('next');
  for (const number of [2, 3]) {
    await Promise.all(players.map((p) => p.until(({ match }) => match.number === number && match.phase === 'words')));
    advance(60_000);
    await finishReading(players);
    advance(30_000);
    await host.until(({ match }) => ['results', 'final'].includes(match.phase));
    await host.ok(number === 3 ? 'rematch' : 'next');
  }
  await host.until(({ match: next }) => next.matchId !== match.matchId && next.number === 1);
  await host.reject('guess', { matchId: match.matchId, kind: 'letter', value: 'A' }, /closed/i);
});

test('independent party players share an answer and keep guesses and progress private', async (t) => {
  const { room, setup, advance, finishReading } = await arcade(t);
  const players = await room('independent', 3);
  const [setter, first, second] = players;
  await setup(players, { source: 'players', rounds: 1, hints: false });
  await setter.ok('word', playerWord('Cocoa'));
  await finishReading(players);
  assert.equal(setter.state.match.spectator, true);
  await setter.reject('guess', { kind: 'word', value: 'Cocoa' }, /spectating/i);
  await first.reject('guess', { kind: 'hint' }, /disabled/i);
  await first.ok('guess', { kind: 'letter', value: 'C' });
  await first.until(({ match }) => match.tiles[0] === 'C');
  assert.deepEqual(second.state.match.tiles, Array(5).fill(null));
  advance(1000);
  await first.ok('guess', { kind: 'word', value: 'Cocoa' });
  advance(1000);
  await second.ok('guess', { kind: 'word', value: 'Cocoa' });
  const { match } = await setter.until(({ match }) => match.phase === 'final');
  assert.deepEqual(match.report.map(({ id }) => id), [first.state.self, second.state.self]);
  await setter.ok('lobby');
  await setter.until(({ match: current }) => current === null);
});

test('shared-board race awards one reveal for simultaneous guesses and rejects repeat misses', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const players = await room('shared', 3);
  const [setter, first, second] = players;
  await setup(players, { source: 'players', rounds: 1, lives: 4 });
  await setter.ok('word', playerWord('Banana'));
  await finishReading(players);
  const move = (player, kind, value) => player.ok('guess', { kind, value });
  const outcomes = await Promise.all([move(first, 'letter', 'A'), move(second, 'letter', 'A')]);
  assert.deepEqual(outcomes.map(({ feedback }) => feedback).sort(), ['correct', 'repeat']);
  await first.until(({ match }) => match.tiles[1] === 'A');
  assert.equal(first.state.match.tiles.filter((letter) => letter === 'A').length, 3);
  assert.equal((await move(second, 'word', 'wrong')).feedback, 'incorrect');
  assert.equal((await move(second, 'word', 'Wrong!!')).feedback, 'repeat');
  await move(first, 'hint');
  assert.equal((await move(first, 'hint')).feedback, 'unavailable');
  await move(second, 'word', 'Banana');
  const { match } = await setter.until(({ match }) => match.phase === 'final');
  assert.equal(match.report.reduce((sum, row) => sum + row.points, 0), 500);
  assert(match.report.every(({ remainingLives }) => remainingLives === 3));
});

test('turn deadlines, reconnect, host migration, and stale turns are enforced', async (t) => {
  const { room, setup, advance, client } = await arcade(t);
  const players = await room('turn', 3);
  const [host, guest, third] = players;
  await setup(players, { source: 'computer', rounds: 1, lives: 4 });
  const { turnVersion } = host.state.match;
  await guest.reject('guess', { kind: 'letter', value: 'E' }, /turn/i);
  advance(15_000);
  await guest.until(({ match }) => match.turn === guest.state.self);
  assert.equal(guest.state.match.progress[0].lives, 3);
  await guest.reject('guess', { kind: 'letter', value: 'E', turnVersion }, /turn/i);
  guest.socket.disconnect();
  await third.until(({ match }) => match.turn === third.state.self);
  host.socket.disconnect();
  await third.until((state) => state.host === state.self);
  const reconnected = await client();
  await reconnected.ok('resume', { token: host.token });
  await reconnected.until(({ self }) => self === host.state.self);
  assert.equal(reconnected.state.host, third.state.self);
  assert.equal(reconnected.state.match.progress[0].lives, 3);
  await third.ok('guess', { kind: 'hint' });
  await reconnected.until(({ match }) => match.turn === reconnected.state.self);
  await reconnected.reject('guess', { kind: 'letter', value: 'Q', roundId: 777 }, /closed/i);
});

test('abandoned rooms expire, and timed shared rounds preserve equal ranks', async (t) => {
  const { room, client, advance, setup } = await arcade(t);
  const players = await room('shared');
  const [host, guest] = players;
  const { code } = host.state;
  await setup(players, { rounds: 1, seconds: 30 });
  advance(30_000);
  const { match } = await guest.until(({ match }) => match.phase === 'final');
  assert.deepEqual(match.report.map(({ rank, outcome }) => [rank, outcome]), [[1, 'timeout'], [1, 'timeout']]);
  host.socket.disconnect();
  guest.socket.disconnect();
  advance(30 * 60_000);
  const outsider = await client();
  await outsider.reject('join', { code, name: 'Late guest', avatar: 'cat' }, /could not join/i);
  await outsider.reject('resume', { token: host.token }, /expired/i);
});

test('independent score caps at 1000 and uses a 90-second untimed speed window', () => {
  const stats = { outcome: 'won', remainingLives: 6, accuracy: 100, elapsed: 0 };
  assert.equal(independentScore(stats, { lives: 6, seconds: 0 }), 1000);
  assert.equal(independentScore({ ...stats, elapsed: 45 }, { lives: 6, seconds: 0 }), 925);
  assert.equal(independentScore({ ...stats, elapsed: 90 }, { lives: 6, seconds: 0 }), 850);
});

test('only hosts upload valid room word packs and clients see metadata until results', async (t) => {
  const { room, setup, advance, finishReading } = await arcade(t);
  const players = await room('duel');
  const [host, guest] = players;
  const customPack = { name: 'Arcade pack', words: ['Purple Quasar', 'Vivid Galaxy'], mix: false };
  await guest.reject('settings', { settings: {}, customPack }, /host/i);
  await host.reject('settings', { settings: {}, customPack: { ...customPack, words: Array(81).fill('Excess') } }, /2–80/);
  await host.reject('settings', { settings: {}, customPack: { ...customPack, words: ['Repeat', 'Re-peat'] } }, /duplicates/);
  await host.ok('settings', { settings: {}, customPack });
  await guest.until(({ customPack: info }) => info?.count === 2);
  await setup(players, { rounds: 3, seconds: 30 });
  for (const player of players) {
    assert.deepEqual(player.state.customPack, { name: 'Arcade pack', count: 2, mix: false });
    for (const secret of customPack.words) assert(!JSON.stringify(player.state).includes(secret));
  }
  advance(30_000);
  const first = await host.until(({ match }) => match.phase === 'results');
  assert(customPack.words.includes(first.match.report[0].answer));
  await host.ok('next');
  await finishReading(players);
  advance(30_000);
  const second = await host.until(({ match }) => match.phase === 'results');
  assert.notEqual(second.match.report[0].answer, first.match.report[0].answer);
});

test('Hangman character selection is validated, visible to peers, and restored on resume', async (t) => {
  const { room, client } = await arcade(t);
  const [host, guest] = await room('duel');
  await guest.reject('character', { character: 'unknown' }, /valid/i);
  await guest.ok('character', { character: 'wizard' });
  await host.until(({ players }) => players.some((player) => player.id === guest.state.self && player.character === 'wizard'));
  assert.equal(host.state.players.find(({ id }) => id === guest.state.self).avatar, 'ghost');
  guest.socket.disconnect();
  await host.until(({ players }) => players.some((player) => player.id === guest.state.self && !player.connected));
  const resumed = await client();
  await resumed.ok('resume', { token: guest.token });
  await resumed.until(({ players }) => players.some((player) => player.id === guest.state.self && player.character === 'wizard'));
});

test('six players can complete a shared race on a private pack and rematch without an immediate repeat', async (t) => {
  const { room, setup, advance, finishReading } = await arcade(t);
  const players = await room('shared', 6);
  const [host, guest] = players;
  const words = ['Cocoa', 'Booth'];
  await host.ok('settings', { settings: {}, customPack: { name: 'Two options', words, mix: false } });
  await setup(players, { rounds: 1, lives: 10, seconds: 30 });
  const wrong = await guest.ok('guess', { kind: 'letter', value: 'Z' });
  assert.equal(wrong.feedback, 'incorrect');
  await guest.until(({ match, self }) => match.progress.find(({ id }) => id === self).lives === 9);
  await guest.ok('guess', { kind: 'word', value: words[0] });
  if (guest.state.match.phase === 'play') {
    const reply = await guest.send('guess', { kind: 'word', value: words[1] });
    assert(reply.ok || /closed/.test(reply.error));
  }
  const { match } = await guest.until(({ match }) => match.phase === 'final');
  assert.equal(match.report.length, 6);
  assert.equal(match.totals[0].id, guest.state.self);
  assert.equal(match.totals[0].points, 300 + 100 * new Set(match.report[0].answer.toUpperCase()).size);
  assert.equal(match.performance.correct, 1);
  assert.equal(match.performance.attempts, match.report[0].answer === words[0] ? 2 : 3);
  await host.until(({ match }) => match.phase === 'final');
  const rematchRequests = await Promise.all([host.send('rematch'), host.send('rematch')]);
  assert.equal(rematchRequests.filter(({ ok }) => ok).length, 1);
  await finishReading(players);
  assert.notEqual(host.state.match.matchId, match.matchId);
  advance(30_000);
  const next = await host.until(({ match }) => match.phase === 'final');
  assert.notEqual(next.match.report[0].answer, match.report[0].answer);
});

test('session transfer rotates credentials, disables the old socket, and never broadcasts tokens', async (t) => {
  const { room, client } = await arcade(t);
  const [host, guest] = await room('duel');
  const replacement = await client();
  const oldClosed = once(host.socket, 'room:closed');
  const { token } = await replacement.ok('resume', { token: host.token });
  await oldClosed;
  await replacement.until((state) => state.self === host.state.self);
  assert.notEqual(token, host.token);
  assert.equal(replacement.state.host, host.state.self);
  assert(!JSON.stringify(replacement.state).includes(token));
  await host.reject('resume', { token: host.token }, /expired/i);
  await host.reject('kick', { target: guest.state.self }, /join/i);
});

test('isolated rooms reject foreign player IDs, duplicate names, and repeated action sequences', async (t) => {
  const { room, client } = await arcade(t);
  const [host, guest] = await room('duel');
  const [otherHost] = await room('shared');
  await otherHost.reject('kick', { target: guest.state.self }, /not found/i);
  assert.equal(otherHost.state.players.some(({ id }) => id === guest.state.self), false);
  const outside = await client();
  await outside.reject('join', { code: otherHost.state.code, name: otherHost.state.players[0].name.toLowerCase(), avatar: 'bat' }, /already/i);
  await host.ok('ready', { ready: true, sequence: 20 });
  await host.reject('ready', { ready: false, sequence: 20 }, /already handled/i);
  await host.reject('settings', { settings: { unknown: 1 }, sequence: 21 }, /invalid/i);
  await host.until((state) => state.players.find(({ id }) => id === state.self).ready);
});

test('malformed actions return bounded errors and socket handshakes verify browser origin', async (t) => {
  const { url, client } = await arcade(t);
  const { socket } = await client();
  for (const input of [null, [], { action: 10 }, { action: 'create', sequence: -1 }]) {
    const response = await socket.timeout(1000).emitWithAck('room:action', input);
    assert.equal(response.ok, false);
    assert.equal(typeof response.error, 'string');
    assert(response.error.length < 100);
  }
  const endpoint = `${url}/socket.io/?EIO=4&transport=polling`;
  assert.equal((await fetch(endpoint, { headers: { Origin: url } })).status, 200);
  assert.equal((await fetch(endpoint, { headers: { Origin: 'https://other.example' } })).status, 400);
  assert.equal((await fetch(endpoint, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 400);
  const response = await fetch(`${url}/health`);
  assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(response.headers.get('referrer-policy'), 'same-origin');
});

test('room capacity and invalid-action budgets recover without replacing sockets', async (t) => {
  const { client, room, advance } = await arcade(t, { maxRooms: 1 });
  const [host] = await room('shared', 1);
  const guest = await client();
  const profile = { name: 'Next guest', avatar: 'robot' };
  await guest.reject('create', profile, /arcade is full/i);
  for (let i = 0; i < 9; i++) await guest.reject('unknown', {}, /join/i);
  await guest.reject('join', { ...profile, code: host.state.code }, /too many actions/i);
  advance(10_000);
  await guest.ok('join', { ...profile, code: host.state.code });
});

test('active matches revoke expired reconnect sessions and idle sockets close', async (t) => {
  const { client, room, setup, advance } = await arcade(t);
  const [host, guest] = await room('duel');
  await setup([host, guest], { rounds: 1 });
  const idle = await client();
  const idleClosed = once(idle.socket, 'disconnect');
  guest.socket.disconnect();
  await host.until(({ players }) => players.some(({ id, connected }) => id === guest.state.self && !connected));
  advance(121_000);
  await idleClosed;
  const replacement = await client();
  await replacement.reject('resume', { token: guest.token }, /expired/i);
  assert(host.socket.connected);
});

test('simultaneous final words award one completion and a reconnect preserves final results', async (t) => {
  const { room, setup, client, finishReading } = await arcade(t);
  const players = await room('shared', 3);
  const [host, first, second] = players;
  await setup(players, { source: 'players', rounds: 1 });
  await host.ok('word', playerWord('Cocoa'));
  await finishReading(players);
  const answers = await Promise.all([first, second].map((player) => player.send('guess', { kind: 'word', value: 'Cocoa' })));
  assert.equal(answers.filter(({ ok }) => ok).length, 1);
  const { match } = await host.until(({ match }) => match.phase === 'final');
  assert.equal(match.totals.reduce((total, player) => total + player.points, 0), 600);
  host.socket.disconnect();
  await first.until((state) => state.host === state.self);
  const restored = await client();
  await restored.ok('resume', { token: host.token });
  const state = await restored.until(({ match }) => match.phase === 'final');
  assert.deepEqual(state.match.totals, match.totals);
});

test('a guess at the deadline cannot score even when its payload suggests an earlier time', async (t) => {
  const { room, setup, advance } = await arcade(t);
  const [host, guest] = await room('shared');
  await host.ok('settings', { settings: {}, customPack: { name: 'Test pack', words: ['Cocoa', 'Booth'], mix: false } });
  await setup([host, guest], { rounds: 1, seconds: 30 });
  advance(30_000);
  await guest.reject('guess', { kind: 'word', value: 'Cocoa', clientTime: 0 }, /closed/i);
  const { match } = await host.until(({ match }) => match.phase === 'final');
  assert(match.totals.every(({ points }) => points === 0));
});

test('a departed setter is skipped and simultaneous start requests change state once', async (t) => {
  const { room, advance, finishReading } = await arcade(t);
  const players = await room('turn', 3);
  const [host, first, second] = players;
  await host.ok('settings', { settings: { source: 'players', seconds: 30, rounds: 1 } });
  await Promise.all(players.map((player) => player.ok('ready', { ready: true })));
  await host.until(({ players }) => players.every(({ ready }) => ready));
  const starts = await Promise.all([host.send('start'), host.send('start')]);
  assert.equal(starts.filter(({ ok }) => ok).length, 1);
  await host.until(({ match }) => match.phase === 'words');
  await host.ok('leave');
  await first.until(({ match, host, self }) => match.phase === 'reading' && host === self);
  await finishReading([first, second]);
  assert.equal(first.state.match.turn, first.state.self);
  await first.ok('guess', { kind: 'hint' });
  await second.until(({ match }) => match.turn === second.state.self);
  await first.reject('guess', { kind: 'hint' }, /turn/i);
  advance(30_000);
  await first.until(({ match }) => match.phase === 'final');
  await first.reject('rematch', {}, /connected and ready/i);
  await first.ok('lobby');
  await first.until(({ match, players }) => match === null && players.length === 2);
});

test('all players losing their lives finishes a shared round instead of leaving spectators stuck', async (t) => {
  const { room, setup } = await arcade(t);
  const [host, guest] = await room('shared');
  await host.ok('settings', { settings: {}, customPack: { name: 'Test pack', words: ['Cocoa', 'Booth'], mix: false } });
  await setup([host, guest], { rounds: 1, lives: 4 });
  for (const player of [host, guest]) {
    for (const value of 'JKLM') await player.ok('guess', { kind: 'letter', value });
  }
  const { match } = await guest.until(({ match }) => match.phase === 'final');
  assert(match.report.every(({ outcome, remainingLives }) => outcome === 'eliminated' && remainingLives === 0));
  assert(match.totals.every(({ rank }) => rank === 1));
});

test('the safety deadline completes untimed online rounds', async (t) => {
  const { room, setup, advance } = await arcade(t);
  const players = await room('duel');
  await setup(players, { rounds: 1, seconds: 0 });
  assert.equal(players[0].state.match.deadline, null);
  advance(15 * 60_000);
  const { match } = await players[0].until(({ match }) => match.phase === 'final');
  assert(match.report.every(({ outcome }) => outcome === 'timeout'));
});

test('oversized application packets are rejected by the socket transport', async (t) => {
  const { url } = await arcade(t);
  const socket = connect(url, { transports: ['websocket'], reconnection: false, forceNew: true });
  t.after(() => socket.disconnect());
  await once(socket, 'connect', { signal: AbortSignal.timeout(2000) });
  const disconnected = once(socket, 'disconnect', { signal: AbortSignal.timeout(2000) });
  socket.emit('room:action', { action: 'create', sequence: 1, name: 'Z'.repeat(17 * 1024), avatar: 'ghost' });
  await disconnected;
  assert.equal(socket.connected, false);
});


for (const mode of ['duel', 'independent', 'turn', 'shared']) {
  test(`${mode} gates guesses and gives every player the full synchronized round timer`, async (t) => {
    const { room, setup, advance } = await arcade(t);
    const players = await room(mode);
    const [host, guest] = players;
    await host.reject('settings', { settings: { readingSeconds: 4 } }, /invalid/i);
    await host.reject('settings', { settings: { readingSeconds: 11 } }, /invalid/i);
    await host.reject('settings', { settings: { clueMode: 'unsupported' } }, /invalid/i);
    const readingSeconds = mode === 'duel' ? 8 : mode === 'shared' ? 10 : 5;
    const clueMode = mode === 'shared' ? 'category' : 'both';
    const settings = { rounds: 3, seconds: 30, clueMode };
    if (mode !== 'duel') settings.readingSeconds = readingSeconds;
    await setup(players, settings, { holdReading: true });
    const { match: reading, serverTime } = host.state;
    assert.equal(reading.deadline - serverTime, readingSeconds * 1000);
    assert.equal(reading.deadline, guest.state.match.deadline);
    assert.deepEqual(reading.clue, guest.state.match.clue);
    assert.equal(reading.clue.category, 'General English');
    if (clueMode === 'category') assert.equal(reading.clue.riddle, null);
    else assert(reading.clue.riddle || reading.clue.missingRiddle);
    assert.equal(reading.canGuess, false);
    assert.equal(reading.hint, false);
    assert(!Object.hasOwn(reading, 'tiles'));

    advance(readingSeconds * 1000 - 1);
    await host.reject('guess', { kind: 'letter', value: 'E' }, /reading countdown/i);
    await guest.reject('guess', { kind: 'word', value: 'Apple' }, /reading countdown/i);
    await host.reject('guess', { kind: 'hint' }, /reading countdown/i);
    advance(1);
    const [first, second] = await Promise.all(players.map((player) => player.until(({ match }) => match.phase === 'play')));
    assert.equal(first.match.deadline, second.match.deadline);
    assert.equal(first.match.startedAt, reading.deadline);
    assert.equal(first.match.deadline - first.match.startedAt, 30_000);
    assert.deepEqual(first.match.clue, reading.clue);
    assert(first.match.progress.every(({ lives, points }) => lives === 6 && points === 0));
    assert.equal(first.match.hint, true);
    if (mode === 'turn') assert.equal(first.match.turnDeadline, reading.deadline + 15_000);

    advance(30_000);
    await host.until(({ match }) => match.phase === 'results');
    await host.ok('next');
    await guest.until(({ match }) => match.number === 2 && match.phase === 'reading');
    await guest.reject('guess', { kind: 'hint', roundId: reading.roundId }, /closed/i);
  });
}

test('duel displays the assigned private riddle and reconnect preserves both phase deadlines', async (t) => {
  const { room, setup, advance, client } = await arcade(t);
  const [host, guest] = await room('duel');
  await setup([host, guest], { source: 'players', clueMode: 'riddle', readingSeconds: 5, seconds: 60 });
  await host.ok('word', playerWord('Apple'));
  await guest.ok('word', playerWord('Lantern'));
  const first = await host.until(({ match }) => match.phase === 'reading');
  const second = await guest.until(({ match }) => match.phase === 'reading');
  assert.match(first.match.clue.riddle, /island of light/);
  assert.match(second.match.clue.riddle, /tiny star/);
  assert.equal(first.match.clue.category, null);
  assert(!JSON.stringify(second.match).includes('Apple'));
  advance(2000);
  guest.socket.disconnect();
  await host.until(({ players }) => players.some(({ id, connected }) => id === guest.state.self && !connected));

  const restored = await client();
  const { token } = await restored.ok('resume', { token: guest.token });
  const during = await restored.until(({ match }) => match.phase === 'reading');
  assert.deepEqual(during.match.clue, second.match.clue);
  assert.equal(during.match.deadline, second.match.deadline);
  assert.equal(during.match.deadline - during.serverTime, 3000);
  await restored.reject('guess', { kind: 'hint' }, /reading countdown/i);

  advance(4000);
  const live = await restored.until(({ match }) => match.phase === 'play');
  assert.equal(live.match.startedAt, second.match.deadline);
  assert.equal(live.match.deadline - live.serverTime, 59_000);
  restored.socket.disconnect();
  await host.until(({ players }) => players.some(({ id, connected }) => id === guest.state.self && !connected));
  const retry = await client();
  await retry.ok('resume', { token });
  const again = await retry.until(({ match }) => match.phase === 'play');
  assert.equal(again.match.deadline, live.match.deadline);
  assert.deepEqual(again.match.clue, live.match.clue);
});

for (const mode of ['duel', 'independent', 'turn', 'shared']) {
  test(`${mode} keeps extra clues private and charges only one simultaneous hint`, async (t) => {
    const { room, setup, client } = await arcade(t);
    const [host, guest] = await room(mode);
    await host.ok('settings', { settings: {}, customPack: { name: 'Clue pack', words: [
      { ...playerWord('Apple').entry, secondary: 'Some varieties are pressed into cider.' },
      { ...playerWord('Lantern').entry, secondary: 'A frame protects the flame.' },
    ], mix: false } });
    await setup([host, guest], { rounds: 1, seconds: 30 });
    assert.equal(host.state.match.extraClueAvailable, true);
    assert.equal(host.state.match.secondary, null);
    assert.equal(guest.state.match.secondary, null);
    const [first, second] = await Promise.all([
      host.send('guess', { kind: 'hint', value: 'clue' }),
      host.send('guess', { kind: 'hint', value: 'letter' }),
    ]);
    assert.equal(first.feedback, 'extra-clue');
    assert(second.feedback === 'unavailable' || (!second.ok && /turn/i.test(second.error)));
    const view = await host.until(({ match, self }) => match.secondary && match.progress.find(({ id }) => id === self).lives === 5);
    assert.equal(view.match.hint, false);
    assert.equal(view.match.progress[0].points, 0);
    assert.equal(guest.state.match.secondary, null);
    const replacement = await client();
    await replacement.ok('resume', { token: host.token });
    await replacement.until(({ match }) => match?.secondary === view.match.secondary);
    assert.equal(replacement.state.match.hint, false);
  });
}

test('player-selected words require category and riddle and reject a clue containing the answer', async (t) => {
  const { room, setup } = await arcade(t);
  const [host, guest] = await room('duel');
  await setup([host, guest], { source: 'players' });
  await host.reject('word', { entry: { answer: 'Apple' } }, /category and a starting riddle/i);
  await host.reject('word', { entry: { answer: 'Apple', category: 'Fruit', riddle: 'Pick an apple.' } }, /contains the answer/i);
  await host.ok('word', { entry: { answer: 'Apple', category: 'Fruit', riddle: 'A hidden star grows underneath my jacket.' } });
  await guest.until(({ match }) => match.submitted.length === 1);
});

test('legacy custom entries use category-only and keep the letter hint available', async (t) => {
  const { room, setup } = await arcade(t);
  const [host, guest] = await room('duel');
  await host.ok('settings', { settings: {}, customPack: { name: 'Old pack', words: ['Apple', 'Lantern'], mix: false } });
  await setup([host, guest], { clueMode: 'riddle' });
  assert.deepEqual(guest.state.match.clue, { category: 'Old pack', riddle: null, missingRiddle: true });
  assert.equal(guest.state.match.extraClueAvailable, false);
  assert.equal((await guest.ok('guess', { kind: 'hint', value: 'clue' })).feedback, 'unavailable');
  assert.equal((await guest.ok('guess', { kind: 'hint', value: 'letter' })).feedback, 'hint');
});

for (const mode of ['duel', 'independent', 'turn', 'shared']) {
  test(`${mode} applies authoritative precision reveals with one life and preserves them on reconnect`, async (t) => {
    const { room, client, setup, finishReading } = await arcade(t);
    const [host, guest] = await room(mode);
    assert.equal(host.state.settings.guessRule, 'classic');
    await guest.reject('settings', { settings: { guessRule: 'precision' } }, /host/i);
    await host.reject('settings', { settings: { guessRule: 'anything' } }, /invalid/i);
    await setup([host, guest], { source: 'players', guessRule: 'precision', rounds: 1 });
    await host.ok('word', playerWord('Banana'));
    if (mode === 'duel') await guest.ok('word', playerWord('Apple'));
    await finishReading([host, guest]);
    await host.reject('settings', { settings: { guessRule: 'classic' } }, /lobby/i);
    const shared = mode === 'turn' || mode === 'shared';
    const guess = { kind: 'word', value: 'BANNER' };
    assert.equal((await guest.ok('guess', guess)).precisionCount, 3);
    const previous = await guest.until(({ match }) => match.precisionPositions.length === 3);
    assert.deepEqual(previous.match.tiles, ['B', 'A', 'N', null, null, null]);
    assert.equal(previous.match.hint, true);
    assert.equal(previous.match.letters.A, undefined);
    assert.equal(previous.match.progress.find(({ id }) => id === previous.self).lives, 5);
    assert(previous.match.progress.every(({ points }) => points === 0));

    if (shared) {
      await host.until(({ match }) => match.precisionPositions.length === 3);
      assert.deepEqual(host.state.match.tiles, previous.match.tiles);
    } else {
      assert.deepEqual(host.state.match.tiles, mode === 'duel' ? Array(5).fill(null) : []);
      assert(!host.state.match.precisionPositions.length);
    }
    if (mode !== 'duel') assert(!JSON.stringify(previous.match).includes('Banana'));
    const replacement = await client();
    await replacement.ok('resume', { token: guest.token });
    const restored = await replacement.until(({ match }) => match?.precisionPositions.length === 3);
    assert.deepEqual(restored.match.tiles, previous.match.tiles);
    assert.equal((await replacement.ok('guess', { kind: 'word', value: 'Bán-ner' })).feedback, 'repeat');
    assert.equal(restored.match.progress.find(({ id }) => id === restored.self).lives, 5);
    await replacement.ok('guess', { kind: 'letter', value: 'A' });
    const withLetter = await replacement.until(({ match }) => match.letters.A === 'correct');
    assert.deepEqual(withLetter.match.tiles, ['B', 'A', 'N', 'A', null, 'A']);
    assert.deepEqual(withLetter.match.precisionPositions, [0, 2]);
    assert.equal(withLetter.match.progress.find(({ id }) => id === restored.self).points, shared ? 100 : 0);
  });
}

test('simultaneous shared precision guesses award only the first positional reveal and no score', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const [host, guest, third] = await room('shared', 3);
  await setup([host, guest, third], { source: 'players', guessRule: 'precision', rounds: 1 });
  await host.ok('word', playerWord('Banana'));
  await finishReading([host, guest, third]);
  const guess = { kind: 'word', value: 'BANNER' };
  const replies = await Promise.all([guest.ok('guess', guess), third.ok('guess', guess)]);
  assert.deepEqual(replies.map(({ precisionCount }) => precisionCount ?? 0).sort(), [0, 3]);
  const { match } = await guest.until(({ match }) => match.progress.every(({ lives }) => lives === 5));
  assert(match.progress.every(({ points }) => points === 0));
  assert.deepEqual(match.precisionPositions, [0, 1, 2]);
  await guest.ok('guess', { kind: 'letter', value: 'B' });
  await guest.until(({ match }) => match.letters.B === 'correct');
  assert(guest.state.match.progress.every(({ points }) => points === 0));
  await guest.ok('guess', { kind: 'word', value: 'BANANA' });
  const { match: result } = await guest.until(({ match }) => match.phase === 'final');
  assert.equal(result.performance.correct, 2);
  assert.equal(result.performance.attempts, 3);
  assert.equal(result.report.find(({ id }) => id === guest.state.self).points, 500);
});


for (const category of ['Cricket', 'IPL', 'Emoji Phrases']) {
  for (const mode of ['duel', 'independent', 'turn', 'shared']) {
    test([mode, category, 'uses the selected difficulty and private clues'].join(' '), async (t) => {
      const { room, setup, finishReading } = await arcade(t);
      const players = await room(mode);
      const [host, guest] = players;
      await setup(players, { category, difficulty: 'Nightmare', rounds: 1 }, { holdReading: true });
      const reading = host.state.match;
      const selected = [...dictionaryEntries.values()].find(({ riddle }) => riddle === reading.clue.riddle);
      assert.equal(selected?.category, category);
      assert.equal(selected?.difficulty, 'Nightmare');
      assert.deepEqual(guest.state.match.clue, reading.clue);
      for (const player of players) {
        assert(!JSON.stringify(player.state.match).includes(selected.answer));
        assert.equal(player.state.match.secondary, undefined);
      }
      await finishReading(players);
      assert.equal((await host.ok('guess', { kind: 'hint', value: 'clue' })).feedback, 'extra-clue');
      await host.until(({ match }) => match.secondary === selected.secondary);
      assert.equal(guest.state.match.secondary, null);

      const solver = mode === 'turn' ? guest : host;
      if (mode === 'turn') await guest.until(({ match }) => match.canGuess);
      assert.equal((await solver.ok('guess', { kind: 'word', value: selected.answer })).feedback, 'correct');
    });
  }
}

test('shared rooms consume ten words without repetition and retain the cycle through rematch', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const players = await room('shared');
  const [host, guest] = players;
  const settings = { category: 'IPL', difficulty: 'Easy', rounds: 10 };
  await setup(players, settings, { holdReading: true });
  assert.equal(host.state.eligibleCount, WORD_PACKS.IPL[0].length);
  const answers = new Set();
  for (let index = 0; index < 12; index++) {
    const reading = await guest.until(({ match }) => match.phase === 'reading');
    const selected = [...dictionaryEntries.values()].find(({ riddle }) => riddle === reading.match.clue.riddle);
    assert.equal(selected?.category, 'IPL');
    assert.equal(selected?.difficulty, 'Easy');
    assert(!answers.has(selected.answer), selected.answer);
    answers.add(selected.answer);
    await finishReading(players);
    await host.ok('guess', { kind: 'word', value: selected.answer });
    await host.until(({ match }) => match.phase === (index === 9 ? 'final' : 'results'));
    if (index < 11) await host.ok(index === 9 ? 'rematch' : 'next');
  }
  assert.equal(answers.size, 12);
});

test('host filters validate locally supplied selections and select only eligible answers', async (t) => {
  const { room, setup } = await arcade(t);
  const players = await room('independent');
  const [host, guest] = players;
  await host.reject('settings', { settings: { categories: ['IPL', 'IPL'] } }, /invalid/i);
  await host.reject('settings', { settings: { categories: ['Unknown'] } }, /invalid/i);
  await host.reject('settings', { settings: { difficulties: [] } }, /invalid/i);
  await host.reject('settings', { settings: { categories: ['Cricket'], excludedCategories: ['Cricket'] } }, /invalid/i);
  await setup(players, { categories: ['Cricket', 'IPL'], excludedCategories: ['Cricket'],
    difficulties: ['Easy', 'Hard'] }, { holdReading: true });
  assert.equal(host.state.eligibleCount, WORD_PACKS.IPL[0].length + WORD_PACKS.IPL[2].length);
  assert.deepEqual(guest.state.settings.difficulties, ['Easy', 'Hard']);
  const entry = [...dictionaryEntries.values()].find(({ riddle }) => riddle === guest.state.match.clue.riddle);
  assert.equal(entry?.category, 'IPL');
  assert(['Easy', 'Hard'].includes(entry.difficulty));
  await host.reject('settings', { settings: { categories: ['Cricket'] } }, /lobby/i);
});

test('optional online streak points come only from manual reveals and never refill an inventory', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const players = await room('shared');
  const [host, guest] = players;
  await setup(players, { source: 'players', streaks: true, rounds: 1 });
  await host.ok('word', playerWord('Lantern'));
  await finishReading(players);
  const bonuses = [];
  for (const value of ['L', 'T', 'T', 'A']) {
    const result = await guest.ok('guess', { kind: 'letter', value });
    bonuses.push(result.streakBonus ?? 0);
  }
  assert.deepEqual(bonuses, [0, 0, 0, 50]);
  const seen = await guest.until(({ match }) => match.streak === 3);
  assert.equal(seen.match.progress.find(({ id }) => id === guest.state.self).points, 350);
  assert.equal(seen.match.powerUps, undefined);
  await guest.ok('guess', { kind: 'word', value: 'Lantern' });
  const final = await guest.until(({ match }) => match.phase === 'final');
  const score = final.match.report.find(({ id }) => id === guest.state.self);
  assert.equal(score.points, 950);
  assert.equal(score.accuracy, 100);
});

test('power limits, approval, confirmation, and loadout visibility are server-authoritative', async (t) => {
  const { room } = await arcade(t);
  const [host, guest] = await room('turn');
  for (const powerLimit of [0, 1, 2, 3]) {
    await host.ok('settings', { settings: { powerLimit, powerTypes: powerLimit ? ['life', 'letter', 'shield'] : [] } });
    await host.until(({ settings }) => settings.powerLimit === powerLimit);
  }
  await host.reject('settings', { settings: { powerLimit: 4 } }, /power-up/i);
  await host.reject('settings', { settings: { seconds: 60, powerTypes: ['time'] } }, /incompatible/i);
  await host.reject('settings', { settings: { powerTypes: ['life', 'life'] } }, /power-up/i);
  await guest.reject('ready', { ready: true, loadout: ['life', 'life'] }, /loadout/i);
  await guest.reject('ready', { ready: true, loadout: ['time'] }, /loadout/i);
  await guest.reject('ready', { ready: true, loadout: null }, /loadout/i);
  await host.ok('ready', { ready: true, loadout: ['shield', 'life'] });
  await guest.ok('ready', { ready: true, loadout: ['letter'] });
  assert.deepEqual(host.state.ownLoadout, ['shield', 'life']);
  assert.deepEqual(guest.state.ownLoadout, ['letter']);
  assert(host.state.players.every((player) => !Object.hasOwn(player, 'loadout')));
  await host.ok('start');
  await guest.until(({ match }) => match?.phase === 'reading');
  assert.deepEqual(guest.state.match.powerUps.inventory.map(({ type }) => type), ['letter']);
  assert.equal(guest.state.players.find(({ id }) => id === host.state.self).powersRemaining, 2);
  assert.equal(guest.state.ownLoadout, undefined);
  await guest.reject('ready', { ready: true, loadout: ['life'] }, /lobby/i);
});

test('personal powers carry across rounds and reconnects without replenishment', async (t) => {
  const { room, setup, client, finishReading } = await arcade(t);
  const players = await room('shared');
  const [originalHost, guest] = players;
  await setup(players, { category: 'Cricket', difficulty: 'Easy', rounds: 3,
    powerLimit: 3, powerTypes: ['life', 'letter', 'shield'] },
  { loadouts: [['shield', 'letter'], ['life']], holdReading: true });
  await originalHost.reject('power', { power: 'shield' }, /active round/i);
  await finishReading(players);
  await guest.reject('power', { power: 'life' }, /no effect/i);
  await originalHost.ok('power', { power: 'shield' });
  await originalHost.reject('power', { power: 'letter' }, /another power-up/i);
  const firstMiss = await originalHost.ok('guess', { kind: 'letter', value: 'Q' });
  assert.equal(firstMiss.protectedMiss, true);
  const progress = (view, id) => view.match.progress.find((item) => item.id === id);
  assert.equal(progress(originalHost.state, originalHost.state.self).lives, 6);
  await guest.ok('guess', { kind: 'letter', value: 'Z' });
  await guest.ok('power', { power: 'life' });
  assert.equal(progress(guest.state, guest.state.self).lives, 6);
  assert.equal(guest.state.match.hint, true);

  originalHost.socket.disconnect();
  await guest.until((view) => view.host === view.self);
  const host = await client();
  await host.ok('resume', { token: originalHost.token });
  await host.until(({ match }) => match?.powerUps?.usedThisRound);
  assert.deepEqual(host.state.match.powerUps.inventory.map(({ type, spent }) => [type, spent]),
    [['shield', true], ['letter', false]]);
  assert(!guest.state.match.powerUps.inventory.some(({ type }) => type === 'shield'));

  async function solve() {
    const riddle = host.state.match.clue.riddle;
    const entry = [...dictionaryEntries.values()].find((word) => word.riddle === riddle);
    await host.ok('guess', { kind: 'word', value: entry.answer });
    await guest.until(({ match }) => match.phase === 'results' || match.phase === 'final');
  }
  await solve();
  await guest.ok('next');
  await finishReading([host, guest]);
  assert.equal(host.state.match.powerUps.usedThisRound, false);
  assert.equal(host.state.match.powerUps.inventory.find(({ type }) => type === 'shield').spent, true);
  await host.ok('power', { power: 'letter' });
  assert.equal(host.state.match.hint, true);
  assert.deepEqual(host.state.match.progress.map(({ points }) => points), [0, 0]);
  await solve();
  await guest.ok('next');
  await finishReading([host, guest]);
  await host.reject('power', { power: 'shield' }, /unavailable/i);
  await solve();
  await guest.ok('rematch');
  await guest.until(({ match }) => match === null);
  assert.deepEqual(guest.state.ownLoadout, []);
  assert(guest.state.players.every(({ ready }) => !ready));
});

test('time boost changes only its owner’s clock and shield protects an independent wrong guess', async (t) => {
  const { room, setup } = await arcade(t);
  const players = await room('duel');
  const [host, guest] = players;
  await setup(players, { category: 'Cricket', difficulty: 'Easy', seconds: 30,
    powerLimit: 1, powerTypes: ['time', 'shield'] }, { loadouts: [['time'], ['shield']] });
  const original = guest.state.match.deadline;
  await host.ok('power', { power: 'time' });
  const extended = await host.until(({ match }) => match.deadline === original + 15_000);
  assert.equal(extended.match.deadline, original + 15_000);
  assert.equal(guest.state.match.deadline, original);
  await guest.ok('power', { power: 'shield' });
  const rejectedGuess = await guest.ok('guess', { kind: 'word', value: 'Wrong answer' });
  assert.equal(rejectedGuess.protectedMiss, true);
  const view = await guest.until(({ match }) => match.powerUps.shield === false);
  assert.equal(view.match.progress.find(({ id }) => id === view.self).lives, 6);
});

test('Chaos applies each selected modifier once and keeps future rounds private', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const players = await room('shared');
  const [host, guest] = players;
  await host.reject('settings', { settings: { chaosLimit: 4 } }, /Chaos/i);
  await host.reject('settings', { settings: { rounds: 1, chaosLimit: 3, chaosTypes: ['double', 'head-start'] } }, /Chaos/i);
  await host.reject('settings', { settings: { chaosLimit: 2, chaosTypes: ['double', 'double'] } }, /Chaos/i);
  await host.reject('settings', { settings: { chaosLimit: 1, chaosTypes: ['rush'] } }, /Chaos/i);
  await host.reject('settings', { settings: { chaosLimit: 1, chaosTypes: ['lucky'] } }, /Chaos/i);
  const selected = ['double', 'extra-life', 'head-start'];
  await setup(players, { category: 'Cricket', difficulty: 'Easy', rounds: 3, chaosLimit: 3, chaosTypes: selected },
    { holdReading: true });
  const seen = new Set();
  for (let round = 1; round <= 3; round++) {
    await guest.until(({ match }) => match?.number === round && match.phase === 'reading');
    const initial = guest.state.match;
    assert.equal(Object.hasOwn(initial, 'chaosSchedule'), false);
    assert.equal(Object.hasOwn(initial, 'tiles'), false);
    assert(!seen.has(initial.chaos.type));
    seen.add(initial.chaos.type);
    assert.deepEqual(initial.chaos, host.state.match.chaos);
    await finishReading(players);
    if (initial.chaos.type === 'extra-life') assert(guest.state.match.progress.every(({ lives }) => lives === 7));
    if (initial.chaos.type === 'head-start') assert.equal(Object.values(guest.state.match.letters).filter((status) => status === 'hint').length, 1);
    const answer = [...dictionaryEntries.values()].find(({ riddle }) => riddle === initial.clue.riddle).answer;
    await guest.ok('guess', { kind: 'word', value: answer });
    await host.until(({ match }) => match.report);
    if (round < 3) await host.ok('next');
  }
  assert.deepEqual(seen, new Set(selected));
});

test('Safety Net is consumed before personal Shield and both protect one wrong guess only', async (t) => {
  const { room, setup } = await arcade(t);
  const players = await room('independent');
  const [host] = players;
  await setup(players, { category: 'Cricket', difficulty: 'Easy', powerLimit: 1, powerTypes: ['shield'],
    chaosLimit: 1, chaosTypes: ['safety-net'], rounds: 1 }, { loadouts: [['shield'], []] });
  await host.ok('power', { power: 'shield' });
  assert.equal((await host.ok('guess', { kind: 'word', value: 'Wrong answer one' })).protectedMiss, true);
  assert.equal(host.state.match.powerUps.shield, true);
  assert.equal((await host.ok('guess', { kind: 'word', value: 'Wrong answer two' })).protectedMiss, true);
  assert.equal(host.state.match.powerUps.shield, false);
  assert.equal((await host.ok('guess', { kind: 'word', value: 'Wrong answer three' })).protectedMiss, undefined);
  await host.until(({ match, self }) => match.progress.find(({ id }) => id === self).lives === 5);
});

test('Time Rush changes both initial timers while personal Time Boost changes only its owner', async (t) => {
  const { room, setup } = await arcade(t);
  const players = await room('duel');
  const [host, guest] = players;
  await setup(players, { seconds: 60, rounds: 1, powerLimit: 1, powerTypes: ['time'],
    chaosLimit: 1, chaosTypes: ['rush'] }, { loadouts: [['time'], []] });
  assert.equal(host.state.match.deadline - host.state.match.startedAt, 45_000);
  assert.equal(guest.state.match.deadline - guest.state.match.startedAt, 45_000);
  await host.ok('power', { power: 'time' });
  await host.until(({ match }) => match.deadline - match.startedAt === 60_000);
  assert.equal(guest.state.match.deadline - guest.state.match.startedAt, 45_000);
});

test('Lucky Round gives both independent boards the same temporary reveal without adding inventory', async (t) => {
  const { room, setup } = await arcade(t);
  const players = await room('duel');
  const [host, guest] = players;
  await setup(players, { category: 'Cricket', difficulty: 'Easy', rounds: 1, powerLimit: 1, powerTypes: ['letter'],
    chaosLimit: 1, chaosTypes: ['lucky'] }, { loadouts: [['letter'], []] });
  assert.deepEqual(host.state.match.chaos, { type: 'lucky', effect: 'letter' });
  assert.deepEqual(host.state.match.tiles, guest.state.match.tiles);
  assert.equal(Object.values(host.state.match.letters).filter((status) => status === 'hint').length, 1);
  assert.deepEqual(guest.state.match.powerUps.inventory, []);
  assert.equal(host.state.match.powerUps.usedThisRound, false);
  await host.ok('power', { power: 'letter' });
  await host.until(({ match }) => match.powerUps.inventory[0].spent);
  assert.deepEqual(guest.state.match.powerUps.inventory, []);
});

test('Double Trouble doubles base points and adds manual streak bonuses once', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const players = await room('shared');
  const [host, guest] = players;
  await setup(players, { rounds: 1, source: 'players', streaks: true, chaosLimit: 1, chaosTypes: ['double'] });
  await host.ok('word', playerWord('Lantern'));
  await finishReading(players);
  for (const value of ['L', 'A', 'T']) await guest.ok('guess', { kind: 'letter', value });
  await guest.ok('guess', { kind: 'word', value: 'Lantern' });
  const view = await guest.until(({ match }) => match.phase === 'final');
  assert.equal(view.match.report.find(({ id }) => id === view.self).points, 1850);
});

test('independent Second Chance survives reconnect and a correct final guess scores at zero lives', async (t) => {
  const { room, setup, client } = await arcade(t);
  const players = await room('duel');
  const [host, guest] = players;
  await setup(players, { rounds: 1, category: 'IPL', difficulty: 'Easy', lives: 4, secondChance: true,
    seconds: 30, guessRule: 'precision', powerLimit: 1, powerTypes: ['shield'] }, { loadouts: [['shield'], []] });
  const chosen = [...dictionaryEntries.values()].find(({ riddle }) => riddle === host.state.match.clue.riddle);
  for (const value of ['XQQQ1', 'XQQQ2', 'XQQQ3', 'XQQQ4']) await host.ok('guess', { kind: 'word', value });
  const initial = await host.until(({ match }) => Boolean(match.secondChance));
  assert.equal(initial.match.canGuess, false);
  assert.equal(initial.match.hint, false);
  const resumed = await client();
  await resumed.ok('resume', { token: host.token });
  await resumed.until(({ match }) => match?.secondChance?.deadline === initial.match.secondChance.deadline);
  await resumed.reject('guess', { kind: 'letter', value: 'A' }, /full-word/i);
  await resumed.reject('guess', { kind: 'hint', value: 'letter' }, /full-word/i);
  await resumed.reject('power', { power: 'shield' }, /power-up/i);
  assert.equal((await resumed.ok('guess', { kind: 'word', value: chosen.answer })).feedback, 'correct');
  await guest.ok('guess', { kind: 'word', value: chosen.answer });
  const end = await resumed.until(({ match }) => match.phase === 'final');
  const own = end.match.report.find(({ id }) => id === end.self);
  assert.equal(own.remainingLives, 0);
  assert.equal(own.outcome, 'won');
  assert.equal(own.points, independentScore(own, { lives: 4, seconds: 30 }));
});

test('shared Second Chance is private to the eligible player and never grants Precision positions on a miss', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const players = await room('shared', 3);
  const [host, guest, other] = players;
  await setup(players, { source: 'players', rounds: 1, lives: 4, secondChance: true, guessRule: 'precision' });
  await host.ok('word', playerWord('Lantern'));
  await finishReading(players);
  for (const value of ['Q', 'X', 'Z', 'J']) await guest.ok('guess', { kind: 'letter', value });
  await guest.until(({ match }) => match.secondChance);
  assert.equal(other.state.match.secondChance, undefined);
  const attempt = await guest.ok('guess', { kind: 'word', value: 'Landers' });
  assert.equal(attempt.feedback, 'incorrect');
  assert.equal(attempt.precisionCount, undefined);
  await guest.until(({ match }) => match.spectator);
  assert(guest.state.match.tiles.every((tile) => tile === null));
  await guest.reject('guess', { kind: 'word', value: 'Lantern' }, /spectating/i);
});

test('turn-based Second Chance cannot extend the turn deadline and expiry passes the turn', async (t) => {
  const { room, setup, finishReading, advance } = await arcade(t);
  const players = await room('turn', 3);
  const [setter, first, second] = players;
  await setup(players, { source: 'players', rounds: 1, lives: 4, secondChance: true, seconds: 90 });
  await setter.ok('word', playerWord('Lantern'));
  await finishReading(players);
  for (const [value, response] of [['Q', 'L'], ['X', 'A'], ['Z', 'N']]) {
    await first.until(({ match }) => match.canGuess);
    await first.ok('guess', { kind: 'letter', value });
    await second.until(({ match }) => match.canGuess);
    await second.ok('guess', { kind: 'letter', value: response });
  }
  const turn = await first.until(({ match }) => match.canGuess);
  advance(13_000);
  await first.ok('guess', { kind: 'letter', value: 'J' });
  const chance = await first.until(({ match }) => match.secondChance);
  assert.equal(chance.match.secondChance.deadline, turn.match.turnDeadline);
  await second.reject('guess', { kind: 'word', value: 'Lantern' }, /turn/i);
  advance(2000);
  await second.until(({ match }) => match.canGuess);
  await first.until(({ match }) => match.spectator);
});

test('preset messages are scoped to a room, rate limited across reconnect, and muted for setters', async (t) => {
  const { room, setup, finishReading, client, advance } = await arcade(t);
  const players = await room('shared');
  const [setter, guest] = players;
  const [outsider] = await room('shared');
  const foreign = [];
  outsider.socket.on('room:signal', (event) => foreign.push(event));
  await setup(players, { source: 'players', rounds: 1 });
  await setter.ok('word', playerWord('Lantern'));
  await finishReading(players);
  await setter.reject('signal', { kind: 'reaction', value: 'laugh' }, /unavailable/i);
  await guest.reject('signal', { kind: 'quick', value: 'secret' }, /preset/i);
  const broadcast = once(setter.socket, 'room:signal', { signal: AbortSignal.timeout(1000) });
  await guest.ok('signal', { kind: 'reaction', value: 'laugh' });
  const [event] = await broadcast;
  assert.deepEqual(event, { id: guest.state.self, kind: 'reaction', value: 'laugh',
    matchId: guest.state.match.matchId, roundId: guest.state.match.roundId });
  await guest.ok('signal', { kind: 'quick', value: 'nice' });
  await guest.ok('signal', { kind: 'reaction', value: 'applause' });
  const resumed = await client();
  await resumed.ok('resume', { token: guest.token });
  await resumed.until(({ match }) => match?.signalsAllowed);
  await resumed.reject('signal', { kind: 'quick', value: 'gg' }, /too many/i);
  advance(6000);
  await resumed.ok('signal', { kind: 'quick', value: 'gg' });
  assert.deepEqual(foreign, []);
});

test('only eliminated spectators can lock a prediction with meaningful choices', async (t) => {
  const { room, setup, finishReading } = await arcade(t);
  const players = await room('shared', 4);
  const [setter, observer, winner, rival] = players;
  await setup(players, { source: 'players', rounds: 1, lives: 4 });
  await setter.ok('word', playerWord('Lantern'));
  await finishReading(players);
  await setter.reject('predict', { target: winner.state.self }, /unavailable/i);
  await rival.reject('predict', { target: winner.state.self }, /unavailable/i);
  for (const value of ['Q', 'X', 'Z', 'J']) await observer.ok('guess', { kind: 'letter', value });
  const eligible = await observer.until(({ match }) => match.predictionChoices?.length === 2);
  assert.deepEqual(eligible.match.predictionChoices, [winner.state.self, rival.state.self]);
  await observer.ok('signal', { kind: 'quick', value: 'cooked' });
  await observer.ok('predict', { target: winner.state.self });
  await observer.until(({ match }) => match.prediction === winner.state.self);
  assert.equal(rival.state.match.prediction, undefined);
  await observer.reject('predict', { target: rival.state.self }, /unavailable/i);
  await winner.ok('guess', { kind: 'word', value: 'Lantern' });
  const end = await observer.until(({ match }) => match.phase === 'final');
  assert.deepEqual(end.match.correctPredictions, [{ voter: observer.state.self, target: winner.state.self }]);
  assert.equal(end.match.report.find(({ id }) => id === observer.state.self).points, 0);
  await observer.reject('predict', { target: winner.state.self }, /closed/i);
});
