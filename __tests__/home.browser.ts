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

test('the hero links to the npm package and copies its install command', async ({ page }) => {
  const { name } = JSON.parse(readFileSync('package.json', 'utf8'));
  const hero = page.locator('.hero');
  const link = hero.getByRole('link', { name: name + ' on npm' });
  await expect(link).toBeInViewport();
  await expect(link).toHaveAttribute('href', 'https://www.npmjs.com/package/' + name);
  await expect(hero.locator('code')).toHaveText('npm i ' + name);
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(link).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
  await hero.getByRole('button', { name: 'Copy install command' }).click();
  await expect(hero.getByRole('status')).toHaveText('Copied!');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npm i ' + name);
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

test('Operation Santa uses its brand and label tokens on the front card', async ({ page }) => {
  const { light } = await import('../dist/rn/operation-santa/default/light.js');
  await page.getByRole('button', { name: 'Show Operation Santa' }).click();
  const card = page.locator('.specimen');
  const rgb = (hex: string) => 'rgb(' + hex.slice(1).match(/../g)!.map(n => parseInt(n, 16)).join(', ') + ')';
  await expect(card).toHaveCSS('background-color', rgb(light.tkDliteSemanticColorBrand));
  await expect(card.locator('#brand')).toHaveCSS('color', rgb(light.tkDliteSemanticColorTextOnBrand));
  await expect(card.locator('#font')).toHaveText('Plus Jakarta Sans');
  await card.click();
  await expect(page.locator('#brand-select')).toHaveValue('operation-santa/default');
});

test('mobile product navigation opens MCP setup and keeps the CLI quickstart accessible', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator('body')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await expect(page.getByRole('navigation', { name: 'Products' }).getByRole('link', { name: 'MCP' })).toHaveAttribute('href', './mcp.html');
  await page.getByRole('link', { name: 'Connect an assistant' }).click();
  await expect(page.getByRole('heading', { name: 'Connect an MCP client' })).toBeInViewport();
  for (const name of ['codex', 'claude', 'cursor', 'vscode']) {
    await expect(page.locator('#connect')).toContainText('mcp config ' + name);
  }
  await page.locator('.logo').click();
  await page.getByRole('link', { name: 'Get the CLI' }).click();
  await expect(page.getByRole('heading', { name: 'dLite CLI' })).toBeVisible();
  // The static heading appears before the guide hydrates its controls and examples.
  await expect(page.getByRole('button', { name: 'Copy' }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.getByRole('button', { name: 'Copy' }).first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npm install style-dictionary-dlite-tokens@latest "style-dictionary@^5.3.3"');
});
