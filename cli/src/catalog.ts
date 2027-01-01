import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { AA_MIN, CONTRAST_PAIRS, evaluatePairs, formatRatio, semanticColors } from './a11y/contrast.js';
import { nativeTokenName } from './names.js';
import { PACKAGE_ROOT } from './paths.js';
import { UsageError } from './commands.js';

const packageName = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8')).name;
const web = path.join(PACKAGE_ROOT, 'dist/web');
const manifest: { brands: { path: string; label: string }[] } =
  JSON.parse(fs.readFileSync(path.join(web, 'manifest.json'), 'utf8'));
const themes = manifest.brands.map(({ path: theme, label }) => {
  const modes = fs.readdirSync(path.join(web, theme)).flatMap(file => {
    const match = /^variables(?:\.([\w-]+))?\.css$/.exec(file);
    return match ? [{ mode: match[1] ?? 'light', cssImport: `${packageName}/web/${theme}/${file}` }] : [];
  });
  return { theme, label, modes, nativeImport: `${packageName}/rn/${theme}` };
});

const cache = new Map<string, Awaited<ReturnType<typeof loadMode>>>();

async function loadMode(theme: string, mode: string) {
  const entry = themes.find(t => t.theme === theme);
  if (!entry) throw new UsageError('Unknown theme. Use a listed path such as puente/default.');
  const match = entry.modes.find(m => m.mode === mode);
  if (!match) throw new UsageError('Unknown mode. Choose ' + entry.modes.map(m => m.mode).join(' or ') + '.');

  // Only the package manifest and discovered mode files select a module. No project code is loaded.
  const css = fs.readFileSync(path.join(web, entry.theme, path.basename(match.cssImport)), 'utf8');
  const file = path.join(PACKAGE_ROOT, 'dist/rn', entry.theme, match.mode + '.js');
  const native: Record<string, number | string | number[]> = (await import(pathToFileURL(file).href))[match.mode];
  const tokens = Array.from(css.matchAll(/^\s*(--tk-dlite-[\w-]+):\s*([^;]+);/gm), ([, cssName, value]) => {
    const nativeKey = nativeTokenName(cssName);
    if (!Object.hasOwn(native, nativeKey)) throw new Error('Missing matching native token ' + nativeKey);
    return { cssName, cssValue: value.trim(), nativeKey, nativeValue: native[nativeKey] };
  });
  return { tokens, colors: semanticColors(css), cssImport: match.cssImport, nativeImport: entry.nativeImport };
}

async function catalog(theme: string, mode: string) {
  const key = JSON.stringify([theme, mode]);
  if (!cache.has(key)) cache.set(key, await loadMode(theme, mode));
  return cache.get(key)!;
}

function normalize(text: string) {
  return text.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    .replace(/^var\((.+)\)$/, '$1').replace(/^--/, '').replace(/[ ._]+/g, '-');
}

export function listThemes(brand?: string) {
  return { themes: themes.filter(t => !brand || t.theme.split('/')[0] === brand) };
}

type Selection = { theme: string; mode: string };

export async function findTokens(input: Selection & { query: string; limit?: string; offset?: string }) {
  const { theme, mode, query } = input;
  const limit = Number(input.limit ?? 20);
  const offset = Number(input.offset ?? 0);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new UsageError('--limit must be an integer from 1 to 50');
  if (!Number.isSafeInteger(offset) || offset < 0) throw new UsageError('--offset must be a nonnegative integer');
  const { tokens, cssImport, nativeImport } = await catalog(theme, mode);
  const term = normalize(query);
  const rank = (token: typeof tokens[number]) => {
    const full = normalize(token.cssName);
    const short = full.replace(/^tk-dlite-(semantic|primitive)-/, '');
    if (full === term || short === term || token.nativeKey === query) return 0;
    if (short.endsWith('-' + term)) return 1;
    if (term === '*' || full.includes(term)) return 2;
    return -1;
  };
  const matches = tokens.filter(t => rank(t) >= 0).sort((a, b) => rank(a) - rank(b));
  return { theme, mode, cssImport, nativeImport, total: matches.length, tokens: matches.slice(offset, offset + limit) };
}

export async function contrast(input: Selection & { foreground?: string; background?: string }) {
  const { theme, mode, foreground, background } = input;
  const { colors } = await catalog(theme, mode);
  const color = (value: string) => normalize(value).replace(/^(tk-dlite-semantic-)?color-/, '');
  const wanted = CONTRAST_PAIRS.filter(p => (!foreground || p.fg === color(foreground)) &&
    (!background || p.bg === color(background)));
  if (!wanted.length) throw new UsageError('No matching dLite contrast pair. Omit filters to list all supported pairs.');
  const pairs = evaluatePairs(colors, wanted).map(p => ({ ...p, ratio: Number(formatRatio(p.ratio)), minimum: AA_MIN[p.kind] }));
  if (pairs.length !== wanted.length) throw new UsageError('Missing required colors in this theme.');
  const failures = pairs.filter(p => p.level === 'fail').length;
  return { theme, mode, passed: !failures, failures, pairs };
}
