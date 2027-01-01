import { App } from '@modelcontextprotocol/ext-apps';
import { AA_MIN, CONTRAST_PAIRS, contrastRatio, formatRatio, wcagLevel, type PairKind } from '../../build/a11y/contrast.ts';
import { matchTokens } from '../../cli/src/search.ts';
import { bindCopy } from '../copy.ts';
import { element, tokenRow } from '../playground-ui.ts';
import type { Catalog } from './build.ts';

type Token = Catalog['tokens'][number];
type Theme = Catalog['themes'][number];
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const data: Catalog = JSON.parse(get('catalog').textContent!);
const version = document.documentElement.dataset.version!;
get('version').textContent = version;
const theme = get<HTMLSelectElement>('theme');
const other = get<HTMLSelectElement>('other');
const fill = get<HTMLSelectElement>('fill');
const label = get<HTMLSelectElement>('label');
const search = get<HTMLInputElement>('search');
const compare = get('compare');
const prefix = '--tk-dlite-semantic-color-';
let mode = 'light';
let format = 'CSS';
let kind: PairKind = 'text';

for (const t of data.themes) {
  theme.add(new Option(t.label, t.theme));
  other.add(new Option(t.label, t.theme));
}
theme.value = 'puente/default';
other.value = 'kooky/default';

function selected() {
  return [theme.value, ...(get('second').hidden ? [] : [other.value])].map(value => {
    const entry = data.themes.find(t => t.theme === value)!;
    const choice = entry.modes.find(m => m.mode === mode)!;
    const tokens = choice.ids.map(id => data.tokens[id]);
    const lookup = (suffix: string) => tokens.find(t => t.cssName === '--tk-dlite-semantic-' + suffix)!;
    return { entry, choice, tokens, lookup };
  });
}

function options(input: HTMLSelectElement, values: string[], initial: string) {
  const last = input.value;
  input.replaceChildren(...values.map(value => new Option(value, value)));
  input.value = values.includes(last) ? last : initial;
}

function controls() {
  const current = data.themes.find(t => t.theme === theme.value)!;
  if (other.value === theme.value) other.value = data.themes.find(t => t.theme !== theme.value)!.theme;
  for (const option of other.options) option.disabled = option.value === theme.value;
  const modes = current.modes.map(m => m.mode);
  if (!modes.includes(mode)) mode = modes[0];
  get('modes').replaceChildren(...modes.map(value => {
    const b = element('button', value[0].toUpperCase() + value.slice(1));
    b.setAttribute('aria-pressed', String(value === mode));
    b.onclick = () => {
      mode = value;
      for (const button of get('modes').children) button.setAttribute('aria-pressed', String(button === b));
      render();
    };
    return b;
  }));
  const lists = selected().map(({ tokens }) => tokens.filter(t => t.cssName.startsWith(prefix) && /^#[\da-f]{6}$/i.test(t.cssValue))
    .map(t => t.cssName.slice(prefix.length)));
  const colors = lists[0].filter(c => lists.every(list => list.includes(c)));
  options(fill, colors, 'action-primary');
  options(label, colors, 'text-on-primary');
}

function swatch(token: Token, role: string) {
  const button = element('button');
  button.setAttribute('aria-label', 'Copy ' + role + ' value');
  button.title = token.cssName;
  const chip = element('i');
  chip.style.backgroundColor = token.cssValue;
  const value = element('span', token.cssValue);
  button.append(chip, value);
  bindCopy(button, value, get('message'));
  return button;
}

function snippet(entry: Theme, cssImport: string, fg: Token, bg: Token) {
  const foreground = 'var(' + fg.cssName + ')';
  const background = 'var(' + bg.cssName + ')';
  const outline = kind === 'non-text';
  const css = '@import "' + cssImport + '";\n\n.button {\n  background-color: ' + background +
    ';\n  ' + (outline ? 'border: 2px solid ' : 'color: ') + foreground + ';\n}';
  const native = "import { tokens } from '" + entry.nativeImport + "';\n\nconst palette = tokens." + mode +
    ';\nconst button = { backgroundColor: palette.' + bg.nativeKey + (outline ? ', borderWidth: 2, borderColor: palette.' + fg.nativeKey : '') +
    ' };' + (outline ? '' : '\nconst label = { color: palette.' + fg.nativeKey + ' };');
  const block = element('div', '', 'snippet');
  const row = element('div', entry.label, 'row');
  const button = element('button', 'Copy code');
  const code = element('pre', format === 'CSS' ? css : native);
  bindCopy(button, code);
  row.append(button);
  block.append(row, code);
  return block;
}

function render() {
  get('fill-title').textContent = kind === 'text' ? 'Button fill' : 'Surface';
  get('label-title').textContent = kind === 'text' ? 'Button label' : 'Control color';
  for (const [i, button] of Array.from(get('kind').children).entries()) {
    button.setAttribute('aria-pressed', String(kind === (i ? 'non-text' : 'text')));
  }
  get('cards').replaceChildren();
  get('snippets').replaceChildren();
  for (const { entry, choice, lookup } of selected()) {
    const fg = lookup('color-' + label.value);
    const bg = lookup('color-' + fill.value);
    const ratio = contrastRatio(fg.cssValue, bg.cssValue);
    const level = wcagLevel(ratio, kind);
    const card = element('article', '', 'sample-card');
    const stage = element('div', '', 'stage');
    stage.style.backgroundColor = lookup('color-background').cssValue;
    stage.style.color = lookup('color-text-primary').cssValue;
    const heading = element('strong', entry.label);
    heading.style.fontFamily = lookup('typography-font-heading').cssValue + ', sans-serif';
    heading.style.fontSize = lookup('typography-size-800').cssValue;
    const sample = element('div', kind === 'text' ? 'Get started' : '', 'specimen');
    sample.style.borderRadius = lookup('border-radius-md').cssValue;
    sample.style.backgroundColor = bg.cssValue;
    if (kind === 'text') sample.style.color = fg.cssValue;
    else sample.style.border = '3px solid ' + fg.cssValue;
    stage.append(heading, element('span', lookup('typography-font-heading').cssValue + ' · ' + mode), sample);
    const chips = element('div', '', 'chips');
    chips.append(swatch(bg, 'fill'), swatch(fg, 'label'));
    const report = element('div', '', 'ratio');
    report.append(element('b', formatRatio(ratio) + ':1 · ' + (level === 'fail' ? 'Fail' : 'Pass ' + level), level),
      element('span', 'AA minimum ' + AA_MIN[kind] + ':1' + (kind === 'non-text' ? ' · non-text' : '')));
    card.append(stage, chips, report);
    get('cards').append(card);
    get('snippets').append(snippet(entry, choice.cssImport, fg, bg));
  }
  results();
}

function results() {
  get('results').replaceChildren();
  const query = search.value.trim();
  if (!query) return;
  for (const { entry, tokens } of selected()) {
    const matches = matchTokens(tokens, query);
    const list = element('div', '', 'matches');
    list.append(element('strong', entry.label + ' · ' + (matches.length || 'No matches')));
    for (const token of matches) list.append(tokenRow(token));
    get('results').append(list);
  }
}

theme.onchange = other.onchange = () => { controls(); render(); };
fill.onchange = label.onchange = render;
for (const [index, button] of Array.from(get('kind').querySelectorAll('button')).entries()) {
  button.onclick = () => { kind = index ? 'non-text' : 'text'; render(); };
}
compare.onclick = () => {
  get('second').hidden = !get('second').hidden;
  compare.setAttribute('aria-pressed', String(!get('second').hidden));
  controls();
  render();
};
for (const b of get('formats').querySelectorAll('button')) {
  b.onclick = () => {
    format = b.textContent!;
    for (const button of get('formats').children) button.setAttribute('aria-pressed', String(b === button));
    render();
  };
}
search.oninput = results;
controls();
render();

// Only select known catalog identifiers from host input. Never evaluate host
// markup, access a local project, or ask the host to run additional tools.
if (window.parent !== window && location.hash !== '#standalone') {
  const app = new App({ name: 'dLite', version }, {});
  app.ontoolresult = result => {
    const value = result.structuredContent as Record<string, unknown> | undefined;
    const t = data.themes.find(t => t.theme === value?.theme);
    if (!t || !value || !t.modes.some(m => m.mode === value.mode) || !Array.isArray(value.pairs)) {
      get('message').textContent = 'No matching report. Showing a local example.';
      return;
    }
    if (value.version !== version) {
      get('message').textContent = 'Catalog version changed. Reopen the explorer to refresh.';
      return;
    }
    theme.value = t.theme;
    mode = String(value.mode);
    controls();
    const first = value.pairs.length === 1 ? value.pairs[0] :
      value.pairs.find(p => p?.fg === 'text-on-primary' && p?.bg === 'action-primary') ?? value.pairs[0];
    const pair = CONTRAST_PAIRS.find(p => p.fg === first?.fg && p.bg === first?.bg);
    if (pair) {
      fill.value = pair.bg;
      label.value = pair.fg;
      kind = pair.kind;
    }
    get('message').textContent = '';
    render();
  };
  const setHost = (value?: string) => { document.documentElement.dataset.host = value === 'dark' ? 'dark' : 'light'; };
  app.onhostcontextchanged = ctx => { if (ctx.theme) setHost(ctx.theme); };
  app.connect().then(() => setHost(app.getHostContext()?.theme)).catch(() => {
    get('message').textContent = 'Host unavailable. Exploring bundled tokens.';
  });
}
