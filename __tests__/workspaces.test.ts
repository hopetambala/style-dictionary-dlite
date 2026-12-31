import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

function manifest(dir: string) {
  return JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
}

test('only the root publishes the existing npm package and executable', () => {
  const root = manifest('.');
  expect(root.name).toBe('style-dictionary-dlite-tokens');
  expect(root.private).not.toBe(true);
  expect(root.bin).toEqual({ 'dlite-tokens': 'lib/cli.js' });
  expect(root.workspaces).toEqual(expect.arrayContaining(['build', 'cli']));
  for (const workspace of root.workspaces) {
    expect(manifest(workspace).private).toBe(true);
  }
});
