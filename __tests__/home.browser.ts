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

test('the brand reveal starts at the chosen control and cleans up after a switch', async ({ page }) => {
  const santa = page.getByRole('button', { name: 'Show Operation Santa' });
  const reveal = await santa.evaluate((button: HTMLButtonElement) => new Promise(resolve => {
    const rect = button.getBoundingClientRect();
    const root = document.documentElement;
    function started(event: AnimationEvent) {
      if (event.animationName !== 'spread-theme') return;
      document.removeEventListener('animationstart', started);
      const style = getComputedStyle(root, event.pseudoElement);
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const corner = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const animation = document.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'spread-theme')!;
      // The edge should still be on screen halfway through the reveal.
      animation.currentTime = Number(animation.effect!.getTiming().duration) / 2;
      const halfway = parseFloat(style.clipPath.slice('circle('.length));
      animation.finish();
      const end = parseFloat(style.clipPath.slice('circle('.length));
      resolve({
        target: event.pseudoElement,
        duration: style.animationDuration,
        x: Math.abs(parseFloat(style.getPropertyValue('--origin-x')) - x) < 0.1,
        y: Math.abs(parseFloat(style.getPropertyValue('--origin-y')) - y) < 0.1,
        stillVisible: halfway > 0 && halfway < corner,
        reachesCorner: Math.abs(end - corner) < 1,
      });
    }
    document.addEventListener('animationstart', started);
    button.click();
  }));
  expect(reveal).toEqual({
    target: '::view-transition-new(root)', duration: '0.55s', x: true, y: true, stillVisible: true, reachesCorner: true,
  });
  await expect(page.locator('html')).toHaveAttribute('data-brand', 'operation-santa');
  await expect(page.locator('html')).not.toHaveClass(/switching-brand/);
  await page.getByRole('button', { name: 'Next brand' }).evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(page.locator('.specimen .card-name')).toHaveText('Kooky');
  await expect(page.locator('html')).not.toHaveClass(/switching-brand/);
});

test('the arrows move the same sheets through the stack during the circular reveal', async ({ page }) => {
  const deck = page.locator('.deck');
  await expect(deck.locator('.specimen')).not.toHaveClass(/deal/);
  for (const [name, brand, forward] of [
    ['Next brand', 'Puente', true],
    ['Previous brand', 'Kooky', false],
    ['Previous brand', 'Survivor', false],
    ['Next brand', 'Kooky', true],
  ] as const) {
    const motion = await page.getByRole('button', { name, exact: true }).evaluate((button: HTMLButtonElement) => {
      const deck = document.querySelector<HTMLElement>('.deck')!;
      const positions = ['.specimen', '.middle', '.back'];
      const sheets = positions.map(selector => deck.querySelector(selector)!);
      return new Promise(resolve => {
        function started(event: AnimationEvent) {
          if (event.animationName !== 'shuffle') return;
          deck.removeEventListener('animationstart', started);
          // Sample actual stacking order on either side of the crossing.
          const animations = deck.getAnimations({ subtree: true });
          const front = getComputedStyle(deck.querySelector('.specimen')!);
          function order(progress: number) {
            for (const a of animations) {
              const { delay = 0, duration } = a.effect!.getTiming();
              a.currentTime = delay + progress * Number(duration);
            }
            const depth = sheets.map(sheet => Number(getComputedStyle(sheet).zIndex));
            return [0, 1, 2].sort((a, b) => depth[b] - depth[a]);
          }
          resolve({
            reveal: getComputedStyle(document.documentElement, '::view-transition-new(root)').animationName,
            deal: [front.animationName.split(',')[0], front.animationDuration, front.animationTimingFunction],
            moving: sheets.indexOf(event.target as Element),
            before: order(.2),
            faces: Array.from(deck.querySelectorAll('.face')).filter(face => face.checkVisibility()).length,
            after: order(.8),
            positions: positions.map(selector => sheets.indexOf(deck.querySelector(selector)!)),
          });
        }
        deck.addEventListener('animationstart', started);
        button.click();
      });
    });
    const result = forward ? [1, 2, 0] : [2, 0, 1];
    expect(motion, name).toEqual({
      reveal: 'spread-theme', deal: ['deal', '0.32s', 'ease-out'],
      moving: forward ? 0 : 2, before: [0, 1, 2], faces: 2, after: result, positions: result,
    });
    await expect(deck).not.toHaveAttribute('data-turn');
    await expect(page.locator('html')).not.toHaveClass(/switching-brand/);
    await expect(deck.getByRole('link')).toHaveAccessibleName('Explore ' + brand + ' tokens');
    await expect(deck.locator('.face:visible')).toHaveCount(1);
  }
});

test('reduced motion skips both animations and older browsers still deal the card', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const next = page.getByRole('button', { name: 'Next brand' });
  const advance = () => next.evaluate((button: HTMLButtonElement) => {
    button.click();
    const root = document.documentElement;
    const card = document.querySelector('.back')!;
    return [root.dataset.brand, root.classList.contains('switching-brand'), getComputedStyle(card).animationName.includes('shuffle')];
  });
  expect(await advance()).toEqual(['puente', false, false]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => { Object.defineProperty(document, 'startViewTransition', { value: undefined }); });
  expect(await advance()).toEqual(['altadena-bagel-co', false, true]);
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
    await expect(card.locator('.card-name')).toHaveText(label);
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
  await expect(card.locator('.card-name')).toHaveCSS('color', rgb(light.tkDliteSemanticColorTextOnBrand));
  await expect(card.locator('.card-font')).toHaveText('Plus Jakarta Sans');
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
