import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { brands }: { brands: { path: string; label: string }[] } =
  JSON.parse(readFileSync('dist/web/manifest.json', 'utf8'));

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto('./');
});

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

test('illustrated cards link to the matching brand in the catalog', async ({ page }) => {
  const card = page.locator('.specimen');
  const next = page.getByRole('button', { name: 'Next brand' });
  const defaults = brands.filter(b => b.path.endsWith('/default'));
  await expect(page.locator('#indicators button')).toHaveCount(defaults.length);
  await expect(card).toHaveAccessibleName('Explore Kooky tokens');
  await page.getByRole('button', { name: 'Previous brand' }).click();
  await expect(card).toHaveAccessibleName('Explore Survivor tokens');
  await next.click();
  await expect(card).toHaveAccessibleName('Explore Kooky tokens');
  for (const { label, path } of defaults) {
    await page.getByRole('button', { name: 'Show ' + label, exact: true }).click();
    await expect(card).toHaveAttribute('href', './catalog.html?brand=' + path);
    await expect(card.locator('#brand')).toHaveText(label);
    await card.locator('img').evaluate((img: HTMLImageElement) => img.decode());
  }
  await card.click();
  await expect(page.locator('#brand-signature .chip')).toHaveText('survivor / default / light');
  await page.getByRole('link', { name: '← dLite' }).click();
  await expect(page.getByRole('link', { name: 'Explore tokens', exact: true })).toBeVisible();
});

test('mobile product navigation separates planned MCP from the CLI quickstart', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator('body')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.getByRole('link', { name: 'MCP' }).click();
  await expect(page.getByRole('heading', { name: 'MCP Planned' })).toBeInViewport();
  await page.getByRole('link', { name: 'Get the CLI' }).click();
  await expect(page.getByRole('heading', { name: 'dLite CLI' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.getByRole('button', { name: 'Copy' }).first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npm install style-dictionary-dlite-tokens "style-dictionary@^5.3.3"');
});
