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

test('social metadata uses a configured canonical root and absolute preview URLs', async () => {
  const { shareableIndex } = await import('../server/public-page.js');
  const { fileURLToPath } = await import('node:url');
  const index = fileURLToPath(new URL('../index.html', import.meta.url));
  const rendered = await shareableIndex(index, 'https://arcade.example');
  assert.match(rendered, /rel="canonical" href="https:\/\/arcade\.example\//);
  assert.match(rendered, /property="og:url" content="https:\/\/arcade\.example\//);
  assert.equal(rendered.split('content="https://arcade.example/social-preview.png"').length - 1, 2);
  await assert.rejects(shareableIndex(index, 'https://arcade.example/?room=ABCDEF'), /invalid public site url/i);
  await assert.rejects(shareableIndex(index, 'file:///'), /invalid public site url/i);
});
