import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { catalogHttp } from '../lib/mcp/http.js';

const cli = path.resolve('lib/cli.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-mcp-test-'));
const root = fs.realpathSync(fs.mkdirSync(path.join(tmp, 'my project'), { recursive: true })!);
const host = '127.0.0.1';
const origin = 'https://editor.example';
const http = catalogHttp(host, [origin]);
let endpoint: URL;
const catalog = ['dlite_contrast', 'dlite_find_tokens', 'dlite_list_themes'];
const clients: Client[] = [];

beforeAll(async () => {
  await new Promise<void>(resolve => http.listen(0, host, resolve));
  const address = http.address();
  if (!address || typeof address === 'string') throw new Error('Missing test address');
  endpoint = new URL('http://' + host + ':' + address.port + '/mcp');
});
afterAll(async () => {
  await Promise.all(clients.map(c => c.close()));
  http.closeAllConnections();
  await new Promise<void>(resolve => http.close(() => resolve()));
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function connect(args: string[] | 'http', mode: 'auto' | 'legacy' = 'legacy') {
  const client = new Client({ name: 'dlite-test', version: '1' }, { versionNegotiation: { mode } });
  clients.push(client);
  await client.connect(args === 'http' ? new StreamableHTTPClientTransport(endpoint)
    : new StdioClientTransport({ command: process.execPath, args: [cli, 'mcp', ...args], cwd: tmp }));
  return client;
}

async function denied(client: Client, name: string, args: Record<string, unknown>) {
  let result;
  try {
    result = await client.callTool({ name, arguments: args });
  } catch (error) {
    // Protocol errors are valid for unknown tools and invalid arguments.
    expect(error).toMatchObject({ code: expect.any(Number) });
    return;
  }
  expect(result.isError, name).toBe(true);
  expect(JSON.stringify(result.content)).not.toContain(root);
}

test.each(['legacy', 'auto'] as const)('%s clients discover identical public tools and results over both transports', async mode => {
  const stdio = await connect([], mode);
  const remote = await connect('http', mode);
  for (const client of [stdio, remote]) {
    expect(client.getProtocolEra()).toBe(mode === 'auto' ? 'modern' : 'legacy');
    const { tools } = await client.listTools();
    expect(tools.map(t => t.name).sort()).toEqual(catalog);
    expect(tools.every(t => t.annotations?.readOnlyHint)).toBe(true);
    const { resources } = await client.listResources();
    expect(resources).toHaveLength(1);
    const [{ uri, mimeType }] = resources;
    expect(uri).toMatch(/^ui:\/\/dlite\//);
    expect(mimeType).toBe('text/html;profile=mcp-app');
    expect(tools.find(t => t.name === 'dlite_contrast')?._meta?.ui).toMatchObject({ resourceUri: uri });
    const { contents } = await client.readResource({ uri });
    expect(contents[0]).toMatchObject({ uri, mimeType, text: expect.stringContaining('dLite') });
    await expect(client.readResource({ uri: 'ui://dlite/other.html' })).rejects.toThrow();
    await denied(client, 'dlite_build', { brand: 'evil.tokens.json', out: 'generated' });
    await denied(client, 'dlite_lint', { css: 'private.css' });
    const input = { theme: 'puente/default', mode: 'dark', query: 'spacing-400' };
    for (const invalid of [{ theme: '../unknown' }, { mode: 'noon' }, { limit: 51 }, { root }, { query: '' }]) {
      await denied(client, 'dlite_find_tokens', { ...input, ...invalid });
    }
  }
  const selection = { theme: 'puente/default', mode: 'dark' };
  for (const request of [
    { name: 'dlite_list_themes', arguments: { brand: 'survivor' } },
    { name: 'dlite_find_tokens', arguments: { ...selection, query: 'tkDliteSemanticSpacing400' } },
    { name: 'dlite_contrast', arguments: { ...selection, foreground: 'text-on-primary', background: 'action-primary' } },
  ]) {
    const local = await stdio.callTool(request);
    expect(local.isError).toBeFalsy();
    expect((await remote.callTool(request)).structuredContent).toEqual(local.structuredContent);
    if (request.name === 'dlite_find_tokens') {
      expect(local.structuredContent).toMatchObject({ tokens: [{ cssValue: '1rem', nativeValue: 16 }] });
    }
  }
});

test('HTTP validates origins, paths and body sizes', async () => {
  expect((await fetch(endpoint, { headers: { Origin: 'https://untrusted.example' } })).status).toBe(403);
  const preflight = await fetch(endpoint, { method: 'OPTIONS', headers: { Origin: origin } });
  expect(preflight.headers.get('access-control-allow-origin')).toBe(origin);
  expect((await fetch(new URL('/other', endpoint))).status).toBe(404);
  expect((await fetch(endpoint, { method: 'POST', body: 'x'.repeat(65537) })).status).toBe(413);
});

test('a read-only project never accepts direct calls to write tools', async () => {
  const client = await connect(['--root', root]);
  const { tools } = await client.listTools();
  expect(tools.map(t => t.name).sort()).toEqual([...catalog, 'dlite_check', 'dlite_lint'].sort());
  for (const name of ['dlite_scaffold_brand', 'dlite_scaffold_component']) await denied(client, name, { name: 'blocked', out: '.' });
  expect(fs.readdirSync(root)).toEqual([]);
});

test('a project root replaced by a symlink cannot redirect later writes', async () => {
  const selected = path.join(tmp, 'selected');
  const outside = path.join(tmp, 'other');
  fs.mkdirSync(selected);
  fs.mkdirSync(outside);
  const client = await connect(['--root', selected, '--allow-write']);
  fs.rmdirSync(selected);
  fs.symlinkSync(outside, selected, 'junction');
  await denied(client, 'dlite_scaffold_brand', { name: 'redirected', out: 'sub' });
  expect(fs.readdirSync(outside)).toEqual([]);
});

test('write mode checks paths, configuration, nested destinations, limits and scaffold exclusivity', async () => {
  const client = await connect(['--root', root, '--allow-write']);
  const scaffold = { name: 'local', out: '.' };
  const build = { brand: 'local.tokens.json', out: 'out' };
  const call = (name: string, args: Record<string, unknown>) => client.callTool({ name, arguments: args });
  await denied(client, 'dlite_scaffold_brand', { ...scaffold, out: '..' });
  await denied(client, 'dlite_scaffold_brand', { ...scaffold, out: tmp });
  await denied(client, 'dlite_scaffold_brand', { ...scaffold, template: '../bad' });
  expect((await call('dlite_scaffold_brand', scaffold)).isError).toBeFalsy();
  await denied(client, 'dlite_scaffold_brand', scaffold);
  await denied(client, 'dlite_lint', { css: 'local.tokens.json' });
  fs.writeFileSync(path.join(root, 'large.css'), 'x'.repeat(2097153));
  await denied(client, 'dlite_lint', { css: 'large.css' });
  const config = path.join(root, 'dlite.config.json');
  fs.writeFileSync(config, JSON.stringify({ build: { ...build, out: '../outside' } }));
  await denied(client, 'dlite_build', {});
  fs.unlinkSync(config);
  fs.symlinkSync(path.join(tmp, 'absent'), config);
  await denied(client, 'dlite_build', build);
  fs.unlinkSync(config);
  const link = path.join(root, 'out/web/local');
  fs.mkdirSync(path.dirname(link), { recursive: true });
  fs.symlinkSync(tmp, link, 'junction');
  await denied(client, 'dlite_check', build);
  await denied(client, 'dlite_build', build);
  expect(fs.existsSync(path.join(root, 'out/rn'))).toBe(false);
  fs.unlinkSync(link);
  const other = path.join(root, 'out/rn/local/default/.tmp/keep');
  fs.mkdirSync(path.dirname(other), { recursive: true });
  fs.writeFileSync(other, 'untouched');
  const results = await Promise.all([call('dlite_build', build), call('dlite_build', build)]);
  expect(results.every(r => !r.isError)).toBe(true);
  expect(fs.readFileSync(other, 'utf8')).toBe('untouched');
  expect((await call('dlite_check', build)).structuredContent).toMatchObject({ passed: true });
});

test('config emits portable local and remote registrations without touching client settings', () => {
  const config = (client: string, ...args: string[]) => execFileSync(process.execPath, [cli, 'mcp', 'config', client, ...args], { encoding: 'utf8' });
  for (const name of ['cursor', 'claude']) {
    const local = JSON.parse(config(name, '--root', root));
    expect(local.mcpServers.dlite).toEqual({ command: process.execPath, args: [cli, 'mcp', '--root', root] });
    expect(JSON.parse(config(name, '--url', endpoint.href)).mcpServers.dlite).toEqual({ type: 'http', url: endpoint.href });
  }
  expect(config('codex')).toContain('[mcp_servers.dlite]');
  expect(JSON.parse(config('vscode')).servers.dlite.type).toBe('stdio');
  expect(JSON.parse(config('generic', '--url', endpoint.href))).toEqual({ type: 'http', url: endpoint.href });
  for (const args of [['--allow-write'], ['--http', '--root', root], ['--port', '80'], ['config', 'cursor', '--url', 'https://user:secret@example.org/mcp']]) {
    const result = spawnSync(process.execPath, [cli, 'mcp', ...args], { encoding: 'utf8', timeout: 3000 });
    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
  }
});
