import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { io as connect } from 'socket.io-client';

if (process.argv[2] === '--worker') {
  const { createArcade } = await import('../server/index.js');
  const { Match } = await import('../server/match.js');
  let views = 0;
  const view = Match.prototype.view;
  Match.prototype.view = function (...args) {
    views++;
    return view.apply(this, args);
  };
  const { http, close } = await createArcade();
  http.listen(0, '127.0.0.1');
  await once(http, 'listening');
  process.send({ port: http.address().port });
  process.on('message', (message) => {
    if (message === 'stop') void close().then(() => process.disconnect());
    if (message === 'measure') process.send({ memory: process.memoryUsage(), cpu: process.cpuUsage(), views });
  });
} else {
  // Deliberately fixed limits and a private, random loopback port.
  const roomCount = 8;
  const width = 6;
  const worker = fork(fileURLToPath(import.meta.url), ['--worker']);
  const clients = [];
  async function measure() {
    const response = once(worker, 'message');
    worker.send('measure');
    return (await response)[0];
  }
  let events = 0;
  async function member(url, index, host) {
    const socket = connect(url, { transports: ['websocket'], forceNew: true, reconnection: false, timeout: 3000 });
    const client = { socket, sequence: 0 };
    clients.push(client);
    socket.on('room:state', (state) => {
      client.state = state;
      events++;
    });
    await once(socket, 'connect', { signal: AbortSignal.timeout(3000) });
    await action(client, host ? 'join' : 'create', {
      code: host?.state.code, name: `Player ${index}`, avatar: 'ghost', mode: 'shared',
    });
    await until(() => client.state);
    return client;
  }
  async function action(client, name, payload = {}) {
    const { lobbyId, match } = client.state ?? {};
    const response = await client.socket.timeout(3000).emitWithAck('room:action', {
      action: name, sequence: ++client.sequence, lobbyId, matchId: match?.matchId, roundId: match?.roundId, ...payload,
    });
    assert(response.ok, response.error);
    return response;
  }
  async function until(predicate, waitMs = 3000) {
    const deadline = performance.now() + waitMs;
    while (!predicate()) {
      assert(performance.now() < deadline, 'Room did not reach the expected state.');
      await wait(10);
    }
  }
  function rss(mark) { return +(mark.memory.rss / 1024 ** 2).toFixed(1); }
  try {
    const [{ port }] = await once(worker, 'message');
    const url = `http://127.0.0.1:${port}`;
    const baseline = await measure();
    const rooms = await Promise.all(Array.from({ length: roomCount }, async () => {
      const host = await member(url, 0);
      const players = [host, ...await Promise.all(Array.from({ length: width - 1 }, (_, index) => member(url, index + 1, host)))];
      await until(() => host.state.players.length === width);
      await action(host, 'settings', { settings: { lives: 10, rounds: 1, readingSeconds: 5 },
        customPack: { name: 'Load fixture', words: ['Cocoa', 'Booth'], mix: false } });
      await Promise.all(players.map((client) => action(client, 'ready', { ready: true })));
      await until(() => host.state.players.every(({ ready }) => ready));
      await action(host, 'start');
      await until(() => players.every(({ state }) => state.match?.phase === 'play'), 8000);
      return players;
    }));
    const latencies = [];
    for (const value of 'JKLMN') {
      await Promise.all(clients.map(async (client) => {
        const before = performance.now();
        await action(client, 'guess', { kind: 'letter', value });
        latencies.push(performance.now() - before);
      }));
    }
    const beforeIdle = await measure();
    const beforeEvents = events;
    await wait(5000);
    const afterIdle = await measure();
    const idleEvents = events - beforeEvents;
    await Promise.all(rooms.map(async ([host]) => {
      if ((await action(host, 'guess', { kind: 'word', value: 'Cocoa' })).feedback === 'incorrect') {
        await action(host, 'guess', { kind: 'word', value: 'Booth' });
      }
      await until(() => host.state.match?.phase === 'final');
      assert.equal(host.state.match.totals[0].id, host.state.self);
    }));
    const complete = await measure();
    latencies.sort((a, b) => a - b);
    const percentile = (fraction) => +latencies[Math.ceil(latencies.length * fraction) - 1].toFixed(2);
    console.log(JSON.stringify({
      rooms: rooms.length, clients: clients.length, guessAcknowledgements: latencies.length,
      p50Ms: percentile(.5), p95Ms: percentile(.95), idleSeconds: 5, idleViewBuilds: afterIdle.views - beforeIdle.views,
      idleNetworkEvents: idleEvents, idleServerCpuMs: +((afterIdle.cpu.user + afterIdle.cpu.system - beforeIdle.cpu.user - beforeIdle.cpu.system) / 1000).toFixed(1),
      serverRssMiB: { startup: rss(baseline), ready: rss(beforeIdle), afterIdle: rss(afterIdle), completed: rss(complete) },
    }, null, 2));
  } finally {
    for (const { socket } of clients) socket.disconnect();
    const exit = once(worker, 'exit');
    worker.send('stop');
    await exit;
  }
}
