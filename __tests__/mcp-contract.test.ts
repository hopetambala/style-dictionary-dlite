import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { registry } from '@dlite/cli';
import { AA_MIN, CONTRAST_PAIRS, evaluatePairs, formatRatio, semanticColors } from '../build/a11y/contrast.ts';
import { buildBrand } from '../build/api.ts';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-contract-'));
const cli = path.resolve('lib/cli.js');
const run = (...args: string[]) => execFileSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
const client = new Client({ name: 'dlite-contract', version: '1' });
const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
const { brands } = JSON.parse(fs.readFileSync('dist/web/manifest.json', 'utf8')) as { brands: { path: string; label: string }[] };

beforeAll(() => client.connect(new StdioClientTransport({
  command: process.execPath, args: [cli, 'mcp', '--root', root, '--allow-write'], cwd: root,
})));
afterAll(async () => {
  await client.close();
  fs.rmSync(root, { recursive: true, force: true });
});

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name: 'dlite_' + name, arguments: args });
  expect(result.isError, JSON.stringify(result.content)).toBeFalsy();
  expect(result.content).toEqual([{ type: 'text', text: JSON.stringify(result.structuredContent) }]);
  expect(result.structuredContent).toMatchObject({ version });
  return result.structuredContent as Record<string, unknown>;
}

// Read the actual packaged App through MCP, including when local writes are enabled.
async function appCatalog() {
  const { tools } = await client.listTools();
  const views = tools.filter(t => t._meta?.ui);
  expect(views.map(t => t.name)).toEqual(['dlite_contrast']);
  const { resourceUri } = views[0]._meta!.ui as { resourceUri: string };
  const { contents: [resource] } = await client.readResource({ uri: resourceUri });
  expect(resource.mimeType).toBe('text/html;profile=mcp-app');
  const html = 'text' in resource ? resource.text : '';
  expect(html).not.toMatch(/dlite_(scaffold|build|check|lint)|<script[^>]+src=/);
  const data = JSON.parse(html.match(/<script id="catalog" type="application\/json">(.+?)<\/script>/)![1]);
  return data as {
    tokens: unknown[];
    themes: {theme: string; modes: {mode: string; ids: number[]}[]}[];
  };
}

test('every CLI registry entry has exactly one tool with matching options and template choices', async () => {
  const { tools } = await client.listTools();
  const expected = Object.keys(registry).map(name => 'dlite_' + name.replaceAll(' ', '_'));
  expect(tools.map(t => t.name).sort()).toEqual(expected.sort());
  for (const [name, { fields }] of Object.entries(registry)) {
    const tool = tools.find(t => t.name === 'dlite_' + name.replaceAll(' ', '_'))!;
    const properties = tool.inputSchema.properties!;
    expect(Object.keys(properties).sort(), name).toEqual(Object.keys(fields).sort());
    expect(tool.inputSchema.additionalProperties).toBe(false);
    expect(tool.outputSchema?.additionalProperties).toBe(false);
    const required = Object.entries(fields).filter(([, f]) => f === 'argument' || f === 'text').map(([k]) => k);
    expect(tool.inputSchema.required ?? []).toEqual(required);
    for (const [key, field] of Object.entries(fields)) {
      if (Array.isArray(field)) expect(properties[key]).toMatchObject({ enum: field });
    }
  }
});

test('the manifest, CLI JSON and MCP agree on all paths, modes and imports', async () => {
  const result = await call('list_themes');
  expect(JSON.parse(run('list', 'themes'))).toEqual(result);
  expect(result.themes).toEqual(brands.map(({ path: theme, label }) => ({
    theme, label, nativeImport: 'style-dictionary-dlite-tokens/rn/' + theme,
    modes: fs.readdirSync('dist/web/' + theme).filter(f => /^variables(\..+)?\.css$/.test(f)).map(file => ({
      mode: file === 'variables.css' ? 'light' : file.split('.')[1],
      cssImport: 'style-dictionary-dlite-tokens/web/' + theme + '/' + file,
    })),
  })));
});

test('the CLI executable and MCP return the same filtered, paginated data', async () => {
  const input = { theme: 'puente/default', mode: 'dark' };
  const flags = ['--theme', input.theme, '--mode', input.mode];
  const result = await call('find_tokens', { ...input, query: 'action-primary', limit: 1, offset: 0 });
  expect(JSON.parse(run('find', 'tokens', ...flags, '--query', 'action-primary', '--limit', '1', '--offset', '0'))).toEqual(result);
  expect(result.tokens).toMatchObject([{ cssName: '--tk-dlite-semantic-color-action-primary' }]);
  expect(JSON.parse(run('contrast', ...flags, '--foreground', 'text-on-primary', '--background', 'action-primary')))
    .toEqual(await call('contrast', { ...input, foreground: 'text-on-primary', background: 'action-primary' }));
});

for (const { path: theme } of brands) {
  for (const file of fs.readdirSync('dist/web/' + theme).filter(f => /^variables(\..+)?\.css$/.test(f))) {
    const mode = file === 'variables.css' ? 'light' : file.split('.')[1];
    test(`${theme} ${mode} • every CSS declaration, native export and contrast pair matches CLI and MCP`, async () => {
      const css = fs.readFileSync('dist/web/' + theme + '/' + file, 'utf8');
      const native = (await import(pathToFileURL(path.resolve('dist/rn', theme, 'index.js')).href)).tokens[mode];
      const entries = Array.from(css.matchAll(/(--tk-dlite-[\w-]+):\s*([^;]+);/g));
      expect(entries.length).toBeGreaterThan(0);
      const tokens: unknown[] = [];
      for (let offset = 0; offset < entries.length; offset += 50) {
        const input = { theme, mode, query: '*', offset, limit: 50 };
        const page = await call('find_tokens', input);
        const direct = await registry['find tokens'].run({ ...input, limit: '50', offset: String(offset) });
        expect(page).toEqual({ version, ...direct });
        expect(page.total).toBe(entries.length);
        tokens.push(...direct.tokens);
      }
      // Derive the expected mapping independently of the production name transform.
      const expected = entries.map(([, cssName, value]) => {
        const nativeKey = cssName.slice(2).toLowerCase().replace(/-(\w)/g, (_, c) => c.toUpperCase());
        // The color transform is shared. A split release must fail even if both adapters read it faithfully.
        if (value.startsWith('#')) expect(native[nativeKey], cssName).toBe(value.trim());
        return { cssName, cssValue: value.trim(), nativeKey, nativeValue: native[nativeKey] };
      });
      expect(expected.map(t => t.nativeKey).sort()).toEqual(Object.keys(native).sort());
      expect(tokens).toEqual(expected);
      const app = await appCatalog();
      const embedded = app.themes.find(t => t.theme === theme)!.modes.find(m => m.mode === mode)!;
      expect(embedded.ids.map(id => app.tokens[id])).toEqual(expected);
      const pairs = evaluatePairs(semanticColors(css));
      expect(pairs.length).toBe(CONTRAST_PAIRS.length);
      const failures = pairs.filter(p => p.level === 'fail').length;
      const report = await call('contrast', { theme, mode });
      expect(report).toEqual({ version, ...await registry.contrast.run({ theme, mode }) });
      expect(report).toMatchObject({ passed: !failures, failures, pairs: pairs.map(p => ({
        ...p, ratio: Number(formatRatio(p.ratio)), minimum: AA_MIN[p.kind],
      })) });
      const lint = await registry.lint.run({ css: path.resolve('dist/web', theme, file) });
      expect(lint.errors.length).toBe(failures);
    });
  }
}

test('a source edit produces identical API, CLI and MCP artifacts, drift and lint diagnostics', async () => {
  const brand = 'brands/trial.tokens.json';
  const css = 'web/trial/default/variables.css';
  run('scaffold', 'brand', 'trial', '--out', 'original');
  expect(await call('scaffold_brand', { name: 'trial', out: 'brands' })).toMatchObject({ created: brand });
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
  expect(read(brand)).toBe(read('original/trial.tokens.json'));
  run('scaffold', 'component', 'notice', '--out', 'original');
  await call('scaffold_component', { name: 'notice', out: 'ui' });
  for (const ext of ['html', 'css']) expect(read('ui/notice/notice.' + ext)).toBe(read('original/notice/notice.' + ext));
  fs.writeFileSync(path.join(root, 'dlite.config.json'), JSON.stringify({
    build: { brand, out: 'generated' }, lint: { css: 'generated/' + css },
  }));
  await call('build');
  expect(await call('check')).toMatchObject({ passed: true });
  expect(await call('lint')).toMatchObject({ passed: true });
  const before = read('generated/' + css);
  const doc = JSON.parse(read(brand));
  doc.trial.themes.default.modes.light.color = { $type: 'color', 'text-primary': { $value: '{primitive.color.white}' } };
  fs.writeFileSync(path.join(root, brand), JSON.stringify(doc));
  const drift = await call('check');
  expect(drift.passed).toBe(false);
  expect(read('generated/' + css)).toBe(before);
  const failed = (cmd: string) => {
    const result = spawnSync(process.execPath, [cli, cmd], { cwd: root, encoding: 'utf8' });
    expect(result.status).toBe(1);
    return result.stderr;
  };
  expect(failed('check')).toContain((drift.differences as string[]).join('\n'));
  run('build', '--out', 'terminal');
  await buildBrand({ brandFile: path.join(root, brand), outDir: path.join(root, 'api'), quiet: true });
  await call('build');
  const files = (dir: string) => fs.readdirSync(path.join(root, dir), { recursive: true, withFileTypes: true })
    .filter(f => f.isFile()).map(f => path.relative(path.join(root, dir), path.join(f.parentPath, f.name))).sort();
  const expected = files('api');
  expect(files('generated')).toEqual(expected);
  expect(files('terminal')).toEqual(expected);
  for (const file of expected) {
    expect(read('generated/' + file)).toBe(read('api/' + file));
    expect(read('terminal/' + file)).toBe(read('api/' + file));
  }
  expect(read('generated/' + css)).not.toBe(before);
  expect(await call('check')).toMatchObject({ passed: true });
  const lint = await call('lint');
  expect(lint.passed).toBe(false);
  expect(failed('lint')).toContain((lint.errors as string[]).join('\n'));
}, 30_000);
