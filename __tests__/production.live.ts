import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The regular suite simulates failed and delayed requests. This pass leaves
// every live request alone, including fonts, and records each rendered page.
test('all dLite pages load without request or page errors', async ({ page }, info) => {
  const manifest = JSON.parse(readFileSync('dist/web/manifest.json', 'utf8'));
  const brands = manifest.brands.filter((b: { replacedBy?: string }) => !b.replacedBy);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(`${request.url()} ${request.failure()?.errorText}`));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.url()} HTTP ${response.status()}`);
  });

  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.getByRole('link', { name: 'Explore Kooky tokens' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('home.png') });
  await page.getByRole('link', { name: 'Get the CLI' }).click();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { name: 'Install the CLI' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('cli.png') });
  await page.getByRole('navigation', { name: 'Products' }).getByRole('link', { name: 'MCP' }).click();
  await expect(page.locator('#output')).toContainText('tkDliteSemanticColorActionPrimary');
  await page.screenshot({ path: info.outputPath('mcp.png') });
  await page.getByRole('link', { name: 'Design System', exact: true }).click();
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#value')).toHaveText(/^#[a-f0-9]{6}$/i);
  await page.screenshot({ path: info.outputPath('design-system.png') });
  await page.getByRole('link', { name: 'Token catalog', exact: true }).first().click();
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#brand-select option')).toHaveCount(brands.length);
  await expect(page.locator('#brand-signature .chip')).toBeVisible();
  await page.screenshot({ path: info.outputPath('catalog.png') });
  await page.getByRole('link', { name: 'Contrast report' }).click();
  await expect(page.getByRole('article')).toHaveCount(brands.length * 2);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: info.outputPath('contrast.png') });
  expect(errors).toEqual([]);
});
