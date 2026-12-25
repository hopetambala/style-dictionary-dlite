import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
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
  const out = execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', consumer], {
    encoding: 'utf-8',
  });
  const [pkg] = JSON.parse(out);
  files = (pkg.files as { path: string }[]).map((f) => f.path).sort();
  const installed = path.join(consumer, 'node_modules', pkg.name);
  fs.mkdirSync(installed, { recursive: true });
  execFileSync('tar', ['-xzf', path.join(consumer, pkg.filename), '-C', installed, '--strip-components=1']);
}, 30_000);

afterAll(() => {
  if (consumer) fs.rmSync(consumer, { recursive: true, force: true });
});

describe('npm pack contents', () => {
  test.each([
    'lib/api.js',
    'lib/api.d.ts',
    'lib/cli.js',
    'lib/generate.js',
    'lib/paths.js',
    'lib/tokens.js',
    'lib/transforms/index.js',
    'lib/formats/index.js',
    'tokens/globals/primitives.tokens.json',
    'tokens/globals/semantic.tokens.json',
    'tokens/globals/global.tokens.json',
    'tokens/brands/puente.tokens.json',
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
    ['TypeScript build sources', /^build\//],
    ['the repo build script (it deletes dist/)', /^lib\/index\./],
    ['repo-only build helpers', /^lib\/(manifest|a11y)\//],
    ['Claude config', /^\.claude\//],
    ['CI config', /^\.github\//],
    ['repo scripts', /^scripts\//],
  ])('does not ship %s', (_label, pattern) => {
    expect(files.filter((f) => pattern.test(f))).toEqual([]);
  });

  test('web/manifest.json lists the packaged brand and theme stylesheets', () => {
    const requireFromConsumer = createRequire(path.join(consumer, 'index.cjs'));
    const catalog: { brands: { path: string }[] } = requireFromConsumer('style-dictionary-dlite-tokens/web/manifest.json');
    expect(catalog).toEqual(JSON.parse(fs.readFileSync('dist/web/manifest.json', 'utf-8')));

    const stylesheets = files.filter((file) => /^dist\/web\/[^/]+\/[^/]+\/variables\.css$/.test(file));
    const listed = catalog.brands.map(({ path }) => `dist/web/${path}/variables.css`);
    expect(listed.sort()).toEqual(stylesheets);
  });

  test('the CLI is executable through bin', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
    expect(pkg.bin['dlite-tokens']).toBe('lib/cli.js');
    expect(fs.readFileSync('lib/cli.js', 'utf-8').startsWith('#!/usr/bin/env node\n')).toBe(true);
  });

  test('style-dictionary is a peer, not a runtime dependency', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
    expect(pkg.peerDependencies).toEqual({ 'style-dictionary': '^5.3.3' });
    expect(pkg.dependencies).toBeUndefined();
  });
});
