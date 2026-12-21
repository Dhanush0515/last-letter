import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const playwright = require(process.env.LAST_LETTER_PLAYWRIGHT_MODULE ?? 'playwright');
const engine = process.env.LAST_LETTER_BROWSER ?? 'chromium';
const browser = await playwright[engine].launch(engine === 'chromium'
  ? { executablePath: process.env.LAST_LETTER_CHROMIUM, args: ['--no-sandbox'] } : {});
const base = process.env.LAST_LETTER_TEST_URL ?? 'http://127.0.0.1:3104/';
const viewports = [320, 360, 390, 430, 768, 1024, 1280, 1440].map((width) => ({ width, height: 900 }));
viewports.push({ width: 667, height: 375 });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function verifyFilters(page, context) {
  await page.locator('[data-category-summary]').click();
  const search = page.getByRole('searchbox', { name: 'Search categories' });
  await search.fill('not a category');
  await page.getByText('No categories match your search.').waitFor();
  await button(page, 'Clear all').click();
  await search.fill('Popular TV');
  const row = page.locator('[data-category-name="Popular TV & Netflix Shows"]');
  const include = row.getByRole('checkbox', { name: 'Popular TV & Netflix Shows', exact: true });
  const exclude = row.getByRole('checkbox', { name: 'Exclude Popular TV & Netflix Shows', exact: true });
  await include.focus();
  await page.keyboard.press('Space');
  assert(await include.isChecked(), context);
  assert(await include.evaluate((node) => getComputedStyle(node.closest('label')).outlineStyle !== 'none'), context);
  const excludeLabel = row.locator('.filter-exclude');
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await excludeLabel.tap();
  else await excludeLabel.click();
  assert(await exclude.isChecked(), context);
  await excludeLabel.click();
  assert(!await exclude.isChecked(), context);
  const geometry = await row.evaluate((node) => {
    const box = (selector) => node.querySelector(selector).getBoundingClientRect();
    const check = box('.filter-include input');
    const text = box('.filter-include span');
    const selected = box('.filter-include');
    const excluded = box('.filter-exclude');
    return check.width <= 20 && text.left - check.right <= 12 && text.left >= check.right &&
      text.right <= excluded.left && selected.height >= 44 && excluded.height >= 44;
  });
  assert(geometry, `${context} category alignment or hit target`);
  await search.fill('Cricket');
  await page.locator('[data-category-name="Cricket"] .filter-include').click();
  assert.equal(await page.locator('[name=categories]:checked').count(), 2, context);
  const mixed = page.getByRole('checkbox', { name: 'Mixed', exact: true });
  await mixed.check();
  assert.equal(await page.locator('[name=difficulties]:checked').count(), 4, context);
  await page.getByRole('checkbox', { name: 'Hard', exact: true }).uncheck();
  assert(!await mixed.isChecked(), context);
  await button(page, 'Select all').click();
  assert.equal(await page.locator('[name=categories]:checked').count(), 50, context);
  await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${context} page overflow`);
  assert(await page.locator('.filter-groups').evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
    `${context} category overflow`);
}

try {
  for (const viewport of viewports) {
    const mobile = viewport.width <= 430 || viewport.height <= 400;
    const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
    try {
      await page.goto(base);
      await page.getByRole('button', { name: /SOLO/ }).click();
      await verifyFilters(page, `Solo ${viewport.width}×${viewport.height}`);
      await page.goto(base);
      await page.getByRole('button', { name: /PARTY/ }).click();
      await page.locator('#online-entry [name=name]').fill('Layout host');
      await button(page, 'Create room').click();
      await verifyFilters(page, `Lobby ${viewport.width}×${viewport.height}`);
      await page.locator('[data-party-preset]').selectOption('casual');
      await page.locator('#host-round-options summary').click();
      assert.equal(await page.locator('[name=secondChance]').inputValue(), 'on');
      await page.locator('#host-power-settings summary').click();
      assert.equal(await page.locator('[name=powerLimit]').inputValue(), '3');
      await page.locator('#host-chaos-settings summary').click();
      await page.locator('[name=chaosLimit]').selectOption('1');
      await page.locator('[name=chaosTypes][value=safety-net]').check();
      const draft = await page.locator('#online-settings').elementHandle();
      await button(page, 'Save settings').click();
      await draft.waitForElementState('hidden');
      await page.locator('#host-round-options summary').click();
      await page.locator('#host-chaos-settings summary').click();
      assert.equal(await page.locator('[name=secondChance]').inputValue(), 'on');
      assert(await page.locator('[name=chaosTypes][value=safety-net]').isChecked());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      console.log(`${engine} Solo and lobby passed at ${viewport.width}×${viewport.height}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
