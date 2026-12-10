import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { originPolicy } from './origin.js';
import { registerRooms } from './rooms.js';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function createArcade({ dev = false, roomOptions, allowedOrigins = [], maxConnections = 3500 } = {}) {
  const app = express();
  const http = createServer(app);
  const io = new Server(http, {
    maxHttpBufferSize: 16 * 1024,
    connectTimeout: 15_000,
    allowRequest: (_request, reply) => reply(null, io.engine.clientsCount < maxConnections),
  });
  io.engine.use(originPolicy(allowedOrigins));
  const stopRooms = registerRooms(io, roomOptions);
  app.disable('x-powered-by');
  app.use((_request, response, next) => {
    response.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' });
    if (!dev) response.set('Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'");
    next();
  });
  app.get('/health', (_request, response) => response.json({ ok: true }));
  if (dev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ root, server: { middlewareMode: true, hmr: { server: http } } });
    app.use(vite.middlewares);
    http.once('close', () => { void vite.close(); });
  } else {
    app.use(express.static(resolve(root, 'dist')));
  }
  http.once('close', stopRooms);
  return { http, io };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const allowedOrigins = [process.env.RENDER_EXTERNAL_URL, ...(process.env.ARCADE_ORIGINS ?? '').split(',').map((value) => value.trim())];
  const trustedHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isInteger(trustedHops) || trustedHops < 0 || trustedHops > 8) throw new Error('Invalid TRUST_PROXY_HOPS.');
  const { http } = await createArcade({ dev: process.argv.includes('--dev'), allowedOrigins, roomOptions: { trustedHops } });
  const port = Number(process.env.PORT ?? 3000);
  http.listen(port, '0.0.0.0', () => console.log(`Last Letter listening on port ${port}`));
}
