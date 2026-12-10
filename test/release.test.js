import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { io } from 'socket.io-client';
import { createArcade } from '../server/index.js';

test('shutdown closes live sockets and the HTTP listener and can be called twice', async () => {
  const { http, close } = await createArcade();
  http.listen(0, '127.0.0.1');
  await once(http, 'listening');
  const socket = io(`http://127.0.0.1:${http.address().port}`, { transports: ['websocket'], reconnection: false });
  try {
    await once(socket, 'connect', { signal: AbortSignal.timeout(2000) });
    const disconnect = once(socket, 'disconnect', { signal: AbortSignal.timeout(2000) });
    await Promise.all([close(), close(), disconnect]);
    assert.equal(socket.connected, false);
    assert.equal(http.listening, false);
  } finally {
    socket.disconnect();
    await close();
  }
});
