import { expect, test, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { AA_MIN, SURFACES, contrastRatio, semanticColors } from '../build/a11y/contrast.ts';

async function renderedColors(element: Locator, surfaces: string[] = []) {
  return element.evaluate((node, backgrounds) => {
    const style = getComputedStyle(node);
    const hex = (rgb: string) => {
      const match = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(rgb);
      if (!match) throw Error('Expected an opaque sRGB color, got ' + rgb);
      return '#' + match.slice(1).map(c => Number(c).toString(16).padStart(2, '0')).join('');
    };
    // Sneaks secondary buttons use translucent red. Measure what the browser
    // paints over each surface before checking the label against that fill.
    const fills = (background: string) => {
      if (!background.startsWith('rgba(')) return [hex(background)];
      if (!backgrounds.length) throw Error('Missing surface for ' + background);
      const ctx = document.createElement('canvas').getContext('2d')!;
      return backgrounds.map(surface => {
        ctx.fillStyle = surface;
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return hex(`rgb(${r}, ${g}, ${b})`);
      });
    };
    return {
      label: hex(style.color), fills: fills(style.backgroundColor),
      border: hex(style.borderTopColor), outline: hex(style.outlineColor),
    };
  }, surfaces);
}

test('homepage cards use each brand surface with readable lettering', async ({ page }) => {
  const { brands } = JSON.parse(readFileSync('dist/web/manifest.json', 'utf8'));
  await page.goto('./');
  const card = page.locator('.specimen');
  for (const { path, label } of brands) {
    if (!path.endsWith('/default')) continue;
    await page.getByRole('button', { name: 'Show ' + label, exact: true }).click();
    await expect(card.locator('.card-name')).toHaveText(label);
    const colors = semanticColors(readFileSync(`dist/web/${path}/variables.css`, 'utf8'));
    const { fills: [background], label: ink } = await renderedColors(card);
    expect(background, label).toBe(colors.brand);
    expect(contrastRatio(ink, background), label).toBeGreaterThanOrEqual(AA_MIN.text);
    expect(ink, label).toBe(colors['text-on-brand']);
  }
});

test('catalog radius labels use the primary action pair at full opacity', async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto('./catalog.html?brand=puente/default');
  const sample = page.locator('.radius-sample').first();
  for (const mode of ['light', 'dark']) {
    await page.selectOption('#mode-select', mode);
    await expect(page.locator('#brand-signature .chip')).toHaveText(`puente / default / ${mode}`);
    const file = mode === 'light' ? 'variables.css' : 'variables.dark.css';
    const colors = semanticColors(readFileSync(`dist/web/puente/default/${file}`, 'utf8'));
    await expect(sample).toHaveCSS('opacity', '1');
    const { fills: [fill] } = await renderedColors(sample);
    const { label } = await renderedColors(sample.locator('span'), [fill]);
    expect(fill).toBe(colors['action-primary']);
    expect(label).toBe(colors['text-on-primary']);
    expect(contrastRatio(label, fill)).toBeGreaterThanOrEqual(AA_MIN.text);
  }
});

for (const theme of ['operation-santa/default', 'kooky/default', 'sneaks/default', 'survivor/default', 'survivor/jungle', 'survivor/winter-holiday']) {
  for (const mode of ['light', 'dark']) {
    test(`${theme} ${mode} renders readable buttons and visible control boundaries`, async ({ page }) => {
      const css = (file: string) => readFileSync(`dist/web/${theme}/${file}.css`, 'utf8');
      const variables = css(mode === 'light' ? 'variables' : 'variables.dark');
      const colors = semanticColors(variables);
      const variants = ['primary', 'success', 'danger', 'secondary'];
      await page.setContent(`
        <style>${variables}${css('components')} * { transition: none !important; }</style>
        ${variants.map(v => `<button class="cl-dlite-btn cl-dlite-btn-${v}">${v}</button>`).join('')}
        <input class="cl-dlite-input">
        <span class="cl-dlite-badge-warning">Low stock</span>
      `);
      function checkBoundary(hex: string) {
        for (const surface of SURFACES) {
          expect(contrastRatio(hex, colors[surface]), hex + ' on ' + surface).toBeGreaterThanOrEqual(AA_MIN['non-text']);
        }
      }
      for (const name of variants) {
        const button = page.getByRole('button', { name });
        for (const state of ['rest', 'hover', 'active']) {
          if (state === 'hover') await button.hover();
          if (state === 'active') await page.mouse.down();
          const { label, fills, border } = await renderedColors(button, SURFACES.map(s => colors[s]));
          for (const fill of fills) {
            expect(contrastRatio(label, fill), name + ' ' + state).toBeGreaterThanOrEqual(AA_MIN.text);
            if (name === 'primary') expect(fill).toBe(colors['action-primary' + (state === 'rest' ? '' : '-' + state)]);
            checkBoundary(name === 'secondary' ? border : fill);
          }
        }
        await page.mouse.up();
      }
      const badge = await renderedColors(page.getByText('Low stock'));
      expect(badge.label).toBe(colors['feedback-warning-fg']);
      expect(badge.fills).toEqual([colors['feedback-warning-bg']]);
      const input = page.getByRole('textbox');
      await input.focus();
      await expect(input).toHaveCSS('outline-style', 'solid');
      const { border, outline } = await renderedColors(input);
      expect(border).toBe(colors['border-control']);
      expect(outline).toBe(colors['focus-ring']);
      checkBoundary(border);
      checkBoundary(outline);
    });
  }
}
