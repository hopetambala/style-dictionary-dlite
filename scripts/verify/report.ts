import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { compare, sha256, type Hashes } from './checks.ts';

export function hashes(root: string, paths?: string[]): Hashes {
  const files = paths ?? fs.readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(p => fs.statSync(path.join(root, p)).isFile());
  return Object.fromEntries(files.sort().map(p => [p, sha256(fs.readFileSync(path.join(root, p)))]));
}

export function summary(message: string) {
  console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + '\n\n');
}

export function save(name: string, data: unknown) {
  fs.mkdirSync('verification', { recursive: true });
  fs.writeFileSync(`verification/${name}.json`, JSON.stringify(data, null, 2) + '\n');
}

// Upgrades may add files and intentionally change values. Shipping something
// different from this release's own build is always an error.
type Rule = 'exact' | 'upgrade' | 'bundle';
export function checkFiles(before: Hashes, after: Hashes, rule: Rule) {
  assert(Object.keys(before).length && Object.keys(after).length, 'Empty comparison');
  // Vite includes content hashes in filenames. Exercise the result in Chromium.
  if (rule === 'bundle') return;
  const diff = compare(before, after);
  assert.deepEqual(diff.removed, [], 'Missing files: ' + diff.removed.join(', '));
  if (rule === 'exact') assert.deepEqual(diff, { added: [], removed: [], changed: [] });
}

export function report(name: string, before: Hashes, after: Hashes, rule: Rule) {
  const diff = compare(before, after);
  save(name, { rule, diff, before, after });
  summary(`**${name}** · ${Object.keys(after).length} files · ${diff.added.length} added · ${diff.changed.length} changed · ${diff.removed.length} removed`);
  checkFiles(before, after, rule);
}
