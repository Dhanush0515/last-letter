import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { registerRooms } from './rooms.js';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function createArcade({ dev = false, roomOptions } = {}) {
  const app = express();
  const http = createServer(app);
  const io = new Server(http, { maxHttpBufferSize: 16384 });
  const stopRooms = registerRooms(io, roomOptions);
  app.disable('x-powered-by');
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
  const { http } = await createArcade({ dev: process.argv.includes('--dev') });
  const port = Number(process.env.PORT ?? 3000);
  http.listen(port, '0.0.0.0', () => console.log(`Last Letter listening on port ${port}`));
}
