import { describe, test, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

/**
 * What `npm publish` would ship. Consumers build outside brands from the package
 * (no git clone), so the compiled build code and the token sources must be in it;
 * repo-only tooling must not be.
 */

let files: string[];

beforeAll(() => {
  if (!fs.existsSync('lib/cli.js') || !fs.existsSync('dist/web')) {
    throw new Error('lib/ or dist/ not found. Run `npm run build` before running tests.');
  }
  // --ignore-scripts: skip `prepare` (husky); we only want the file list.
  const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { encoding: 'utf-8' });
  files = (JSON.parse(out)[0].files as { path: string }[]).map((f) => f.path).sort();
}, 30_000);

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
    ['the preview manifest', /^dist\/web\/manifest\.json$/],
    ['Claude config', /^\.claude\//],
    ['CI config', /^\.github\//],
    ['repo scripts', /^scripts\//],
  ])('does not ship %s', (_label, pattern) => {
    expect(files.filter((f) => pattern.test(f))).toEqual([]);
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
