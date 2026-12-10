import { access } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { shareableIndex } from './public-page.js';
import { originPolicy } from './origin.js';
import { registerRooms } from './rooms.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, 'dist');

export async function createArcade({ dev = false, roomOptions, allowedOrigins = [], maxConnections = 3500, publicUrl } = {}) {
  const index = !dev && publicUrl ? await shareableIndex(resolve(dist, 'index.html'), publicUrl) : null;
  const app = express();
  const http = createServer(app);
  let closing;
  const io = new Server(http, {
    maxHttpBufferSize: 16 * 1024,
    connectTimeout: 15_000,
    allowRequest: (_request, reply) => reply(null, !closing && io.engine.clientsCount < maxConnections),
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
  app.get('/health', (_request, response) => response.status(closing ? 503 : 200).json({ ok: !closing }));
  let closeVite;
  if (dev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ root, server: { middlewareMode: true, hmr: { server: http } } });
    app.use(vite.middlewares);
    let stopped;
    closeVite = () => stopped ??= vite.close();
    http.once('close', () => { void closeVite(); });
  } else {
    if (index !== null) {
      app.get(['/', '/index.html'], (_request, response) => {
        response.set('Cache-Control', 'no-cache').type('html').send(index);
      });
    }
    app.use(express.static(dist));
  }
  http.once('close', stopRooms);

  async function drain() {
    const deadline = setTimeout(() => http.closeAllConnections(), 5000);
    deadline.unref();
    try {
      stopRooms();
      await io.close();
      await closeVite?.();
    } finally {
      clearTimeout(deadline);
    }
  }

  return { http, io, close: () => closing ??= Promise.resolve().then(drain) };
}

function log(event, details = {}, error = false) {
  (error ? console.error : console.log)(JSON.stringify({ event, ...details }));
}

async function run() {
  const dev = process.argv.includes('--dev');
  const port = Number(process.env.PORT ?? 3000);
  const trustedHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return logFailure('invalid-port');
  if (!Number.isInteger(trustedHops) || trustedHops < 0 || trustedHops > 8) return logFailure('invalid-proxy-hops');
  const allowedOrigins = [process.env.RENDER_EXTERNAL_URL, ...(process.env.ARCADE_ORIGINS ?? '').split(',').map((value) => value.trim())];
  if (!dev) {
    try { await access(resolve(dist, 'index.html')); }
    catch { return logFailure('build-missing'); }
  }
  const publicUrl = process.env.PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL;
  const { http, close } = await createArcade({ dev, allowedOrigins, publicUrl, roomOptions: {
    trustedHops,
    onInternalError: () => log('room-action-error', {}, true),
  } });
  http.once('error', (error) => {
    logFailure(error.code === 'EADDRINUSE' ? 'port-in-use' : 'http-error');
    void close();
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      log('shutdown-start', { signal });
      try {
        await close();
        log('shutdown-complete');
      } catch {
        logFailure('shutdown-error');
      }
    });
  }
  http.listen(port, '0.0.0.0', () => log('listening', { port, mode: dev ? 'development' : 'production' }));
}

function logFailure(reason) {
  log('server-error', { reason }, true);
  process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await run().catch(() => logFailure('startup-failed'));
}
