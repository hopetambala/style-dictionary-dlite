import { bindBrand, brands, type Brand } from './brand';
import { setupSearch } from './search';

const theme = document.querySelector<HTMLSelectElement>('#theme')!;
const project = document.querySelector<HTMLInputElement>('#project');
const sections = Array.from(document.querySelectorAll<HTMLElement>('main section'));
const contents = document.getElementById('contents')!;
const jump = document.querySelector<HTMLSelectElement>('#jump')!;

for (const brand of brands) theme.add(new Option(brand.name, brand.slug));
const sample = project ? undefined : createSample();
const select = bindBrand(brand => {
  theme.value = brand?.slug ?? '';
  sample?.(brand ?? brands.find(b => b.slug === 'puente')!);
});
theme.addEventListener('change', () => select(theme.value));

const links = sections.map(section => {
  if (section.dataset.group) {
    const group = document.createElement('strong');
    group.textContent = section.dataset.group;
    contents.append(group);
  }
  const title = section.querySelector('h2')!.textContent!;
  const link = document.createElement('a');
  link.href = '#' + section.id;
  link.textContent = title;
  contents.append(link);
  jump.add(new Option(title, section.id));
  return link;
});
jump.addEventListener('change', () => { location.hash = jump.value; });

let active = -1;
function trackSection() {
  const bottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  let index = 0;
  sections.forEach((section, i) => {
    if (bottom || section.getBoundingClientRect().top < 135) index = i;
  });
  if (index === active) return;
  links[active]?.removeAttribute('aria-current');
  active = index;
  links[index].setAttribute('aria-current', 'location');
  jump.value = sections[index].id;
}
trackSection();
window.addEventListener('scroll', trackSection, { passive: true });

function codeBlock(code: HTMLElement) {
  const pre = code.parentElement!;
  const bar = document.createElement('div');
  bar.className = 'code-bar';
  const filename = document.createElement('span');
  filename.textContent = pre.dataset.file ?? 'Terminal';
  const button = document.createElement('button');
  button.textContent = 'Copy';
  button.setAttribute('aria-live', 'polite');
  bar.append(filename, button);
  pre.before(bar);
  let reset: number;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent!);
      button.textContent = 'Copied!';
    } catch {
      window.getSelection()?.selectAllChildren(code);
      button.textContent = 'Selected';
    }
    clearTimeout(reset);
    reset = window.setTimeout(() => { button.textContent = 'Copy'; }, 2200);
  });
}
document.querySelectorAll<HTMLElement>('pre code').forEach(codeBlock);

if (project) {
  const hint = document.getElementById('name-tip')!;
  const original = hint.textContent;
  const reserved = ['global', 'primitive', 'semantic', ...brands.map(b => b.slug)];
  const examples = Array.from(document.querySelectorAll('main code, .code-bar span'))
    .filter(node => node.textContent?.includes('acme'))
    .map(node => ({ node, text: node.textContent! }));
  const update = () => {
    const name = project.value;
    const valid = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name) && !reserved.includes(name);
    project.setAttribute('aria-invalid', String(!valid));
    hint.textContent = valid ? original : 'Choose an unused lowercase name like river-shop. Examples show acme until the name is valid.';
    for (const { node, text } of examples) node.textContent = text.replaceAll('acme', valid ? name : 'acme');
  };
  project.addEventListener('input', update);
  update();
}

function createSample() {
  const demo = document.querySelector<HTMLElement>('.sample')!;
  const output = document.querySelector<HTMLOutputElement>('#value')!;
  const copy = document.querySelector<HTMLButtonElement>('#sample-copy')!;
  const modeButtons = document.querySelectorAll<HTMLButtonElement>('.demo-bar button');
  const examples = Array.from(document.querySelectorAll('[data-example]'), node => ({ node, text: node.textContent! }));
  const token = '--tk-dlite-semantic-color-action-primary';
  const styles = document.createElement('link');
  const components = document.createElement('link');
  styles.rel = components.rel = 'stylesheet';
  document.head.append(styles, components);
  let current: Brand;
  let dark = false;
  styles.onload = () => {
    output.value = getComputedStyle(demo).getPropertyValue(token).trim();
    copy.disabled = false;
  };
  styles.onerror = components.onerror = () => { output.value = 'Sample unavailable'; };

  function render(brand: Brand) {
    current = brand;
    const path = brand.slug + '/default';
    const base = import.meta.env.BASE_URL + 'web/' + path + '/';
    const file = dark ? 'variables.dark.css' : 'variables.css';
    output.value = 'Loading…';
    copy.disabled = true;
    styles.href = base + file;
    if (!components.href.endsWith(base + 'components.css')) components.href = base + 'components.css';
    document.getElementById('demo-title')!.textContent = brand.name + ' / Default';
    document.querySelector<HTMLAnchorElement>('[data-catalog]')!.href = './catalog.html?brand=' + path;
    for (const { node, text } of examples) {
      node.textContent = text.replaceAll('puente/default', path).replace('variables.css', file);
    }
  }
  modeButtons.forEach((button, i) => button.addEventListener('click', () => {
    dark = i === 1;
    modeButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    render(current);
  }));
  let reset: number;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(token);
      copy.textContent = 'Copied!';
    } catch {
      window.getSelection()?.selectAllChildren(document.querySelector('#preview code')!);
      copy.textContent = 'Selected';
    }
    clearTimeout(reset);
    reset = window.setTimeout(() => { copy.textContent = 'Copy token'; }, 2000);
  });
  return render;
}

setupSearch();
