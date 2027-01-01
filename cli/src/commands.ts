import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AA_MIN, CONTRAST_PAIRS, evaluatePairs, formatRatio, semanticColors } from './a11y/contrast.js';
import type { BuildBrandOptions } from './api.js';
import { BRANDS_DIR, TIER_KEYS } from './paths.js';
import { loadTokenFiles } from './tokens.js';
import { brandTemplates, componentChoices, componentTemplates, renderBrand } from './templates.js';

export class UsageError extends Error {}

function validateName(kind: 'brand' | 'component', name: string) {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) {
    throw new UsageError(`Use a lowercase kebab-case ${kind} name starting with a letter`);
  }
  if (kind === 'brand' && (TIER_KEYS.has(name) || name in loadTokenFiles(BRANDS_DIR))) {
    throw new UsageError(`"${name}" is already used by dLite`);
  }
}

export function scaffoldBrand(name: string, outDir: string, template?: typeof brandTemplates[number]) {
  validateName('brand', name);
  const file = path.join(outDir, `${name}.tokens.json`);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(file, renderBrand(name, template), { flag: 'wx' });
  return { created: file };
}

export function scaffoldComponent(name: string, outDir: string, template: keyof typeof componentTemplates = componentChoices[0]) {
  validateName('component', name);
  const dir = path.join(outDir, name);
  const files = componentTemplates[template](name);
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(dir);
  for (const [file, contents] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, file), contents, { flag: 'wx' });
  }
  return { created: dir };
}

// Only compare files the compiler owns. An app may keep other files alongside them.
export async function checkBrand({ brandFile, outDir }: BuildBrandOptions, validateOutput?: (file: string) => void) {
  const { buildBrand } = await import('./api.js');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-check-'));
  try {
    await buildBrand({ brandFile, outDir: temp, quiet: true });
    const differences: string[] = [];
    for (const entry of fs.readdirSync(temp, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const expected = path.join(entry.parentPath, entry.name);
      const relative = path.relative(temp, expected);
      const actual = path.join(outDir, relative);
      validateOutput?.(actual);
      if (!fs.existsSync(actual)) differences.push(`Missing ${relative}`);
      else if (!fs.readFileSync(expected).equals(fs.readFileSync(actual))) differences.push(`Changed ${relative}`);
    }
    return differences.sort();
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

export function lintContrast(css: string) {
  const colors = semanticColors(css);
  const required = new Set(CONTRAST_PAIRS.flatMap(({ fg, bg }) => [fg, bg]));
  const errors: string[] = [];
  for (const key of required) {
    if (!colors[key]) errors.push(`Missing hex token --tk-dlite-semantic-color-${key}`);
  }
  for (const pair of evaluatePairs(colors)) {
    if (pair.level === 'fail') {
      errors.push(`${pair.fg} on ${pair.bg} is ${formatRatio(pair.ratio)}:1 (needs ${AA_MIN[pair.kind]}:1)`);
    }
  }
  return errors;
}
