import { expect, test, type Locator, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { CONTRAST_PAIRS } from '../build/a11y/contrast.ts';

const manifest: { brands: { path: string; label: string; replacedBy?: string }[] } =
  JSON.parse(readFileSync('dist/web/manifest.json', 'utf8'));
const brands = manifest.brands.filter(b => !b.replacedBy);

test.beforeEach(async ({ page }) => {
  // Exercise the bundled assets without depending on Google Fonts in CI.
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto('./catalog.html');
  await expect(page.locator('#brand-signature .chip')).toBeVisible();
});

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

async function expectColors(element: Locator, path: string, mode: string) {
  const file = mode === 'dark' ? 'variables.dark.css' : 'variables.css';
  const css = readFileSync(`dist/web/${path}/${file}`, 'utf8');
  for (const token of ['background', 'action-primary']) {
    const name = `--tk-dlite-semantic-color-${token}`;
    const value = css.match(new RegExp(`${name}:\\s*([^;]+)`))![1];
    await expect(element).toHaveCSS(name, value);
  }
}

async function expectTheme(page: Page, path: string, mode: string) {
  await expect(page.locator('#brand-signature .chip')).toHaveText(`${path.replace('/', ' / ')} / ${mode}`);
  await expectColors(page.locator('html'), path, mode);
  const fonts = await page.locator('#token-fonts').textContent();
  if (existsSync(`dist/web/${path}/fonts/fonts.css`)) {
    expect(fonts).toContain(`web/${path.split('/')[0]}/fonts/`);
  } else {
    expect(fonts).toBe('');
  }
}

test('Winter Holiday bookmarks open Operation Santa and the picker shows only the new entry', async ({ page }) => {
  await page.goto('./catalog.html?brand=survivor/winter-holiday');
  await expectTheme(page, 'operation-santa/default', 'light');
  await expect(page.locator('#brand-signature .hero')).toHaveText('Operation Santa');
  await expect(page.getByRole('option', { name: 'Survivor Winter Holiday' })).toHaveCount(0);
  await expect(page.locator('html')).toHaveCSS('--tk-dlite-semantic-color-action-primary', '#1f4d38');
  await expect(page.locator('html')).toHaveCSS('--tk-dlite-semantic-color-background', '#f7f6f2');
  await page.goto('./contrast.html?brand=survivor/winter-holiday');
  await expect(page.locator('#brand')).toHaveValue('operation-santa/default');
  await expect(page.getByRole('article')).toHaveCount(2);
});

test('the preview renders every bundled theme in light and dark', async ({ page }) => {
  await expect(page.locator('#brand-select option')).toHaveText(brands.map(b => b.label));
  for (const { path } of brands) {
    await page.selectOption('#brand-select', path);
    await expectTheme(page, path, 'light');
    await page.selectOption('#mode-select', 'dark');
    await expectTheme(page, path, 'dark');
    await page.selectOption('#mode-select', 'light');
    await expectTheme(page, path, 'light');
  }
  for (const sample of ['.semantic-card', '.swatch', '.spacing-item', '.type-sample', '.radius-sample', '.elevation-sample']) {
    await expect(page.locator(sample).first()).toBeVisible();
  }
  await page.context().grantPermissions(['clipboard-write']);
  const card = page.locator('.semantic-card').first();
  await card.click();
  await expect(page.locator('#toast')).toHaveText(`Copied: ${await card.locator('.var-name').textContent()}`);
});

test('semantic color cards explain Puente roles and clear them on a brand switch', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.selectOption('#brand-select', 'puente/default');
  const description = (name: string) => page.locator('.semantic-card')
    .filter({ has: page.getByText(name, { exact: true }) }).locator('.description');
  for (const mode of ['light', 'dark']) {
    await page.selectOption('#mode-select', mode);
    await expectTheme(page, 'puente/default', mode);
    await expect(description('brand')).toContainText("Butter yellow, Puente's signature color.");
    await expect(description('primary')).toContainText('Base interactive color.');
    await expect(description('brand')).toBeVisible();
    await expect(description('primary')).toBeVisible();
    await expect(description('background')).toHaveCount(0);
  }
  await page.context().grantPermissions(['clipboard-write']);
  await description('brand').click();
  await expect(page.locator('#toast')).toHaveText('Copied: --tk-dlite-semantic-color-brand');
  await page.selectOption('#brand-select', 'kooky/default');
  await expectTheme(page, 'kooky/default', 'dark');
  await expect(description('brand')).toHaveCount(0);
  await expect(description('primary')).toHaveCount(0);
});

test('a failed stylesheet keeps the previous theme intact and can be retried', async ({ page }) => {
  await page.route('**/variables.dark.css', route => route.fulfill({ status: 503 }), { times: 1 });
  await page.selectOption('#mode-select', 'dark');
  await expect(page.getByRole('alert')).toContainText('503');
  await expectTheme(page, brands[0].path, 'light');
  await page.selectOption('#mode-select', 'light');
  await page.selectOption('#mode-select', 'dark');
  await expectTheme(page, brands[0].path, 'dark');
  await expect(page.getByRole('alert')).toBeEmpty();
});

for (const file of ['variables.dark.css', 'variables.css', 'fonts/fonts.css']) {
  test(`late ${file} cannot overwrite a newer selection`, async ({ page }) => {
    // Hold one response until the user has switched away and the new theme is visible.
    const url = `**/web/kooky/default/${file}`;
    let release!: () => void;
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route(url, async route => {
      await held;
      await route.continue();
    });
    const switchMode = file === 'variables.dark.css';
    if (switchMode) {
      await page.selectOption('#mode-select', 'dark');
      await expectTheme(page, brands[0].path, 'dark');
    }
    const requested = page.waitForRequest(url);
    await page.selectOption('#brand-select', 'kooky/default');
    const request = await requested;

    const finalPath = switchMode ? 'kooky/default' : 'puente/default';
    if (switchMode) await page.selectOption('#mode-select', 'light');
    else await page.selectOption('#brand-select', finalPath);
    await expectTheme(page, finalPath, 'light');

    const finished = page.waitForEvent('requestfinished', r => r === request);
    release();
    await finished;
    // Let the browser process the late response and paint any resulting updates.
    await page.evaluate(() => new Promise<void>(done => {
      requestAnimationFrame(() => requestAnimationFrame(() => done()));
    }));
    await expectTheme(page, finalPath, 'light');
  });
}

test('the contrast report lists both modes, filters results and links back', async ({ page }) => {
  await page.getByRole('link', { name: 'Contrast report' }).click();
  const panels = page.getByRole('article');
  await expect(panels).toHaveCount(brands.length * 2);
  for (const { path, label } of brands) {
    await page.selectOption('#brand', path);
    await expect(panels).toHaveCount(2);
    for (const mode of ['light', 'dark']) {
      const panel = page.getByRole('article', { name: `${label} ${mode}`, exact: true });
      await expectColors(panel, path, mode);
      await expect(panel.locator('.cell .num').first()).toHaveText(/\d+\.\d+/);
    }
  }
  await page.selectOption('#brand', '');
  await expect(panels).toHaveCount(brands.length * 2);
  const passes = page.locator('tr.pass');
  const failures = page.locator('tr.fail');
  await expect(failures).toHaveCount(0);
  await expect(page.locator('.cell')).toHaveCount(brands.length * 2 * CONTRAST_PAIRS.length);
  await expect(page.locator('.cell[aria-label^="text-on-brand on brand:"]')).toHaveCount(brands.length * 2);
  await page.getByLabel('Show failures only').check();
  await expect(passes.first()).toBeHidden();
  await expect(page.locator('.cell:visible')).toHaveCount(0);
  await page.getByLabel('Show failures only').uncheck();
  await expect(passes.first()).toBeVisible();
  await page.getByRole('link', { name: /Token preview/ }).click();
  await expect(page.locator('#brand-select option')).toHaveCount(brands.length);
});
