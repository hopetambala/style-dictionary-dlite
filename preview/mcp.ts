import { codeBlock } from './docs';
import { renderBrand, componentTemplates } from '../cli/src/templates';
import { CONTRAST_PAIRS } from '../build/a11y/contrast';
import { themes, loadMode } from 'virtual:dlite-playground';
import type { PlaygroundMode } from './playground-data';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const form = get<HTMLFormElement>('tool-form');
const tool = get<HTMLSelectElement>('tool');
const theme = get<HTMLSelectElement>('catalog-theme');
const mode = get<HTMLSelectElement>('mode');
const pair = get<HTMLSelectElement>('pair');
const brand = get<HTMLSelectElement>('brand-filter');
const query = get<HTMLInputElement>('query');
const output = get('output');
const status = get('status');
const payload = get<HTMLDetailsElement>('payload');
const previous = get<HTMLButtonElement>('previous');
const next = get<HTMLButtonElement>('next');
const pageSize = 5;

const hints: Record<string, string> = {
  find_tokens: 'Try “spacing-400”, “text” or * for every token.',
  list_themes: 'Choose a result to explore its tokens.',
  contrast: 'The preview uses the actual foreground and background colors.',
  scaffold_brand: 'Preview a brand that inherits dLite’s global values.',
  scaffold_component: 'Preview the HTML and CSS for a new component.',
  build: 'Explore a precompiled Studio build. Choose where the generated files would go.',
  check: 'Compare the Studio build with the files from a fresh compilation.',
  lint: 'Test Studio’s light stylesheet against the AA contrast rules.',
};

const brands = new Set(themes.map(t => t.theme.split('/')[0]));
for (const slug of brands) brand.add(new Option(themes.find(t => t.theme === slug + '/default')?.label ?? slug, slug));
for (const t of themes) {
  const selected = t.theme === 'puente/default';
  theme.add(new Option(t.label, t.theme, selected, selected));
}
for (const { fg, bg } of CONTRAST_PAIRS) {
  const selected = fg === 'text-on-primary' && bg === 'action-primary';
  pair.add(new Option(fg + ' on ' + bg, fg + '/' + bg, selected, selected));
}

function updateModes() {
  const selected = themes.find(t => t.theme === theme.value)!;
  const current = mode.value;
  mode.replaceChildren(...selected.modes.map(m => new Option(m.mode, m.mode, m.mode === 'light', m.mode === 'light')));
  if (selected.modes.some(m => m.mode === current)) mode.value = current;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

let generation = 0;
let offset = 0;
function clear(message: string) {
  generation++;
  output.replaceChildren();
  status.textContent = message;
  get('paging').hidden = true;
  payload.hidden = true;
  get('request-json').textContent = get('response-json').textContent = '';
}

function result(label: string, args: object, data: object) {
  status.textContent = label;
  get('request-json').textContent = JSON.stringify({ name: tool.value, arguments: args }, null, 2);
  // Pages builds before the release bot bumps the npm version. These are simulations.
  get('response-json').textContent = JSON.stringify({ version: 'preview', ...data }, null, 2);
  payload.hidden = false;
}

function showThemes() {
  const matches = themes.filter(t => !brand.value || t.theme.split('/')[0] === brand.value);
  for (const t of matches) {
    const button = element('button', '', 'theme-result');
    button.type = 'button';
    button.append(element('strong', t.label), element('code', t.theme), element('span', '→'));
    button.onclick = () => {
      theme.value = t.theme;
      updateModes();
      query.value = 'action-primary';
      choose('dlite_find_tokens');
      query.focus();
    };
    output.append(button);
  }
  result(matches.length + ' themes', brand.value ? { brand: brand.value } : {}, { themes: matches });
}

function normalize(value: string) {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    .replace(/^var\((.+)\)$/, '$1').replace(/^--/, '').replace(/[ ._]+/g, '-');
}

function showTokens({ theme, mode, cssImport, nativeImport, tokens }: PlaygroundMode) {
  const search = query.value.trim();
  const term = normalize(search);
  const matches = tokens.map(token => {
    const full = normalize(token.cssName);
    const short = full.replace(/^tk-dlite-(semantic|primitive)-/, '');
    const rank = full === term || short === term || token.nativeKey === search ? 0 :
      short.endsWith('-' + term) ? 1 : term === '*' || full.includes(term) ? 2 : -1;
    return { token, rank };
  }).filter(item => item.rank >= 0).sort((a, b) => a.rank - b.rank);
  const page = matches.slice(offset, offset + pageSize).map(item => item.token);
  for (const token of page) {
    const row = element('div', '', 'token-row');
    const swatch = element('span', '', 'swatch');
    if (/^#[a-f\d]{3,8}$/i.test(token.cssValue)) swatch.style.backgroundColor = token.cssValue;
    else swatch.textContent = 'Aa';
    const web = element('div');
    web.append(element('code', token.cssName), element('strong', token.cssValue));
    const native = element('div');
    native.append(element('code', token.nativeKey), element('strong', JSON.stringify(token.nativeValue).replace(/^"|"$/g, '')));
    row.append(swatch, web, native);
    output.append(row);
  }
  if (!page.length) output.append(element('p', 'No matches. Try a shorter name or use * for all tokens.'));
  previous.disabled = offset === 0;
  next.disabled = offset + pageSize >= matches.length;
  get('paging').hidden = matches.length <= pageSize;
  const label = matches.length > pageSize ? `${offset + 1}–${offset + page.length} of ${matches.length} tokens`
    : matches.length + (matches.length === 1 ? ' token' : ' tokens');
  result(label, { theme, mode, query: search, limit: pageSize, offset },
    { theme, mode, cssImport, nativeImport, total: matches.length, tokens: page });
}

function showContrast({ theme, mode, pairs }: PlaygroundMode) {
  const [foreground, background] = pair.value.split('/');
  const match = pairs.find(item => item.fg === foreground && item.bg === background)!;
  const passed = match.level !== 'fail';
  const preview = element('div', 'Aa', 'specimen');
  preview.style.color = match.fgHex;
  preview.style.backgroundColor = match.bgHex;
  preview.setAttribute('aria-hidden', 'true');
  const summary = element('div');
  summary.append(element('strong', match.ratio.toFixed(2) + ':1 · ' + (passed ? match.level : 'Below AA')),
    element('p', match.role + ' · minimum ' + match.minimum + ':1'),
    element('code', match.fgHex + ' on ' + match.bgHex));
  const row = element('div', '', 'pair-row');
  row.append(preview, summary);
  output.append(row);
  result(passed ? 'Meets AA' : 'Below AA', { theme, mode, foreground, background },
    { theme, mode, passed, failures: passed ? 0 : 1, pairs: [match] });
}

function scaffold(kind: 'brand' | 'component') {
  const name = get<HTMLInputElement>(kind + '-name').value.trim();
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
    status.textContent = 'Use a lowercase name such as order-card.';
    return;
  }
  if (kind === 'brand' && (brands.has(name) || ['global', 'semantic', 'primitive'].includes(name) || name in Object.prototype)) {
    status.textContent = 'That brand name is reserved. Try a new name.';
    return;
  }
  const out = kind === 'brand' ? 'brands' : 'components';
  const created = out + '/' + name + (kind === 'brand' ? '.tokens.json' : '');
  const files = kind === 'brand' ? { [created]: renderBrand(name) } : componentTemplates.html(name);
  for (const [file, source] of Object.entries(files)) {
    const block = element('pre');
    block.dataset.file = kind === 'brand' ? file : created + '/' + file;
    const code = element('code', source);
    block.append(code);
    output.append(block);
    codeBlock(code);
  }
  result('File preview', { name, out }, { created });
}

async function run(start = 0) {
  if (!form.reportValidity()) return;
  clear('Loading example…');
  offset = start;
  const active = generation;
  try {
    if (tool.value === 'dlite_list_themes') return showThemes();
    if (tool.value === 'dlite_scaffold_brand') return scaffold('brand');
    if (tool.value === 'dlite_scaffold_component') return scaffold('component');
    if (tool.value === 'dlite_find_tokens' || tool.value === 'dlite_contrast') {
      if (tool.value === 'dlite_find_tokens' && !query.value.trim()) {
        status.textContent = 'Enter a token name or * to list all tokens.';
        return;
      }
      const data = await loadMode[theme.value + '/' + mode.value]();
      if (active !== generation) return;
      if (tool.value === 'dlite_find_tokens') return showTokens(data.default);
      return showContrast(data.default);
    }
    const { default: project } = await import('virtual:dlite-playground/project');
    if (active !== generation) return;
    const brand = 'brands/studio.tokens.json';
    if (tool.value === 'dlite_build') {
      const out = get<HTMLSelectElement>('folder').value;
      const paths = project.files.map(file => out + '/' + file);
      output.append(element('pre', paths.join('\n')));
      result(paths.length + ' sample files', { brand, out }, { brands: project.brands, outDir: out, files: paths.length });
      return;
    }
    const sample = get<HTMLSelectElement>('scenario').value === 'edited' ? project.edited : project.clean;
    const check = tool.value === 'dlite_check';
    const issues = check ? sample.check.differences : sample.lint.errors;
    if (issues.length) output.append(element('pre', issues.join('\n')));
    else output.append(element('p', check ? 'Passed · All files match the build.' : 'Passed · All contrast pairs meet AA.'));
    result(issues.length ? 'Issues found' : 'Passed', check ? { brand, out: 'generated' } : { css: 'generated/' + project.stylesheet },
      check ? sample.check : sample.lint);
  } catch {
    if (active === generation) clear('Could not load the example. Reload the page and try again.');
  }
}

function choose(name: string) {
  tool.value = name;
  const key = name.slice('dlite_'.length);
  get('tool-id').textContent = name;
  get('hint').textContent = hints[key];
  for (const field of form.querySelectorAll<HTMLElement>('[data-tools]')) {
    field.hidden = !field.dataset.tools!.split(' ').includes(key);
    field.querySelector<HTMLInputElement | HTMLSelectElement>('input, select')!.disabled = field.hidden;
  }
  void run();
}

tool.onchange = () => choose(tool.value);
form.oninput = event => {
  if (event.target === tool) return;
  if (event.target === theme) updateModes();
  clear('Run the tool to see your changes.');
};
form.onsubmit = event => { event.preventDefault(); void run(); };
form.onreset = () => queueMicrotask(() => {
  updateModes();
  payload.open = false;
  choose(tool.value);
});
previous.onclick = () => void run(offset - pageSize);
next.onclick = () => void run(offset + pageSize);
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-tool]')) {
  link.onclick = () => choose(link.textContent!);
}

updateModes();
choose(tool.value);
