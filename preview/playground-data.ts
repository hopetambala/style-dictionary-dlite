import { registry } from '@dlite/cli';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Plugin } from 'vite';
import { pathToFileURL } from 'node:url';
import { AA_MIN, evaluatePairs, formatRatio, semanticColors } from '../build/a11y/contrast.ts';
import { name as packageName } from '../package.json';

// Generate the static playground from the same web and native files as the
// token catalog. Each theme and mode loads independently on GitHub Pages.
const dist = path.resolve(import.meta.dirname, '../dist');
function listThemes() {
  const { brands }: { brands: { path: string; label: string }[] } =
    JSON.parse(readFileSync(path.join(dist, 'web/manifest.json'), 'utf8'));
  return brands.map(({ path: theme, label }) => {
    const modes = readdirSync(path.join(dist, 'web', theme)).sort().flatMap(file => {
      const match = /^variables(?:\.([\w-]+))?\.css$/.exec(file);
      return match ? [{ mode: match[1] ?? 'light', cssImport: packageName + '/web/' + theme + '/' + file }] : [];
    });
    return { theme, label, modes, nativeImport: packageName + '/rn/' + theme };
  });
}

async function modeData(theme: string, mode: string) {
  const file = mode === 'light' ? 'variables.css' : 'variables.' + mode + '.css';
  const css = readFileSync(path.join(dist, 'web', theme, file), 'utf8');
  const nativeFile = path.join(dist, 'rn', theme, mode + '.js');
  const native: Record<string, string | number | number[]> = (await import(pathToFileURL(nativeFile).href))[mode];
  // Preserve the exact published native key, including legacy casing like Fontweight.
  const keys = new Map(Object.keys(native).map(key => [key.toLowerCase(), key]));
  if (keys.size !== Object.keys(native).length) throw new Error('Ambiguous native keys in ' + theme);
  const tokens = Array.from(css.matchAll(/^\s*(--tk-dlite-[\w-]+):\s*([^;]+);/gm), ([, cssName, value]) => {
    const nativeKey = keys.get(cssName.replaceAll('-', '').toLowerCase());
    if (!nativeKey) throw new Error('Missing native token for ' + cssName);
    return { cssName, cssValue: value.trim(), nativeKey, nativeValue: native[nativeKey] };
  });
  const pairs = evaluatePairs(semanticColors(css)).map(pair => ({
    ...pair, ratio: Number(formatRatio(pair.ratio)), minimum: AA_MIN[pair.kind],
  }));
  return { theme, mode, cssImport: packageName + '/web/' + theme + '/' + file,
    nativeImport: packageName + '/rn/' + theme, tokens, pairs };
}

// Collect the output of a real custom build and its diagnostics before and
// after editing the light stylesheet. The demo never needs a visitor's files.
async function projectData() {
  const temp = mkdtempSync(path.join(tmpdir(), 'dlite-playground-'));
  try {
    const { created: brand } = await registry['scaffold brand'].run({ name: 'studio', out: temp });
    const out = path.join(temp, 'generated');
    const { brands } = await registry.build.run({ brand, out });
    const files = readdirSync(out, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile())
      .map(entry => path.relative(out, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')).sort();
    const stylesheet = 'web/studio/default/variables.css';
    const css = path.join(out, stylesheet);
    async function inspect() {
      const differences = (await registry.check.run({ brand, out })).map(file => file.replaceAll('\\', '/'));
      const { errors } = await registry.lint.run({ css });
      return {
        check: { passed: differences.length === 0, differences, total: differences.length },
        lint: { passed: errors.length === 0, errors },
      };
    }
    const clean = await inspect();
    writeFileSync(css, readFileSync(css, 'utf8').replace(/(--tk-dlite-semantic-color-text-primary:\s*)#[\da-f]+/i, '$1#ffffff'));
    return { brands, files, stylesheet, clean, edited: await inspect() };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

export type PlaygroundMode = Awaited<ReturnType<typeof modeData>>;
export type PlaygroundProject = Awaited<ReturnType<typeof projectData>>;
export type PlaygroundThemes = ReturnType<typeof listThemes>;

export function playgroundData(): Plugin {
  const prefix = 'virtual:dlite-playground';
  const modes = new Map<string, { theme: string; mode: string }>();
  return {
    name: 'dlite-playground',
    resolveId(id) {
      if (id === prefix || id === prefix + '/project' || modes.has(id)) return '\0' + id;
    },
    async load(id) {
      if (!id.startsWith('\0' + prefix)) return;
      const key = id.slice(1);
      if (key === prefix) {
        const themes = listThemes();
        const loaders = themes.flatMap(({ theme, modes: choices }) => choices.map(({ mode }) => {
          const name = theme + '/' + mode;
          const module = prefix + '/' + name;
          modes.set(module, { theme, mode });
          return JSON.stringify(name) + ': () => import(' + JSON.stringify(module) + ')';
        }));
        return 'export const themes = ' + JSON.stringify(themes) +
          '; export const loadMode = {' + loaders.join(',') + '};';
      }
      const item = modes.get(key);
      const data = item ? await modeData(item.theme, item.mode) : await projectData();
      return 'export default ' + JSON.stringify(data);
    },
  };
}
