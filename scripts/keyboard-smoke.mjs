import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.LAST_LETTER_PLAYWRIGHT_MODULE ?? 'playwright');

const base = process.env.LAST_LETTER_TEST_URL ?? 'http://127.0.0.1:3104/';
const mode = process.argv[2] ?? 'fixed';
const browser = await chromium.launch({ executablePath: process.env.LAST_LETTER_CHROMIUM, args: ['--no-sandbox'] });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const choose = (page, name, value) => page.locator('select[name=' + name + ']').selectOption(value);
const delay = Number(process.env.ACK_DELAY ?? 180);
const sent = [];
const times = new Map();
const acks = [];
let drop = false;
try {
  const host = await browser.newPage();
  const guest = await browser.newPage();
  await guest.routeWebSocket('**/socket.io/**', (socket) => {
    const upstream = socket.connectToServer();
    socket.onMessage((message) => {
      const packet = typeof message === 'string' && message.match(/^42(\d+)\["room:action",(.+)\]$/);
      if (packet) {
        const action = JSON.parse(packet[2]);
        if (action.action === 'guess') {
          sent.push(action);
          times.set(packet[1], performance.now());
        }
      }
      upstream.send(message);
    });
    upstream.onMessage((message) => {
      const packet = typeof message === 'string' && message.match(/^43(\d+)/);
      if (!packet || !times.has(packet[1])) return socket.send(message);
      acks.push(performance.now() - times.get(packet[1]));
      times.delete(packet[1]);
      if (drop) { drop = false; return; }
      setTimeout(() => socket.send(message), delay);
    });
  });
  await host.goto(base);
  await host.getByRole('button', { name: /PARTY/ }).click();
  await host.locator('#online-entry [name=name]').fill('Input Host');
  await button(host, 'Create room').click();
  const code = (await host.getByRole('heading', { name: /ROOM [A-Z]{6}/ }).textContent()).split(' ')[1];
  await guest.goto(base + '?room=' + code);
  await guest.locator('#online-entry [name=name]').fill('Input Guest');
  await button(guest, 'Join room').click();
  await guest.getByRole('heading', { name: /ROOM [A-Z]{6}/ }).waitFor();
  await choose(host, 'mode', 'shared');
  await choose(host, 'source', 'players');
  await choose(host, 'readingSeconds', '5');
  await choose(host, 'rounds', '1');
  await choose(host, 'lives', '10');
  await button(host, 'Save settings').click();
  await guest.waitForFunction(() => document.querySelector('select[name=lives]')?.value === '10');
  await button(host, 'Ready').click();
  await button(guest, 'Ready').click();
  await host.locator('.player-card').filter({ hasText: 'Input Guest' }).getByText(/^Ready/).waitFor();
  await button(host, 'Start match').click();
  await host.locator('#online-secret input[name=value]').fill('Considerable Jumping');
  await host.locator('#online-secret input[name=category]').fill('Phrase');
  await host.locator('#online-secret input[name=riddle]').fill('This is a clue for the controlled keyboard test.');
  await button(host, 'Lock in word').click();
  await guest.locator('.word').waitFor({ timeout: 8000 });
  await guest.evaluate(() => {
    window.feedbackMeasurements = [];
    document.addEventListener('keydown', (event) => {
      const start = performance.now();
      requestAnimationFrame(() => {
        const el = document.querySelector('[data-letter="' + event.key.toUpperCase() + '"]');
        if (el?.dataset.pending === 'true' || el?.dataset.status) {
          window.feedbackMeasurements.push(performance.now() - start);
        }
      });
    }, { capture: true });
  });
  for (const key of ['A', 'B', 'C', 'D', 'E']) await guest.keyboard.press(key);
  await new Promise((resolve) => setTimeout(resolve, 1450));
  const observed = sent.map(({ value }) => value.toUpperCase());
  const samples = await guest.evaluate(() => window.feedbackMeasurements);
  const p95 = (values) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1]?.toFixed(2) ?? null;
  console.log(JSON.stringify({ mode, artificialAckDelayMs: delay, orderedKeys: observed, dropped: 5 - observed.length,
    ackP95MsBeforeArtificialDelay: p95(acks), inputToFeedbackFrameP95Ms: p95(samples), visualSamples: samples.length }));
  if (mode === 'fixed') {
    assert.deepEqual(observed, ['A', 'B', 'C', 'D', 'E']);
    assert.equal(samples.length, 5);
    drop = true;
    await guest.keyboard.press('I');
    await guest.keyboard.press('J');
    await guest.getByText('The server did not respond. Try again.').waitFor({ timeout: 7000 });
    assert.equal(sent.filter(({ value }) => value === 'J').length, 0);
    await guest.keyboard.press('J');
    await guest.waitForFunction(() => document.querySelector('[data-letter=J]')?.dataset.status === 'correct');
    console.log('Lost ACK reports a timeout, clears queued letters, and accepts a new input.');
  }
} finally {
  await browser.close();
}
