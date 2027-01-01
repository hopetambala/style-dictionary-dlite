import { AA_MIN, contrastRatio } from '../build/a11y/contrast.ts';
import { brands, bindBrand } from './brand';
import { bindCopy } from './copy';

const install = document.querySelector('.install')!;
bindCopy(install.querySelector('button')!, install.querySelector('code')!, install.querySelector('span')!);

const card = document.querySelector<HTMLAnchorElement>('.specimen')!;
const controls = document.querySelector('.controls')!;
const indicators = document.getElementById('indicators')!;
let current = 0;

const reset = document.querySelector<HTMLButtonElement>('#reset-brand')!;

function show(index: number) {
  selectBrand(brands[(index + brands.length) % brands.length].slug);
}

function render(index: number) {
  current = index;
  const { name, slug, tokens, art, size, accent } = brands[current];
  const face = tokens.tkDliteSemanticTypographyFontHeading;
  const background = tokens.tkDliteSemanticColorBrand;
  const ink = tokens.tkDliteSemanticColorTextOnBrand;
  // Kooky and Survivor need darker text for the small serial and typeface labels.
  const cardInk = contrastRatio(ink, background) >= AA_MIN.text ? ink : tokens.tkDlitePrimitiveColorNeutral900;
  card.href = './catalog.html?brand=' + slug + '/default';
  card.setAttribute('aria-label', 'Explore ' + name + ' tokens');
  card.style.setProperty('--card', background);
  card.style.setProperty('--card-ink', cardInk);
  card.style.setProperty('--face', face);
  card.style.setProperty('--size', size + 'cqw');
  document.getElementById('serial')!.textContent = 'Brand no. ' + String(current + 1).padStart(2, '0');
  document.getElementById('brand')!.textContent = name;
  document.getElementById('font')!.textContent = face;
  document.querySelector<HTMLImageElement>('#illustration')!.src = art;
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
  card.classList.add('deal');
}

brands.forEach(({name}, i) => {
  const dot = document.createElement('button');
  dot.setAttribute('aria-label', 'Show ' + name);
  dot.addEventListener('click', () => show(i));
  indicators.append(dot);
});
controls.firstElementChild!.addEventListener('click', () => show(current - 1));
controls.lastElementChild!.addEventListener('click', () => show(current + 1));
card.addEventListener('animationend', () => card.classList.remove('deal'));
const selectBrand = bindBrand(brand => {
  render(brand ? brands.indexOf(brand) : 0);
  reset.hidden = !brand;
});
reset.addEventListener('click', () => selectBrand(''));
