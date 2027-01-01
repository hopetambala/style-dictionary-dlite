import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, expectTypeOf, test, vi } from 'vitest';
import type { BuildBrandResult } from '../lib/api.js';
import { registry } from '@dlite/cli';

const output = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-registry-'));
afterAll(() => fs.rmSync(output, { recursive: true, force: true }));

test('the workspace exposes typed commands independently of argv and the process exit code', async () => {
  expect(Object.keys(registry).sort()).toEqual([
    'build', 'check', 'contrast', 'find tokens', 'lint', 'list themes', 'scaffold brand', 'scaffold component',
  ]);
  expectTypeOf(registry.build.run).parameter(0).toEqualTypeOf<{ brand: string; out: string }>();
  expectTypeOf(registry.build.run).returns.toEqualTypeOf<Promise<BuildBrandResult>>();
  expectTypeOf(registry.check.run).returns.toEqualTypeOf<Promise<string[]>>();
  expectTypeOf(registry['scaffold component'].run).parameter(0)
    .toEqualTypeOf<{ name: string; out: string; template?: 'html' }>();
  expectTypeOf(registry['scaffold brand'].run).parameter(0)
    .toEqualTypeOf<{ name: string; out: string; template?: 'global' }>();
  const result = await registry['scaffold component'].run({ name: 'card', out: output });
  expect(result).toEqual({ created: path.join(output, 'card') });
  expect(fs.existsSync(path.join(result.created, 'card.html'))).toBe(true);
  const css = path.resolve(import.meta.dirname, '../dist/web/puente/default/variables.css');
  expect(await registry.lint.run({ css })).toEqual({ errors: [] });
});

test('registry rejects invalid inputs from non-CLI callers before writing', async () => {
  // @ts-expect-error An adapter receiving untyped JSON still needs runtime validation.
  await expect(registry.build.run({ brand: 'missing' })).rejects.toThrow('--out');
  // @ts-expect-error Template options are a closed set.
  await expect(registry['scaffold component'].run({ name: 'unsafe', out: output, template: '../escape' }))
    .rejects.toThrow('template');
  expect(fs.existsSync(path.join(output, 'unsafe'))).toBe(false);
});

test('direct builds return structured results without logging to the host process', async () => {
  const { created } = await registry['scaffold brand'].run({ name: 'sample', out: output });
  expect(JSON.parse(fs.readFileSync(created, 'utf8')).sample.$extends).toBe('{global}');
  const out = path.join(output, 'generated');
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  try {
    expect(await registry.build.run({ brand: created, out })).toEqual({ brands: ['sample'], outDir: out });
    expect(log).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});
