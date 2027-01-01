import { expect, test, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { AA_MIN, SURFACES, contrastRatio, semanticColors } from '../build/a11y/contrast.ts';

async function renderedColors(element: Locator) {
  return element.evaluate(node => {
    const style = getComputedStyle(node);
    const hex = (rgb: string) => {
      const match = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(rgb);
      if (!match) throw Error('Expected an opaque sRGB color, got ' + rgb);
      return '#' + match.slice(1).map(c => Number(c).toString(16).padStart(2, '0')).join('');
    };
    return {
      label: hex(style.color), fill: hex(style.backgroundColor),
      border: hex(style.borderTopColor), outline: hex(style.outlineColor),
    };
  });
}

for (const theme of ['kooky/default', 'survivor/default', 'survivor/jungle', 'survivor/winter-holiday']) {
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
          const { label, fill, border } = await renderedColors(button);
          expect(contrastRatio(label, fill), name + ' ' + state).toBeGreaterThanOrEqual(AA_MIN.text);
          if (name === 'primary') expect(fill).toBe(colors['action-primary' + (state === 'rest' ? '' : '-' + state)]);
          checkBoundary(name === 'secondary' ? border : fill);
        }
        await page.mouse.up();
      }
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
