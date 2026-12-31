import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { registry } from '@dlite/cli';
import { expect, test } from 'vitest';
import { assertGuideCoverage, commandGuides } from '../preview/commands.ts';

test('every registered CLI command has exactly one guide and no retired guides remain', () => {
  expect(Object.keys(commandGuides).sort()).toEqual(Object.keys(registry).sort());
});

test('a new command blocks the docs build until it has a guide', () => {
  const commands = { ...registry, 'future command': {} };
  expect(() => assertGuideCoverage(commands)).toThrow('Missing guides: future command');
});

test('a removed command blocks the docs build until its guide is retired', () => {
  const [retired] = Object.keys(registry);
  const commands = { ...registry };
  Reflect.deleteProperty(commands, retired);
  expect(() => assertGuideCoverage(commands)).toThrow('Retired guides: ' + retired);
});

test('a placeholder guide cannot satisfy a new command', () => {
  const commands = { ...registry, 'future command': {} };
  const guides = { ...commandGuides, 'future command': { result: 'Example', intro: '', example: '', body: '' } };
  expect(() => assertGuideCoverage(commands, guides)).toThrow('Incomplete guide: future command');
});

test('the command guide examples work together in a fresh directory', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'dlite-guides-'));
  try {
    // Run the CLI directly. Do not invoke a shell, fetch packages or use a developer's config.
    for (const guide of Object.values(commandGuides)) {
      for (const line of guide.example.split('\n')) {
        const [runner, executable, ...args] = line.split(/\s+/);
        expect([runner, executable]).toEqual(['npx', 'dlite-tokens']);
        execFileSync(process.execPath, [resolve('lib/cli.js'), ...args], { cwd, timeout: 10_000 });
      }
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 30_000);
