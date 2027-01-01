import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import { registry } from '@dlite/cli';
import { modeData, type PlaygroundMode } from '../playground-data.ts';

const source = (name: string) => readFileSync(path.join(import.meta.dirname, name), 'utf8');

// Pool identical records across themes. All interactions stay inside the iframe,
// even on clients that don't allow follow-up calls or external network requests.
async function catalog() {
  const tokens: PlaygroundMode['tokens'] = [];
  const index = new Map<string, number>();
  const themes = [];
  for (const entry of (await registry['list themes'].run({})).themes) {
    const modes = [];
    for (const choice of entry.modes) {
      const data = await modeData(entry.theme, choice.mode);
      const ids = data.tokens.map(token => {
        const key = JSON.stringify(token);
        if (!index.has(key)) index.set(key, tokens.push(token) - 1);
        return index.get(key)!;
      });
      modes.push({ ...choice, ids });
    }
    themes.push({ ...entry, modes });
  }
  return { themes, tokens };
}
export type Catalog = Awaited<ReturnType<typeof catalog>>;

const data = await catalog();
const fonts = new Map<string, string>();
for (const { theme, modes } of data.themes) {
  const heading = modes[0].ids.map(i => data.tokens[i]).find(t => t.cssName.endsWith('-typography-font-heading'))!;
  const family = heading.cssValue;
  if (fonts.has(family)) continue;
  const folder = path.resolve('dist/web', theme, 'fonts');
  const css = readFileSync(path.join(folder, 'fonts.css'), 'utf8');
  const face = css.split('@font-face').find(block => block.includes("'" + family + "'") && /font-weight:\s*700/.test(block));
  const file = face?.match(/url\('([^']+\.woff2)'\)/)?.[1];
  if (!file) continue;
  const embedded = readFileSync(path.resolve(folder, file)).toString('base64');
  fonts.set(family, "@font-face{font-family:'" + family + "';font-weight:700;src:url(data:font/woff2;base64," + embedded + ")}");
}
const bundle = await build({
  configFile: false, publicDir: false, logLevel: 'warn',
  build: {
    write: false, minify: true, license: { fileName: 'explorer-licenses.txt' },
    lib: { entry: path.join(import.meta.dirname, 'app.ts'), formats: ['iife'], name: 'DliteExplorer' },
  },
});
const output = Array.isArray(bundle) ? bundle[0] : bundle;
if (!('output' in output)) throw new Error('Explorer builds must finish before packaging');
const scripts = output.output.filter(item => item.type === 'chunk');
const notices = output.output.find(item => item.fileName === 'explorer-licenses.txt');
if (scripts.length !== 1 || notices?.type !== 'asset') throw new Error('Expected an inline script and license notices');
writeFileSync('lib/mcp/explorer-licenses.txt', notices.source);
const js = scripts[0].code;
const html = source('view.html')
  .replace('<!-- style -->', () => '<style>' + [...fonts.values()].join('') + source('view.css') + '</style>')
  .replace('<!-- data -->', () => JSON.stringify(data).replaceAll('<', '\\u003c'))
  .replace('<!-- script -->', () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>');
writeFileSync('lib/mcp/explorer.html', html);
