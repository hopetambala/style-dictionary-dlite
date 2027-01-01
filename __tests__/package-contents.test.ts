import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { verifyMcp } from '../scripts/verify/mcp.ts';
import { checkStyleTree } from '../scripts/verify/style-policy.ts';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

/**
 * What `npm publish` would ship. Consumers build outside brands from the package
 * (no git clone), so the compiled build code and the token sources must be in it;
 * repo-only tooling must not be.
 */

let consumer: string;
let files: string[];

beforeAll(() => {
  if (!fs.existsSync('lib/cli.js') || !fs.existsSync('dist/web')) {
    throw new Error('lib/ or dist/ not found. Run `npm run build` before running tests.');
  }
  // Exercise package exports against the tarball, outside the repo.
  consumer = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-pack-'));
  // npm 10 can run prepare during pack even with --ignore-scripts. Keep
  // Husky from changing hooks or adding console text to the JSON in an archive.
  const out = execFileSync('npm', [
    'pack', '--json', '--ignore-scripts', '--foreground-scripts=false', '--pack-destination', consumer,
  ], { encoding: 'utf-8', env: { ...process.env, HUSKY: '0' } });
  const [pkg] = JSON.parse(out);
  expect(pkg.name).toBe('style-dictionary-dlite-tokens');
  files = (pkg.files as { path: string }[]).map((f) => f.path).sort();
  const installed = path.join(consumer, 'node_modules', pkg.name);
  fs.mkdirSync(installed, { recursive: true });
  execFileSync('tar', ['-xzf', path.join(consumer, pkg.filename), '-C', installed, '--strip-components=1']);
}, 30_000);

afterAll(() => {
  if (consumer) fs.rmSync(consumer, { recursive: true, force: true });
});

describe('npm pack contents', () => {
  test('the entire unpacked npm artifact follows the style policy', () => {
    checkStyleTree(path.join(consumer, 'node_modules/style-dictionary-dlite-tokens'));
  });

  test.each([
    'lib/api.js',
    'lib/api.d.ts',
    'lib/cli.js',
    'lib/commands.js',
    'lib/registry.js',
    'lib/catalog.js',
    'lib/names.js',
    'lib/mcp/server.js',
    'lib/mcp/http.js',
    'lib/mcp/explorer.html',
    'lib/mcp/explorer.js',
    'lib/search.js',
    'lib/config.js',
    'lib/templates.js',
    'lib/a11y/contrast.js',
    'lib/generate.js',
    'lib/paths.js',
    'lib/tokens.js',
    'lib/transforms/index.js',
    'lib/formats/index.js',
    'tokens/globals/primitives.tokens.json',
    'tokens/globals/semantic.tokens.json',
    'tokens/globals/global.tokens.json',
    'tokens/brands/puente.tokens.json',
    'tokens/brands/operation-santa.tokens.json',
    'dist/web/manifest.json',
    'dist/web/puente/default/variables.css',
    'dist/rn/puente/default/index.js',
    'package.json',
    'LICENSE',
  ])('ships %s', (file) => {
    expect(files).toContain(file);
  });

  test.each([
    ['tests', /^__tests__\//],
    ['the preview app', /^preview(-dist)?\//],
    ['husky hooks', /^\.husky\//],
    ['the repo build script (it deletes dist/)', /^lib\/index\./],
    ['manifest generator', /^lib\/manifest\//],
    ['workspace sources', /^(build|cli)\//],
    ['Claude config', /^\.claude\//],
    ['CI config', /^\.github\//],
    ['repo scripts', /^scripts\//],
  ])('does not ship %s', (_label, pattern) => {
    expect(files.filter((f) => pattern.test(f))).toEqual([]);
  });

  test.each([
    'operation-santa/default/variables.css',
    'operation-santa/default/variables.dark.css',
    'operation-santa/default/macos.css',
    'custom-media.css',
    'breakpoints.json',
  ])('desktop can resolve the exact packaged web/%s bytes', file => {
    const resolve = createRequire(path.join(consumer, 'index.cjs')).resolve;
    const installed = resolve('style-dictionary-dlite-tokens/web/' + file);
    expect(fs.readFileSync(installed).equals(fs.readFileSync('dist/web/' + file))).toBe(true);
  });

  test.each(['operation-santa/default', 'survivor/winter-holiday'])('%s keeps both native modes and web imports usable', theme => {
    execFileSync(process.execPath, ['--input-type=module', '-e', `
      import assert from 'node:assert/strict';
      import { readFileSync } from 'node:fs';
      import { tokens } from 'style-dictionary-dlite-tokens/rn/${theme}';
      import { light } from 'style-dictionary-dlite-tokens/rn/${theme}/light';
      import { dark } from 'style-dictionary-dlite-tokens/rn/${theme}/dark';
      for (const [mode, values] of Object.entries({ light, dark })) {
        assert.equal(tokens[mode], values);
        const file = mode === 'light' ? 'variables.css' : 'variables.dark.css';
        const css = readFileSync(new URL(import.meta.resolve('style-dictionary-dlite-tokens/web/${theme}/' + file)), 'utf8');
        assert(css.includes('--tk-dlite-semantic-color-brand: ' + values.tkDliteSemanticColorBrand + ';'));
      }
    `], { cwd: consumer });
    for (const file of ['index', 'light', 'dark']) expect(files).toContain('dist/rn/' + theme + '/' + file + '.d.ts');
  });

  test('web/manifest.json lists the packaged brand and theme stylesheets', () => {
    const requireFromConsumer = createRequire(path.join(consumer, 'index.cjs'));
    const catalog: { brands: { path: string }[] } = requireFromConsumer('style-dictionary-dlite-tokens/web/manifest.json');
    expect(catalog).toEqual(JSON.parse(fs.readFileSync('dist/web/manifest.json', 'utf-8')));

    const stylesheets = files.filter((file) => /^dist\/web\/[^/]+\/[^/]+\/variables\.css$/.test(file));
    const listed = catalog.brands.map(({ path }) => `dist/web/${path}/variables.css`);
    expect(listed.sort()).toEqual(stylesheets);
  });

  test('runs the packed CLI and resolves the API, CSS and native exports outside the repo', () => {
    // Reuse the locked peer. Never download dependencies in this test.
    fs.symlinkSync(path.resolve('node_modules/style-dictionary'), path.join(consumer, 'node_modules/style-dictionary'), 'junction');
    const run = (...args: string[]) => execFileSync(process.execPath, args, { cwd: consumer, encoding: 'utf8' });
    run('--input-type=module', '-e', `
      import { buildBrand } from 'style-dictionary-dlite-tokens';
      import { tokens } from 'style-dictionary-dlite-tokens/rn/puente/default';
      import { light } from 'style-dictionary-dlite-tokens/rn/puente/default/light';
      import { dark } from 'style-dictionary-dlite-tokens/rn/puente/default/dark';
      if (typeof buildBrand !== 'function' || tokens.light !== light || tokens.dark !== dark) process.exit(1);
    `);
    const require = createRequire(path.join(consumer, 'index.cjs'));
    const css = require.resolve('style-dictionary-dlite-tokens/web/puente/default/variables.css');
    const cli = 'node_modules/style-dictionary-dlite-tokens/lib/cli.js';
    expect(run(cli, 'lint', '--css', css)).toContain('AA');
    fs.writeFileSync(path.join(consumer, 'dlite.config.json'), JSON.stringify({
      'scaffold component': { out: 'components', template: 'html' },
      'scaffold brand': { out: 'brands' },
    }));
    run(cli, 'scaffold', 'component', 'sample');
    expect(fs.readdirSync(path.join(consumer, 'components/sample')).sort()).toEqual(['sample.css', 'sample.html']);
    run(cli, 'scaffold', 'brand', 'sample');
    const brand = JSON.parse(fs.readFileSync(path.join(consumer, 'brands/sample.tokens.json'), 'utf8'));
    expect(brand.sample.$extends).toBe('{global}');
  });

  test('the CLI is executable through bin', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
    expect(pkg.bin['dlite-tokens']).toBe('lib/cli.js');
    expect(fs.readFileSync('lib/cli.js', 'utf-8').startsWith('#!/usr/bin/env node\n')).toBe(true);
  });

  test('the SDK stays optional and the packed server runs outside the repo', async () => {
    const cli = path.join(consumer, 'node_modules/style-dictionary-dlite-tokens/lib/cli.js');
    const run = (...args: string[]) => execFileSync(process.execPath, [cli, ...args], { cwd: consumer, encoding: 'utf8', stdio: 'pipe' });
    expect(JSON.parse(run('list', 'themes')).themes.length).toBeGreaterThan(0);
    expect(() => run('mcp')).toThrow(/npm install -D @modelcontextprotocol\/server/);
    fs.mkdirSync(path.join(consumer, 'node_modules/@modelcontextprotocol'), { recursive: true });
    for (const name of ['@modelcontextprotocol/server', '@modelcontextprotocol/node', 'zod']) {
      fs.symlinkSync(path.resolve('node_modules', name), path.join(consumer, 'node_modules', name), 'junction');
    }
    await verifyMcp(consumer, JSON.parse(run('list', 'themes')).version);
  }, 20_000);

  test('only style-dictionary is required by default', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
    expect(pkg.peerDependencies['style-dictionary']).toBe('^5.3.3');
    expect(Object.keys(pkg.peerDependencies).filter(k => !pkg.peerDependenciesMeta[k]?.optional)).toEqual(['style-dictionary']);
    for (const name of ['@modelcontextprotocol/server', '@modelcontextprotocol/node', 'zod']) {
      expect(pkg.peerDependencies[name]).toBe(pkg.devDependencies[name]);
    }
    expect(pkg.dependencies).toBeUndefined();
  });
});
