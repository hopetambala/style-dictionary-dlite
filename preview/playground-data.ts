import { registry } from '@dlite/cli';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Plugin } from 'vite';

// GitHub Pages has no Node process. Run the real commands at build time and
// serve each theme/mode separately so visitors only load the data they use.
export async function modeData(theme: string, mode: string) {
  const input = { theme, mode, query: '*', limit: '50' };
  const page = await registry['find tokens'].run(input);
  while (page.tokens.length < page.total) {
    const next = await registry['find tokens'].run({ ...input, offset: String(page.tokens.length) });
    if (!next.tokens.length) throw new Error('Incomplete token catalog for ' + theme);
    page.tokens.push(...next.tokens);
  }
  return { ...page, pairs: (await registry.contrast.run({ theme, mode })).pairs };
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
export type PlaygroundThemes = Awaited<ReturnType<typeof registry['list themes']['run']>>['themes'];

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
        const { themes } = await registry['list themes'].run({});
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
