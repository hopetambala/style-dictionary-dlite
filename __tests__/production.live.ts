import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The regular suite simulates failed and delayed requests. This pass leaves
// every live request alone, including fonts, and records both rendered pages.
test('the catalog and contrast report load without request or page errors', async ({ page }, info) => {
  const { brands } = JSON.parse(readFileSync('dist/web/manifest.json', 'utf8'));
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(`${request.url()} ${request.failure()?.errorText}`));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.url()} HTTP ${response.status()}`);
  });

  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page.locator('#brand-select option')).toHaveCount(brands.length);
  await expect(page.locator('#brand-signature .chip')).toBeVisible();
  await page.screenshot({ path: info.outputPath('catalog.png') });
  await page.getByRole('link', { name: 'Contrast report' }).click();
  await expect(page.getByRole('article')).toHaveCount(brands.length * 2);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: info.outputPath('contrast.png') });
  expect(errors).toEqual([]);
});
