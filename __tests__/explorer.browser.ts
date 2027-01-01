import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const cli = (...args: string[]) => JSON.parse(execFileSync(process.execPath, ['lib/cli.js', ...args], { encoding: 'utf8' }));

test('the actual MCP resource initializes in a sandbox with the CLI pair and no project privileges', async ({ page }) => {
  const client = new Client({ name: 'app-test', version: '1' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: ['lib/cli.js', 'mcp'] }));
  try {
    const { tools } = await client.listTools();
    const meta = tools.find(t => t.name === 'dlite_contrast')?._meta;
    expect(meta?.ui).toBeDefined();
    const uri = (meta!.ui as {resourceUri: string}).resourceUri;
    const { contents: [resource] } = await client.readResource({ uri });
    const args = { theme: 'puente/default', mode: 'dark', foreground: 'text-on-primary', background: 'action-primary-hover' };
    const response = await client.callTool({ name: 'dlite_contrast', arguments: args });
    const expected = cli('contrast', ...Object.entries(args).flatMap(([key, value]) => ['--' + key, value]));
    expect(response.structuredContent).toEqual(expected);
    const requests: string[] = [];
    page.on('request', r => requests.push(r.url()));
    await page.evaluate(({ html, response }) => {
      const frame = document.createElement('iframe');
      frame.width = '320';
      frame.sandbox.add('allow-scripts');
      window.onmessage = ({ data }) => {
        const send = (message: object) => frame.contentWindow!.postMessage({ jsonrpc: '2.0', ...message }, '*');
        if (data.method === 'ui/initialize') send({ id: data.id, result: {
          protocolVersion: data.params.protocolVersion, hostInfo: { name: 'test', version: '1' },
          hostCapabilities: {}, hostContext: { theme: 'dark' },
        } });
        if (data.method === 'ui/notifications/initialized') send({ method: 'ui/notifications/tool-result', params: response });
        if (data.method === 'tools/call') document.title = 'unexpected call';
      };
      frame.srcdoc = html;
      document.body.append(frame);
    }, { html: 'text' in resource ? resource.text : '', response });
    const app = page.frameLocator('iframe');
    await expect(app.getByLabel('Button fill')).toHaveValue(args.background);
    await expect(app.getByRole('group', { name: 'Code format' }).getByRole('button')).toHaveText(['CSS', 'React Native']);
    await expect(app.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const pair = expected.pairs[0];
    await expect(app.locator('.ratio').first()).toContainText(pair.ratio.toFixed(2) + ':1');
    await expect(app.locator('.ratio').first()).toContainText(pair.minimum + ':1');
    await expect(app.locator('.ratio').first()).toContainText(pair.level);
    await expect(app.locator('body')).toContainText(pair.bgHex);
    await expect(app.locator('body')).toContainText(expected.version);
    // A restrictive host can deny clipboard access. Selecting the value for
    // manual copying must not replace it with the feedback label.
    await app.getByRole('button', { name: 'Copy fill value' }).click();
    expect(await app.getByRole('button', { name: 'Copy fill value' }).textContent()).toContain(pair.bgHex);
    await app.getByLabel('Button label').selectOption(args.background);
    await expect(app.locator('.ratio').first()).toContainText('Fail');
    await expect(app.locator('.ratio').first()).toContainText('1.00:1');
    await app.getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(app.locator('.sample-card')).toHaveCount(2);
    expect(await app.locator('html').evaluate(el => el.scrollWidth)).toBe(320);
    expect(requests).toEqual([]);
    expect(await page.title()).not.toBe('unexpected call');
    expect(await page.pageErrors()).toEqual([]);
  } finally { await client.close(); }
});

test('playground explorer supports keyboard comparison, token search and copyable platform code', async ({ page }) => {
  await page.goto('./mcp.html#explorer');
  const app = page.frameLocator('#explorer iframe');
  await expect(app.getByLabel('Primary theme')).toHaveValue('puente/default');
  await expect(app.locator('.ratio')).toContainText('5.66:1');
  await app.getByRole('button', {name: 'Dark', exact: true}).press('Enter');
  await expect(app.locator('.ratio')).toContainText('7.05:1');
  await app.getByRole('button', { name: 'Compare', exact: true }).press('Space');
  await app.getByLabel('Compare with').selectOption('survivor/jungle');
  await expect(app.locator('.sample-card')).toHaveCount(2);
  await expect(app.locator('.sample-card').last()).toContainText('Survivor Jungle');
  await expect(app.locator('.sample-card').first()).toContainText('Plus Jakarta Sans');
  await page.context().grantPermissions(['clipboard-write','clipboard-read']);
  const read = () => page.evaluate(() => navigator.clipboard.readText());
  const token = cli('find', 'tokens', '--theme', 'puente/default', '--mode', 'dark', '--query', 'action-primary').tokens[0];
  await app.getByRole('button', { name: 'Copy fill value' }).first().click();
  await expect.poll(read).toBe(token.cssValue);
  const formats = app.getByRole('group', { name: 'Code format' });
  await expect(formats.getByRole('button')).toHaveText(['CSS', 'React Native']);
  for (const [language, key] of [['CSS', token.cssName], ['React Native', token.nativeKey]]) {
    await app.getByRole('button', { name: language, exact: true }).click();
    await app.getByRole('button', { name: 'Copy code' }).first().click();
    await expect.poll(read).toContain(key);
  }
  await app.getByLabel('Search all tokens').fill('spacing-400');
  await expect(app.locator('.token-row').first()).toContainText('1rem');
  await expect(app.locator('.token-row').first()).toContainText('tkDliteSemanticSpacing400');
  await expect(app.locator('.token-row').first()).toContainText('16');
  expect(await page.pageErrors()).toEqual([]);
});

test('a non-text report keeps its control threshold until switching back to button text', async ({ page }) => {
  await page.goto('./mcp.html#explorer');
  const frame = page.frameLocator('#explorer iframe');
  await expect(frame.locator('.ratio')).toContainText('Pass AA');
  await frame.getByLabel('Button fill').selectOption('background');
  await frame.getByLabel('Button label').selectOption('border-control');
  await expect(frame.locator('.ratio')).toContainText('4.5:1');
  await frame.getByRole('button', { name: 'Control boundary' }).click();
  await expect(frame.locator('.ratio')).toContainText('3:1');
  const report = cli('contrast', '--theme', 'puente/default', '--mode', 'light', '--foreground', 'border-control', '--background', 'background');
  await expect(frame.locator('.ratio')).toContainText(report.pairs[0].ratio.toFixed(2) + ':1');
  await frame.getByRole('button', { name: 'Button text' }).click();
  await expect(frame.locator('.ratio')).toContainText('4.5:1');
});
