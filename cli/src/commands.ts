import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AA_MIN, CONTRAST_PAIRS, evaluatePairs, formatRatio, semanticColors } from './a11y/contrast.js';
import type { BuildBrandOptions } from './api.js';
import { BRANDS_DIR, TIER_KEYS } from './paths.js';
import { loadTokenFiles } from './tokens.js';

export class InvalidName extends Error {}

function validateName(kind: 'brand' | 'component', name: string) {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) {
    throw new InvalidName(`Use a lowercase kebab-case ${kind} name starting with a letter`);
  }
  if (kind === 'brand' && (TIER_KEYS.has(name) || name in loadTokenFiles(BRANDS_DIR))) {
    throw new InvalidName(`"${name}" is already used by dLite`);
  }
}

export function scaffoldBrand(name: string, outDir: string) {
  validateName('brand', name);
  const file = path.join(outDir, `${name}.tokens.json`);
  const brand = {
    // Puente is covered by the AA gate in both modes.
    $extends: '{puente}',
    themes: { default: { modes: { light: {}, dark: {} } } },
  };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ [name]: brand }, null, 2) + '\n', { flag: 'wx' });
  return file;
}

export function scaffoldComponent(name: string, outDir: string) {
  validateName('component', name);
  const dir = path.join(outDir, name);
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, `${name}.html`), `<div class="${name}">${name}</div>\n`, { flag: 'wx' });
  fs.writeFileSync(path.join(dir, `${name}.css`), `.${name} {
  color: var(--tk-dlite-semantic-color-text-primary);
  background: var(--tk-dlite-semantic-color-surface-base);
  padding: var(--tk-dlite-semantic-spacing-400);
  border-radius: var(--tk-dlite-semantic-border-radius-lg);
}
`, { flag: 'wx' });
  return dir;
}

// Only compare files the compiler owns. An app may keep other files alongside them.
export async function checkBrand({ brandFile, outDir }: BuildBrandOptions) {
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
