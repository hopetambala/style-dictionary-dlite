import { expect, test } from '@playwright/test';
import { registry } from '@dlite/cli';

test.beforeEach(async ({ page }) => {
  await page.goto('./mcp.html');
  await expect(page.locator('h1')).toHaveText('dLite MCP');
});

test('token queries show the registry values, support paging and copy the tool call', async ({ page }) => {
  const run = page.getByRole('button', { name: 'Run tool' });
  const query = page.getByLabel('Token search');
  await expect(page.locator('#output')).toContainText('#1b5fdb');
  await query.fill('spacing-400');
  await page.getByLabel('Color mode').selectOption('dark');
  await run.click();
  await expect(page.locator('#output')).toContainText('1rem');
  await expect(page.locator('#output')).toContainText('tkDliteSemanticSpacing400');
  await page.locator('#payload summary').click();
  const read = async (id: string) => JSON.parse(await page.locator(id).innerText());
  const request = await read('#request-json');
  expect(request.name).toBe('dlite_find_tokens');
  expect(await read('#response-json')).toMatchObject(await registry['find tokens'].run({
    theme: 'puente/default', mode: 'dark', query: 'spacing-400', limit: String(request.arguments.limit),
  }));
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.locator('#payload button').first().click();
  expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual(request);
  await query.fill('no-such-token');
  await run.click();
  await expect(page.locator('#output')).toContainText('No matches');
  await query.fill('*');
  await query.press('Enter');
  await expect(page.getByRole('status')).toHaveText(/^1–5 of \d+ tokens$/);
  const first = await page.locator('#output').innerText();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByRole('status')).toHaveText(/^6–10 of \d+ tokens$/);
  await expect(page.locator('#output')).not.toHaveText(first, { useInnerText: true });
  expect((await read('#request-json')).arguments.offset).toBe(request.arguments.limit);
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect(page.locator('#output')).toHaveText(first, { useInnerText: true });
});

test('themes link to token search and contrast outcomes follow the selected pair', async ({ page }) => {
  const tools = page.getByLabel('Choose a tool');
  const run = page.getByRole('button', { name: 'Run tool' });
  await tools.selectOption('dlite_list_themes');
  await page.getByLabel('Filter by brand').selectOption('survivor');
  await run.click();
  await expect(page.locator('#output button')).toHaveCount(3);
  await page.getByRole('button', { name: /Survivor Jungle/ }).click();
  await expect(page.getByLabel('Catalog theme')).toHaveValue('survivor/jungle');
  await tools.selectOption('dlite_contrast');
  await page.getByLabel('Catalog theme').selectOption('puente/default');
  await page.getByLabel('Color mode').selectOption('dark');
  await run.click();
  await expect(page.locator('#output')).toContainText('7.05:1');
  await expect(page.locator('#output')).toContainText('AAA');
  await page.getByLabel('Catalog theme').selectOption('kooky/default');
  await page.getByLabel('Color mode').selectOption('light');
  await run.click();
  await expect(page.locator('#output')).toContainText('6.82:1 · AA');
  await page.getByLabel('Catalog theme').selectOption('survivor/default');
  await run.click();
  await expect(page.locator('#output')).toContainText('5.07:1 · AA');
  await page.getByLabel('Catalog theme').selectOption('sneaks/default');
  await page.getByLabel('Contrast pair').selectOption('text-tertiary/background');
  await run.click();
  await expect(page.locator('#output')).toContainText('4.75:1 · AA');
  await page.getByLabel('Color mode').selectOption('dark');
  await page.getByLabel('Contrast pair').selectOption('text-link/surface-raised');
  await run.click();
  await expect(page.locator('#output')).toContainText('4.52:1 · AA');
  await expect(page.locator('#output')).toContainText('#ff0000 on #161616');
});

test('every registered tool has a working example and project checks show drift', async ({ page }) => {
  const tools = page.getByLabel('Choose a tool');
  const names = Object.keys(registry).map(name => 'dlite_' + name.replaceAll(' ', '_'));
  expect(await tools.locator('option').evaluateAll(nodes => nodes.map(o => (o as HTMLOptionElement).value).sort())).toEqual(names.sort());
  const run = page.getByRole('button', { name: 'Run tool' });
  for (const name of names) {
    await tools.selectOption(name);
    await run.click();
    await expect(page.locator('#request-json')).toContainText(name);
    expect(JSON.parse(await page.locator('#response-json').textContent() ?? '{}').version).toBe('preview');
  }
  await tools.selectOption('dlite_check');
  await page.getByLabel('Sample output').selectOption('edited');
  await run.click();
  await expect(page.locator('#output')).toContainText('Changed web/studio/default/variables.css');
  await tools.selectOption('dlite_lint');
  await run.click();
  await expect(page.locator('#output')).toContainText('text-primary on background');
  await page.getByLabel('Sample output').selectOption('clean');
  await run.click();
  await expect(page.locator('#output')).toContainText('Passed');
});

test('search reaches the playground from both guides and the mobile layout fits', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 820 });
  for (const file of ['cli', 'design-system']) {
    await page.goto('./' + file + '.html');
    await page.getByRole('button', { name: 'Search docs' }).click();
    await page.getByRole('searchbox').fill('playground');
    await page.getByRole('dialog').getByRole('link', { name: /Tool playground MCP/ }).click();
    await expect(page).toHaveURL(/mcp\.html#playground$/);
  }
  await page.getByLabel('Site brand').selectOption('sneaks');
  await expect(page.locator('#theme')).toHaveValue('sneaks');
  await page.locator('#payload summary').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole('link', { name: 'dlite_contrast', exact: true }).click();
  await expect(page.locator('.specimen')).toHaveText('Aa');
  await expect(page.locator('.specimen')).toHaveCSS('white-space', 'nowrap');
  await page.getByRole('link', { name: 'dlite_scaffold_component', exact: true }).click();
  await page.getByLabel('Component name').fill('item-card');
  await page.getByRole('button', { name: 'Run tool' }).click();
  await expect(page.locator('#output')).toContainText('components/item-card/item-card.css');
  await expect(page.locator('#output button')).toHaveCount(2);
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByLabel('Token search')).toHaveValue('action-primary');
  expect(await page.pageErrors()).toEqual([]);
});

test('remote setup provides the public catalog URL without requiring npm', async ({ page }) => {
  await page.goto('./mcp.html#connect');
  await expect(page.locator('#connect')).toContainText('Claude.ai');
  await expect(page.locator('#connect code').first()).toHaveText('https://dlite-mcp.vercel.app/mcp');
});
