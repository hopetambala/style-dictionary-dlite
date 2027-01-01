import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const css = (file: string) => readFileSync('dist/web/operation-santa/default/' + file, 'utf8');

for (const mode of ['light', 'dark']) {
  test('Operation Santa macOS overlay follows ' + mode + ' mode and leaves other platforms unchanged', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 240 });
    await page.setContent('<main style="margin: 70px; height: 72px; background: white"></main>');
    await page.addStyleTag({ content: css(mode === 'light' ? 'variables.css' : 'variables.dark.css') });
    const root = page.locator('html');
    const variables = () => root.evaluate(node => {
      const style = getComputedStyle(node);
      return Object.fromEntries(Array.from(style)
        .filter(name => name.startsWith('--tk-dlite-semantic-'))
        .map(name => [name.slice('--tk-dlite-semantic-'.length), style.getPropertyValue(name).trim()]));
    });
    const baseline = await variables();
    await page.addStyleTag({ content: css('macos.css') });
    expect(await variables()).toEqual(baseline);
    await expect(root).toHaveCSS('font-size', '16px');
    await root.evaluate(node => node.classList.add('mac'));
    await expect(root).toHaveCSS('font-size', '13px');
    const mac = await variables();
    expect(mac).toEqual({
      ...baseline,
      'typography-font-heading': '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
      'typography-font-body': '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
      'typography-letter-spacing-tight': '0',
      'typography-letter-spacing-wide': '0',
      'typography-letter-spacing-wider': '0',
      'sizing-target-comfortable': '28px',
      'border-radius-sm': '4px',
      'border-radius-md': '7px',
      'border-radius-lg': '12px',
      'border-radius-xl': '18px',
      'color-background': baseline['color-surface-base'],
      'color-focus-ring': baseline['color-action-primary'],
      'elevation-low': baseline['elevation-floating'],
      'elevation-high': expect.stringContaining('0 18px 50px'),
    });
    // Chromium serializes equivalent black shadows as either rgba or color(srgb).
    // Compare rendered pixels against the original desktop color mixes.
    const shadow = async (value: string) => {
      await page.locator('main').evaluate((el, css) => { el.style.boxShadow = css; }, value);
      await expect(page.locator('main')).not.toHaveCSS('box-shadow', 'none');
      return page.screenshot();
    };
    const black = (percent: number) => 'color-mix(in srgb, black ' + percent + '%, transparent)';
    for (const [role, reference] of [
      ['low', '0 0 0 0.5px ' + black(10) + ', 0 1px 4px ' + black(7)],
      ['high', '0 0 0 0.5px ' + black(16) + ', 0 18px 50px ' + black(28)],
    ]) {
      const actual = await shadow('var(--tk-dlite-semantic-elevation-' + role + ')');
      expect(actual.equals(await shadow(reference)), role).toBe(true);
    }
  });
}
