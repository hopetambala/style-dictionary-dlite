import { brands, bindBrand } from './brand';
import { bindCopy } from './copy';

const install = document.querySelector('.install')!;
bindCopy(install.querySelector('button')!, install.querySelector('code')!, install.querySelector('span')!);

const deck = document.querySelector<HTMLElement>('.deck')!;
let card = deck.querySelector<HTMLAnchorElement>('.specimen')!;
let middle = card.cloneNode(true) as HTMLAnchorElement;
let back = card.cloneNode(true) as HTMLAnchorElement;
deck.prepend(back, middle);
const controls = document.querySelector('.controls')!;
const indicators = document.getElementById('indicators')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let switching: ViewTransition | undefined;

const reset = document.querySelector<HTMLButtonElement>('#reset-brand')!;

function show(button: Element, index?: number) {
  const root = document.documentElement;
  // Count repeated key presses even before the browser captures the old page.
  const from = current;
  current = index === undefined ? 0 : (index + brands.length) % brands.length;
  const slug = index === undefined ? '' : brands[current].slug;
  if (!switching && slug === (root.dataset.brand ?? '')) return;
  const distance = (current - from + brands.length) % brands.length;
  const direction = distance <= brands.length / 2 ? 'next' : 'previous';
  delete deck.dataset.turn;
  card.classList.remove('deal');

  // Keep the outgoing artwork on its own sheet until it slips behind the stack.
  function change() {
    if (!reducedMotion.matches) {
      if (direction === 'next') [card, middle, back] = [middle, back, card];
      else [card, middle, back] = [back, card, middle];
    }
    selectBrand(slug);
  }

  if (!document.startViewTransition || reducedMotion.matches) {
    switching?.skipTransition();
    clearTransition();
    change();
    if (!reducedMotion.matches) deck.dataset.turn = direction;
    return;
  }

  const rect = button.getBoundingClientRect();
  root.style.setProperty('--origin-x', rect.left + rect.width / 2 + 'px');
  root.style.setProperty('--origin-y', rect.top + rect.height / 2 + 'px');
  root.classList.add('switching-brand');
  const transition = document.startViewTransition(async () => {
    if (switching !== transition) return;
    change();
    const illustration = card.querySelector<HTMLImageElement>('.illustration')!;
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
    if (switching === transition && !reducedMotion.matches) deck.dataset.turn = direction;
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
  back.className = 'sheet back';
  middle.className = 'sheet middle';
  for (const sheet of [back, middle]) {
    sheet.inert = true;
    sheet.removeAttribute('href');
    sheet.removeAttribute('aria-label');
  }
  card.className = 'sheet specimen';
  card.inert = false;
  card.dataset.card = slug;
  card.href = './catalog.html?brand=' + slug + '/default';
  card.setAttribute('aria-label', 'Explore ' + name + ' tokens');
  card.style.setProperty('--card', tokens.tkDliteSemanticColorBrand);
  card.style.setProperty('--card-ink', tokens.tkDliteSemanticColorTextOnBrand);
  card.style.setProperty('--face', face);
  card.style.setProperty('--size', size + 'cqw');
  card.querySelector('.serial')!.textContent = 'Brand no. ' + String(current + 1).padStart(2, '0');
  card.querySelector('.card-name')!.textContent = name;
  card.querySelector('.card-font')!.textContent = face;
  card.querySelector<HTMLImageElement>('.illustration')!.src = art;
  const palette = [tokens.tkDliteSemanticColorPrimary, tokens.tkDliteSemanticColorSecondary,
    accent, tokens.tkDliteSemanticColorBackground, tokens.tkDliteSemanticColorForeground];
  card.querySelector('.palette')!.replaceChildren(...palette.map(color => {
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
deck.addEventListener('animationend', event => {
  if (event.animationName === 'deal') card.classList.remove('deal');
  if (event.animationName === 'shuffle') delete deck.dataset.turn;
});
reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;
  switching?.skipTransition();
  delete deck.dataset.turn;
  card.classList.remove('deal');
});
const selectBrand = bindBrand(brand => {
  render(brand ? brands.indexOf(brand) : 0);
  reset.hidden = !brand;
});
if (!reducedMotion.matches) card.classList.add('deal');
reset.addEventListener('click', () => show(reset));
