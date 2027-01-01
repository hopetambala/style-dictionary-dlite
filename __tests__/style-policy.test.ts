import { expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkStyleTree } from '../scripts/verify/style-policy.ts';

// Build the forbidden strings at runtime so even the tests are scanned.
const framework = 'Tail' + 'Wind';
const pkg = framework.toLowerCase() + 'css';

test.each([
  ['package.json', JSON.stringify({ dependencies: { styles: 'npm:' + pkg + '@4' } })],
  ['package-lock.json', JSON.stringify({ packages: { ['node_modules/other/node_modules/@' + pkg + '/vite']: {} } })],
  ['cli/src/feature.ts', 'import "' + pkg + '"'],
  ['docs/setup.md', 'Try ' + framework],
  ['preview-dist/assets/app.js', 'const engine = "' + framework.toUpperCase() + '"'],
  ['lib/mcp/explorer.html', '<style>@import "' + pkg + '";</style>'],
  ['dist/web/style.css', '.test{--' + 'tw-ring-color:red}'],
  [pkg + '.config.js', 'export default {}'],
])('rejects a forbidden style dependency or reference in %s', (file, content) => {
  const root = mkdtempSync(join(tmpdir(), 'dlite-styles-'));
  try {
    const target = join(root, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    expect(() => checkStyleTree(root)).toThrow(file);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
