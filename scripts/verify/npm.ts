import assert from 'node:assert/strict';
import { writeExternalBrand } from '../../__tests__/fixtures/external-brand.ts';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { assertPackage, retry, verifyProvenance } from './checks.ts';
import { hashes, report, summary } from './report.ts';
import { verifyMcp } from './mcp.ts';
import { checkStyleTree } from './style-policy.ts';

const json = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'));
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const source = git('rev-parse', 'HEAD^');
const previous = JSON.parse(git('show', 'HEAD^:package.json')).version;
const registry = 'https://registry.npmjs.org/';
const [pkg] = JSON.parse(execFileSync('npm', [
  'pack', '--dry-run', '--json', '--ignore-scripts', '--foreground-scripts=false',
], { encoding: 'utf8', env: { ...process.env, HUSKY: '0' } }));
const installed = `node_modules/${pkg.name}`;
const locked = json('package-lock.json').packages;
const peers = ['style-dictionary', 'vite'].map(name => `${name}@${locked['node_modules/' + name].version}`);

function install(dir: string, version: string, extra: string[] = []) {
  // A failed install or stale latest must not pin the next attempt's lockfile.
  const cwd = fs.mkdtempSync(path.join(dir, 'app-'));
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ private: true, type: 'module' }));
  execFileSync('npm', ['install', `${pkg.name}@${version}`, ...peers, ...extra, '--registry', registry,
    '--cache', path.join(dir, 'cache'), '--prefer-online', '--no-audit', '--no-fund',
    '--ignore-scripts', '--fetch-retries=1', '--fetch-timeout=30000',
  ], { cwd, timeout: 120_000 });
  return cwd;
}

function buildConsumer(cwd: string, version: string, current = false) {
  fs.cpSync('scripts/verify/consumer', cwd, { recursive: true });
  writeExternalBrand(path.join(cwd, 'opsanta.tokens.json'));
  execFileSync(process.execPath, ['verify.mjs', version, ...(current ? ['--current'] : [])], { cwd, stdio: 'inherit' });
  execFileSync('./node_modules/.bin/vite', ['build'], { cwd, stdio: 'inherit' });
}

async function renderConsumer(root: string) {
  const browser = await chromium.launch();
  try {
    const server = await preview({ root, configFile: false, preview: { host: '127.0.0.1' } });
    try {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on('requestfailed', r => errors.push(r.url()));
      page.on('response', r => { if (!r.ok()) errors.push(r.url()); });
      await page.goto(server.resolvedUrls!.local[0]);
      const button = page.getByRole('button', { name: 'Save' });
      await button.click();
      assert.equal(await button.evaluate(b => getComputedStyle(b).display), 'inline-flex');
      const output = JSON.parse(await page.locator('output').innerText());
      assert.equal(output.themes, json('dist/web/manifest.json').brands.length);
      const text = await page.locator('html').evaluate(el =>
        getComputedStyle(el).getPropertyValue('--tk-dlite-semantic-color-text-primary').trim());
      assert(text && output.text === text);
      assert.deepEqual(await page.pageErrors(), []);
      assert.deepEqual(errors, []);
    } finally {
      await server.close();
    }
  } finally {
    await browser.close();
  }
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-release-'));
try {
  summary(`Verifying **${pkg.name}@${pkg.version}** against ${previous} for ${source}.`);
  const current = await retry(async () => {
    const cwd = install(dir, 'latest');
    const entry = json(path.join(cwd, 'package-lock.json')).packages[installed];
    assertPackage(pkg, entry);
    return cwd;
  });
  const attestations = await retry(async () => {
    const response = await fetch(`${registry}-/npm/v1/attestations/${pkg.name}@${pkg.version}`,
      { signal: AbortSignal.timeout(15_000) });
    assert(response.ok, `npm attestations HTTP ${response.status}`);
    return (await response.json()).attestations;
  });
  verifyProvenance(attestations, pkg.integrity, source);
  checkStyleTree(path.join(current, installed));
  summary('npm latest, integrity and provenance matched. ' + pkg.integrity);
  report('published', hashes('.', pkg.files.map((f: { path: string }) => f.path)),
    hashes(path.join(current, installed)), 'exact');
  buildConsumer(current, pkg.version, true);
  report('cli-api', hashes(path.join(current, 'api')), hashes(path.join(current, 'generated')), 'exact');
  await renderConsumer(current);
  summary('CLI, React Native imports and the Vite app in Chromium passed.');

  const mcpPeers = ['@modelcontextprotocol/server', '@modelcontextprotocol/node', 'zod']
    .map(name => `${name}@${locked['node_modules/' + name].version}`);
  const withMcp = await retry(async () => install(dir, pkg.version, mcpPeers));
  await verifyMcp(withMcp, pkg.version);
  summary('Installed MCP catalog matches the CLI over stdio and Streamable HTTP.');

  const old = install(dir, previous);
  buildConsumer(old, previous);
  for (const [name, folder] of Object.entries({
    package: installed, dist: installed + '/dist', brands: installed + '/tokens/brands',
    opsanta: 'opsanta', children: 'children',
  })) {
    report(name, hashes(path.join(old, folder)), hashes(path.join(current, folder)), 'upgrade');
  }
  report('vite', hashes(path.join(old, 'dist')), hashes(path.join(current, 'dist')), 'bundle');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
