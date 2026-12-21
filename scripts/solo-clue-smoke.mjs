import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { WORD_PACKS } from '../src/words.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.LAST_LETTER_PLAYWRIGHT_MODULE ?? 'playwright');
const base = process.env.LAST_LETTER_TEST_URL ?? 'http://127.0.0.1:3104/';
const browser = await chromium.launch({ executablePath: process.env.LAST_LETTER_CHROMIUM, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 320, height: 850 }, isMobile: true, hasTouch: true });
const batches = new Set();
page.on('request', (request) => {
  const path = new URL(request.url()).pathname;
  if (path.startsWith('/assets/riddles-batch-')) batches.add(path);
});
await page.addInitScript(() => { Math.random = () => 0; });
try {
  await page.goto(base);
  await page.getByRole('button', { name: /PARTY/ }).tap();
  await page.locator('#online-entry').waitFor();
  assert.equal(batches.size, 0);
  await page.goto(base);
  await page.getByRole('button', { name: /SOLO/ }).tap();
  await page.locator('[data-category-summary]').tap();
  await page.getByRole('button', { name: 'Clear all', exact: true }).tap();
  await page.getByRole('searchbox', { name: 'Search categories' }).fill('Karnataka');
  await page.locator('[name=categories][value="Karnataka Special"]').tap();
  await page.locator('[name=difficulties][value="Medium"]').tap();
  await page.locator('[name=difficulties][value="Easy"]').tap();
  const easy = WORD_PACKS['Karnataka Special'][0].length;
  await page.getByText(`${easy} eligible answers.`).waitFor();
  await page.locator('.setup-advanced summary').tap();
  await page.locator('[name=readingSeconds]').selectOption('5');
  assert.equal(batches.size, 0);
  await page.getByRole('button', { name: 'START ROUND' }).tap();
  await page.getByRole('heading', { name: 'GET READY' }).waitFor();
  await page.getByText('Karnataka Special', { exact: true }).waitFor();
  assert.equal(batches.size, 1);
  await page.locator('#starting-riddle').waitFor({ timeout: 8000 });
  await page.getByRole('textbox', { name: 'Full word guess' }).fill('Mysore Palace');
  await page.getByRole('button', { name: 'GUESS', exact: true }).tap();
  await page.getByRole('heading', { name: /VICTORY/ }).waitFor();
  assert.equal((await page.locator('#answer').textContent()).toLowerCase(), 'mysuru palace');
  console.log('Online requested no clue batches. Solo requested one, displayed its clue, and accepted an alias in Chromium touch emulation.');
} finally {
  await browser.close();
}
