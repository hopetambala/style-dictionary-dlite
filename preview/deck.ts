import { brands, bindBrand } from './brand';
import { bindCopy } from './copy';

const install = document.querySelector('.install')!;
bindCopy(install.querySelector('button')!, install.querySelector('code')!, install.querySelector('span')!);

const card = document.querySelector<HTMLAnchorElement>('.specimen')!;
const illustration = document.querySelector<HTMLImageElement>('#illustration')!;
const controls = document.querySelector('.controls')!;
const indicators = document.getElementById('indicators')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let switching: ViewTransition | undefined;

const reset = document.querySelector<HTMLButtonElement>('#reset-brand')!;

function show(button: Element, index?: number) {
  const root = document.documentElement;
  // Count repeated key presses even before the browser captures the old page.
  current = index === undefined ? 0 : (index + brands.length) % brands.length;
  const slug = index === undefined ? '' : brands[current].slug;
  if (!switching && slug === (root.dataset.brand ?? '')) return;
  card.classList.remove('deal');
  if (!document.startViewTransition || reducedMotion.matches) {
    switching?.skipTransition();
    clearTransition();
    selectBrand(slug);
    if (!reducedMotion.matches) card.classList.add('deal');
    return;
  }

  const rect = button.getBoundingClientRect();
  root.style.setProperty('--origin-x', rect.left + rect.width / 2 + 'px');
  root.style.setProperty('--origin-y', rect.top + rect.height / 2 + 'px');
  root.classList.add('switching-brand');
  const transition = document.startViewTransition(async () => {
    if (switching !== transition) return;
    selectBrand(slug);
    // Capture the new artwork and typeface together, then anchor the controls
    // when the heading above them wraps differently on narrow screens.
    await Promise.allSettled([illustration.decode(), document.fonts.ready]);
    if (switching === transition && button !== reset) {
      window.scrollBy({ top: button.getBoundingClientRect().top - rect.top, behavior: 'instant' });
    }
  });
  switching = transition;
  // Start the deal on the live view, after the artwork and fonts are ready.
  // A second key press can supersede the snapshot before it is ready.
  transition.ready.then(() => {
    if (switching === transition) card.classList.add('deal');
  }, () => {});
  transition.finished.then(() => {
    if (switching === transition) clearTransition();
  });
}

function clearTransition() {
  switching = undefined;
  const root = document.documentElement;
  root.classList.remove('switching-brand');
  root.style.removeProperty('--origin-x');
  root.style.removeProperty('--origin-y');
}

function render(index: number) {
  current = index;
  const { name, slug, tokens, art, size, accent } = brands[current];
  const face = tokens.tkDliteSemanticTypographyFontHeading;
  card.href = './catalog.html?brand=' + slug + '/default';
  card.setAttribute('aria-label', 'Explore ' + name + ' tokens');
  card.style.setProperty('--card', tokens.tkDliteSemanticColorBrand);
  card.style.setProperty('--card-ink', tokens.tkDliteSemanticColorTextOnBrand);
  card.style.setProperty('--face', face);
  card.style.setProperty('--size', size + 'cqw');
  document.getElementById('serial')!.textContent = 'Brand no. ' + String(current + 1).padStart(2, '0');
  document.getElementById('brand')!.textContent = name;
  document.getElementById('font')!.textContent = face;
  illustration.src = art;
  const palette = [tokens.tkDliteSemanticColorPrimary, tokens.tkDliteSemanticColorSecondary,
    accent, tokens.tkDliteSemanticColorBackground, tokens.tkDliteSemanticColorForeground];
  document.getElementById('palette')!.replaceChildren(...palette.map(color => {
    const chip = document.createElement('span');
    chip.style.backgroundColor = color;
    chip.title = color;
    return chip;
  }));
  document.getElementById('announcement')!.textContent = name + ', ' + (current + 1) + ' of ' + brands.length;
  Array.from(indicators.children).forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === current)));
}

brands.forEach(({name}, i) => {
  const dot = document.createElement('button');
  dot.setAttribute('aria-label', 'Show ' + name);
  dot.addEventListener('click', () => show(dot, i));
  indicators.append(dot);
});
const previous = controls.firstElementChild!;
const next = controls.lastElementChild!;
previous.addEventListener('click', () => show(previous, current - 1));
next.addEventListener('click', () => show(next, current + 1));
if (!reducedMotion.matches) card.classList.add('deal');
card.addEventListener('animationend', () => card.classList.remove('deal'));
const selectBrand = bindBrand(brand => {
  render(brand ? brands.indexOf(brand) : 0);
  reset.hidden = !brand;
});
reset.addEventListener('click', () => show(reset));
