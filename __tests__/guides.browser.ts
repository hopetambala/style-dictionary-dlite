import { registry } from '@dlite/cli';
import { expect, test } from '@playwright/test';

test('the built CLI reference links to one usable guide for each current command', async ({ page }) => {
  await page.goto('./cli.html');
  const names = Object.keys(registry).sort();
  const sections = page.locator('main section[data-command]');
  expect((await sections.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-command')))).sort()).toEqual(names);
  expect((await page.locator('#commands tbody a').allTextContents()).sort()).toEqual(names);
  for (const [name, command] of Object.entries(registry)) {
    const section = page.locator('section[data-command="' + name + '"]');
    await expect(section.locator('h2')).toHaveText(name);
    await expect(section.locator('p').first()).toBeVisible();
    const slug = await section.getAttribute('id');
    await expect(page.locator('#commands').getByRole('link', { name, exact: true })).toHaveAttribute('href', '#' + slug);
    const examples = (await section.locator('pre code').allTextContents()).join('\n');
    const usage = 'npx dlite-tokens ' + name;
    expect(examples.split('\n').some(line => line === usage || line.startsWith(usage + ' ')), name).toBe(true);
    for (const [key, field] of Object.entries(command.fields)) {
      if (field !== 'argument') expect(examples, name).toContain('--' + key);
    }
  }
});

test('switching brands updates the homepage, both guides and the live token sample', async ({ page }) => {
  await page.goto('./');
  const root = page.locator('html');
  const next = page.getByRole('button', { name: 'Next brand' });
  await next.click();
  await expect(root).toHaveAttribute('data-brand', 'puente');
  await expect(page.locator('h1')).toHaveCSS('font-family', /Plus Jakarta Sans/);
  await expect(page.locator('.logo')).toHaveCSS('font-family', /Plus Jakarta Sans/);
  await expect(page.locator('.primary')).toHaveCSS('background-color', 'rgb(27, 95, 219)');
  await page.getByRole('link', { name: 'Design System docs' }).click();
  await expect(page.locator('#theme')).toHaveValue('puente');
  await expect(page.locator('#value')).toHaveText('#1b5fdb');
  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('#value')).toHaveText(/^#[0-9a-f]{6}$/i);
  await expect(page.locator('#value')).not.toHaveText('#1b5fdb');
  await expect(page.locator('#web pre').first()).toContainText('puente/default/variables.dark.css');
  await page.locator('#theme').selectOption('sneaks');
  await expect(page.locator('#react-native pre').first()).toContainText('rn/sneaks/default');
  await page.getByRole('navigation', { name: 'Products' }).getByText('CLI').click();
  await expect(page.locator('h1')).toHaveCSS('font-family', /Space Grotesk/);
  await page.locator('.logo').click();
  await expect(page.locator('#brand')).toHaveText('Sneaks');
  await page.getByRole('button', { name: 'Reset to dLite' }).click();
  await expect(page.locator('h1')).toHaveCSS('font-family', /Newsreader/);
});

test('search finds commands across guides and mobile examples use valid project names', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./design-system.html');
  await page.getByRole('button', { name: 'Search docs' }).click();
  await page.getByRole('searchbox').fill('scaffold component');
  await page.getByRole('dialog').getByRole('link', { name: /scaffold component CLI/ }).click();
  await expect(page).toHaveURL(/cli\.html#scaffold-component$/);
  await expect(page.locator('#scaffold-component h2')).toBeInViewport();
  await page.locator('#jump').selectOption('quickstart');
  const project = page.locator('#project');
  await project.fill('river-shop');
  await expect(page.locator('#workflow')).toContainText('brand/river-shop.tokens.json');
  await expect(page.locator('#config pre').first()).toContainText('/river-shop/default/');
  await project.fill('puente');
  await expect(project).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#workflow')).toContainText('brand/acme.tokens.json');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('guides only reference known commands and valid sections', async ({ page }) => {
  const pages = ['cli.html', 'design-system.html', 'mcp.html'];
  const targets = new Set<string>();
  const links: string[] = [];
  for (const file of pages) {
    await page.goto('./' + file);
    const sections = await page.locator('main section').evaluateAll(nodes => nodes.map(node => node.id));
    expect(new Set(sections).size).toBe(sections.length);
    for (const id of sections) targets.add(file + '#' + id);
    links.push(...await page.locator('a[href*="#"]').evaluateAll(nodes =>
      nodes.map(node => new URL((node as HTMLAnchorElement).href))
        .map(url => url.pathname.split('/').pop() + url.hash)));
    for (const example of await page.locator('main pre code').allTextContents()) {
      for (const line of example.split('\n')) {
        if (!line.startsWith('npx dlite-tokens ')) continue;
        const usage = line.slice('npx dlite-tokens '.length);
        if (['--help', '--version', '-h', '-v'].includes(usage)) continue;
        if (usage.startsWith('mcp ')) {
          expect(usage).toMatch(/^mcp (config (codex|claude|cursor|vscode|generic)( --root \.)?|--help|--http)$/);
          continue;
        }
        expect(Object.keys(registry).some(cmd => usage === cmd || usage.startsWith(cmd + ' ')), line).toBe(true);
      }
    }
  }
  for (const link of links) {
    if (pages.includes(link.split('#')[0])) expect(targets.has(link), link).toBe(true);
  }
});

test('CLI guide shows MCP release, copyable hosted setup and local permissions', async ({ page }) => {
  const url = 'https://dlite-mcp.vercel.app/mcp';
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./cli.html');
  const install = page.locator('#install');
  await expect(install).toContainText('0.5.5');
  await expect(install).toContainText('style-dictionary-dlite-tokens@latest');
  await install.getByRole('link', { name: 'hosted MCP setup' }).click();
  await expect(page).toHaveURL(/cli\.html#mcp$/);
  const setup = page.locator('#mcp');
  await expect(setup.locator('pre code').first()).toHaveText(url);
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
  await setup.getByRole('button', { name: 'Copy' }).first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await expect(setup.getByRole('link', { name: 'Claude.ai connectors' })).toHaveAttribute('href', 'https://claude.ai/settings/connectors');
  for (const phrase of ['No sign-in', 'Streamable HTTP', 'codex mcp add dlite --url ' + url,
    'claude mcp add --transport http dlite ' + url, 'dlite_list_themes', 'dlite_find_tokens', 'dlite_contrast']) {
    await expect(setup).toContainText(phrase);
  }
  const cursor = await setup.locator('pre[data-file=".cursor/mcp.json"] code').innerText();
  expect(JSON.parse(cursor)).toEqual({ mcpServers: { dlite: { type: 'http', url } } });
  await expect(page.locator('#local-mcp')).toContainText('--allow-write');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
