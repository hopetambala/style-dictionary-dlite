import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CONTRAST_PAIRS, evaluatePairs, semanticColors } from '../build/a11y/contrast.ts';
import { buildBrand } from '../build/api.ts';
import { loadTokenFiles } from '../build/tokens.ts';
import { resolveDocument, buildWeb, buildWebGlobal } from '../build/generate.ts';

/**
 * Contract for building an outside brand from the published package
 * (`dlite-tokens build` / `buildBrand()`), which Operation Santa uses instead of
 * cloning this repo.
 *
 * The fixture is Operation Santa's brand file (hopetambala/operation-santa,
 * apps/desktop/src/brand/opsanta.tokens.json @ 5820bea). When these snapshots were
 * recorded they were byte-identical to that repo's committed
 * apps/desktop/src/brand/generated/, built from v0.4.0 by copying the brand into
 * tokens/brands/. A diff here is a diff in their committed files.
 */

const CLI = path.resolve('lib/cli.js');
const FIXTURE = path.resolve('__tests__/fixtures/opsanta.tokens.json');
const FOUR_FILES = [
  'opsanta/default/variables.css',
  'opsanta/default/variables.dark.css',
  'custom-media.css',
  'breakpoints.json',
];

let tmp: string;

function runCli(args: string[], cwd: string) {
  // Plain node on the compiled JS: no tsx, no loader, cwd outside the package.
  return spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf-8' });
}

function listFiles(dir: string, base = dir): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  }).sort();
}

beforeAll(() => {
  if (!fs.existsSync(CLI)) {
    throw new Error('lib/cli.js not found. Run `npm run build` before running tests.');
  }
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-build-brand-'));
  // Style Dictionary logs every file it writes; keep the test output readable.
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterAll(() => {
  vi.restoreAllMocks();
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe('dlite-tokens build (CLI)', () => {
  let cliWeb: string;
  let repoWeb: string;

  beforeAll(async () => {
    // Relative --brand and --out, resolved against a cwd that is not this repo.
    const cwd = path.join(tmp, 'consumer');
    fs.mkdirSync(path.join(cwd, 'brand'), { recursive: true });
    fs.copyFileSync(FIXTURE, path.join(cwd, 'brand', 'opsanta.tokens.json'));
    const r = runCli(['build', '--brand', 'brand/opsanta.tokens.json', '--out', 'generated'], cwd);
    if (r.status !== 0) throw new Error(`CLI failed (${r.status}):\n${r.stderr}`);
    cliWeb = path.join(cwd, 'generated', 'web');

    // The in-repo build of the same brand, as v0.4.0 did it: the brand file
    // dropped into tokens/brands next to the bundled brands.
    const tokens = path.join(tmp, 'repo-tokens');
    fs.cpSync(path.resolve('tokens'), tokens, { recursive: true });
    fs.copyFileSync(FIXTURE, path.join(tokens, 'brands', 'opsanta.tokens.json'));
    const resolved = resolveDocument({
      ...loadTokenFiles(path.join(tokens, 'globals')),
      ...loadTokenFiles(path.join(tokens, 'brands')),
    });
    const repoDist = path.join(tmp, 'repo-dist');
    await buildWeb(resolved, ['opsanta'], repoDist);
    await buildWebGlobal(resolved, repoDist);
    repoWeb = path.join(repoDist, 'web');
  }, 60_000);

  for (const file of FOUR_FILES) {
    test(`writes web/${file}, identical to the in-repo build`, () => {
      const out = fs.readFileSync(path.join(cliWeb, file), 'utf-8');
      expect(out).toBe(fs.readFileSync(path.join(repoWeb, file), 'utf-8'));
    });

    test(`web/${file} matches snapshot`, async () => {
      const out = fs.readFileSync(path.join(cliWeb, file), 'utf-8');
      await expect(out).toMatchFileSnapshot(`__snapshots__/external/web/${file}.snap`);
    });
  }

  test('builds only the outside brand, not the bundled ones', () => {
    expect(fs.readdirSync(cliWeb).sort()).toEqual(['breakpoints.json', 'custom-media.css', 'opsanta']);
    expect(listFiles(path.join(cliWeb, 'opsanta'))).toEqual(listFiles(path.join(repoWeb, 'opsanta')));
  });

  test('--version prints the package version', () => {
    const r = runCli(['--version'], tmp);
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe(JSON.parse(fs.readFileSync('package.json', 'utf-8')).version);
  });

  test.each([
    [[], 'no command'],
    [['build', '--brand', FIXTURE], 'no --out'],
    [['build', '--out', 'x'], 'no --brand'],
    [['bild', '--brand', FIXTURE, '--out', 'x'], 'unknown command'],
    [['build', '--brand', FIXTURE, '--out', 'x', '--nope'], 'unknown option'],
  ])('exits 2 with usage for %j (%s)', (args) => {
    const r = runCli(args, tmp);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Usage: dlite-tokens build');
  });

  test('exits 1 with the reason when the build fails', () => {
    const r = runCli(['build', '--brand', 'missing.tokens.json', '--out', 'x'], tmp);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('Cannot read brand file');
    expect(fs.existsSync(path.join(tmp, 'x'))).toBe(false);
  });
});

describe('buildBrand() (API)', () => {
  function brandFile(name: string, content: unknown): string {
    const file = path.join(tmp, `${name}.tokens.json`);
    fs.writeFileSync(file, JSON.stringify(content));
    return file;
  }

  const minimalBrand = {
    $extends: '{global}',
    themes: { default: { modes: { light: {}, dark: {} } } },
  };

  test('returns the brands built and the absolute output root', async () => {
    const outDir = path.join(tmp, 'api-out');
    const result = await buildBrand({ brandFile: brandFile('acme', { acme: minimalBrand }), outDir });
    expect(result).toEqual({ brands: ['acme'], outDir });
    for (const file of ['acme/default/variables.css', 'acme/default/variables.dark.css', 'custom-media.css', 'breakpoints.json']) {
      expect(fs.existsSync(path.join(outDir, 'web', file)), file).toBe(true);
    }
    expect(fs.existsSync(path.join(outDir, 'rn', 'acme', 'default', 'index.js'))).toBe(true);
  }, 30_000);

  test('unmodified global colors meet AA in both modes and agree across web and native', async () => {
    const outDir = path.join(tmp, 'api-global');
    await buildBrand({ brandFile: brandFile('neutral', { neutral: minimalBrand }), outDir });
    for (const mode of ['light', 'dark']) {
      const file = mode === 'light' ? 'variables.css' : 'variables.dark.css';
      const colors = semanticColors(fs.readFileSync(path.join(outDir, 'web/neutral/default', file), 'utf8'));
      const pairs = evaluatePairs(colors);
      expect(pairs).toHaveLength(CONTRAST_PAIRS.length);
      expect.soft(pairs.filter(pair => pair.level === 'fail'), mode).toEqual([]);

      const native = fs.readFileSync(path.join(outDir, 'rn/neutral/default', `${mode}.js`), 'utf8');
      expect(native).toContain(`"tkDliteSemanticColorFeedbackDanger": "${colors['feedback-danger']}"`);
      expect(native).toContain(`"tkDliteSemanticColorFeedbackWarningFg": "${colors['feedback-warning-fg']}"`);
    }
  });

  test.each(['puente', 'sneaks'])('a brand extending %s inherits its published colors', async (base) => {
    const outDir = path.join(tmp, 'api-extends', base);
    const child = { $extends: `{${base}}` };
    await buildBrand({ brandFile: brandFile('child', { child }), outDir });
    for (const file of ['variables.css', 'variables.dark.css']) {
      expect(fs.readFileSync(path.join(outDir, 'web/child/default', file), 'utf-8'))
        .toBe(fs.readFileSync(path.resolve('dist/web', base, 'default', file), 'utf-8'));
    }
  }, 30_000);

  test('leaves files it does not write in outDir alone', async () => {
    const outDir = path.join(tmp, 'api-keep');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'keep.txt'), 'mine');
    await buildBrand({ brandFile: brandFile('acme2', { acme2: minimalBrand }), outDir });
    expect(fs.readFileSync(path.join(outDir, 'keep.txt'), 'utf-8')).toBe('mine');
  }, 30_000);

  test.each([
    ['an unsafe brand', { '../escape': minimalBrand }, 'Invalid brand'],
    ['an unsafe theme', { acme: { themes: { '../escape': { modes: { light: {} } } } } }, 'Invalid theme'],
    ['an unsafe mode', { acme: { themes: { default: { modes: { '../escape': {} } } } } }, 'Invalid mode'],
    ['a tier key', { semantic: minimalBrand }, 'is a dLite token tier'],
    ['a bundled brand name', { puente: minimalBrand }, 'is already a bundled dLite brand'],
    ['a brand with no themes', { bare: { $extends: '{global}' } }, 'has no themes.<theme>.modes'],
    ['an empty file', {}, 'declares no brand'],
    ['a non-object', [1, 2], 'must be a JSON object keyed by brand name'],
  ])('rejects %s', async (label, content, message) => {
    const outDir = path.join(tmp, 'api-rejected', label);
    await expect(buildBrand({ brandFile: brandFile('bad', content), outDir })).rejects.toThrow(message);
    expect(fs.existsSync(outDir)).toBe(false);
  });
});
