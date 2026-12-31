import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-cli-'));
afterAll(() => fs.rmSync(cwd, { recursive: true, force: true }));

function run(...args: string[]) {
  return spawnSync(process.execPath, [path.join(root, 'lib/cli.js'), ...args], { cwd, encoding: 'utf8' });
}

test('help lists the build, scaffolds and CI commands', () => {
  const result = run('--help');
  expect(result.status).toBe(0);
  for (const command of ['build', 'scaffold brand', 'scaffold component', 'check', 'lint']) {
    expect(result.stdout).toContain(command);
  }
});

test('scaffolds a brand once and checks generated web and RN files without writing', () => {
  const scaffold = ['scaffold', 'brand', 'acme', '--out', 'brands'];
  const brand = 'brands/acme.tokens.json';
  const file = path.join(cwd, brand);
  const created = run(...scaffold);
  expect(created.status, created.stderr).toBe(0);
  const original = fs.readFileSync(file, 'utf8');
  expect(JSON.parse(original).acme.themes.default.modes).toEqual({ light: {}, dark: {} });
  fs.writeFileSync(file, 'my edits');
  expect(run(...scaffold).status).toBe(1);
  expect(fs.readFileSync(file, 'utf8')).toBe('my edits');
  fs.writeFileSync(file, original);

  const options = ['--brand', brand, '--out', 'generated'];
  const built = run('build', ...options);
  expect(built.status, built.stderr).toBe(0);
  for (const file of ['variables.css', 'variables.dark.css']) {
    const lint = run('lint', '--css', `generated/web/acme/default/${file}`);
    expect.soft(lint.status, lint.stderr).toBe(0);
  }
  const checked = run('check', ...options);
  expect(checked.status, checked.stderr).toBe(0);
  expect(checked.stdout.trim()).toBe('Build output matches generated');

  const changed = 'web/acme/default/variables.css';
  const missing = 'rn/acme/default/dark.js';
  const output = (file: string) => path.join(cwd, 'generated', file);
  fs.writeFileSync(output(changed), 'edited');
  fs.unlinkSync(output(missing));
  const stale = run('check', ...options);
  expect(stale.status).toBe(1);
  expect(stale.stderr).toContain(changed);
  expect(stale.stderr).toContain(missing);
  expect(fs.readFileSync(output(changed), 'utf8')).toBe('edited');
  expect(fs.existsSync(output(missing))).toBe(false);
}, 30_000);

test('scaffolds a component with real semantic variables and refuses existing directories', () => {
  const args = ['scaffold', 'component', 'order-card', '--out', 'ui'];
  const result = run(...args);
  expect(result.status, result.stderr).toBe(0);
  const dir = path.join(cwd, 'ui/order-card');
  expect(fs.readFileSync(path.join(dir, 'order-card.html'), 'utf8')).toContain('class="order-card"');
  const css = fs.readFileSync(path.join(dir, 'order-card.css'), 'utf8');
  expect(css).toContain('.order-card');
  const variables = fs.readFileSync(path.join(root, 'dist/web/puente/default/variables.css'), 'utf8');
  const names = [...css.matchAll(/var\((--[\w-]+)\)/g)].map(match => match[1]);
  expect(names).toContain('--tk-dlite-semantic-color-text-primary');
  for (const name of names) expect(variables).toContain(name + ':');
  expect(run(...args).status).toBe(1);
});

test('lint reports missing tokens and below-AA pairs, and accepts a passing stylesheet', () => {
  const css = path.join(root, 'dist/web/puente/default/variables.css');
  const passed = run('lint', '--css', css);
  expect(passed.status, passed.stderr).toBe(0);
  fs.writeFileSync(path.join(cwd, 'bad.css'), fs.readFileSync(css, 'utf8')
    .replace(/--tk-dlite-semantic-color-text-primary: [^;]+;/, '--tk-dlite-semantic-color-text-primary: #fff;')
    .replace(/--tk-dlite-semantic-color-focus-ring: [^;]+;/, ''));
  const failed = run('lint', '--css', 'bad.css');
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain('focus-ring');
  expect(failed.stderr).toContain('text-primary on surface-base');
});

test.each([
  ['scaffold', 'component', '../escape', '--out', 'unsafe'],
  ['scaffold', 'brand', 'puente', '--out', 'unsafe'],
  ['scaffold', 'brand', 'global', '--out', 'unsafe'],
  ['lint', '--out', 'unsafe'],
  ['check', '--brand', 'missing'],
])('rejects invalid arguments %s %s', (...args) => {
  expect(run(...args).status).toBe(2);
  expect(fs.existsSync(path.join(cwd, 'unsafe'))).toBe(false);
});
