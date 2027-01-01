import { rememberBrand, selectedBrand } from './selection';
import { light as kooky } from '../dist/rn/kooky/default/light.js';
import { light as puente } from '../dist/rn/puente/default/light.js';
import { light as bagel } from '../dist/rn/altadena-bagel-co/default/light.js';
import { light as sneaks } from '../dist/rn/sneaks/default/light.js';
import { light as santa } from '../dist/rn/operation-santa/default/light.js';
import { light as survivor } from '../dist/rn/survivor/default/light.js';
import flower from './art/flower.svg';
import bridge from './art/bridge.svg';
import bagelArt from './art/bagel.svg';
import shoe from './art/shoe.svg';
import santaMark from './art/operation-santa.svg';
import mountains from './art/mountains.svg';

export const brands = [
  { slug: 'kooky', name: 'Kooky', tokens: kooky, art: flower, paper: '#ffe479', size: 13.9, accent: kooky.tkDliteSemanticColorActionSecondary },
  { slug: 'puente', name: 'Puente', tokens: puente, art: bridge, paper: '#94c6ff', size: 11.4, accent: puente.tkDliteSemanticColorActionPrimary },
  { slug: 'altadena-bagel-co', name: 'Altadena Bagel Co', tokens: bagel, art: bagelArt, paper: '#ffb383', size: 8.6, accent: bagel.tkDliteSemanticColorActionSecondary },
  { slug: 'sneaks', name: 'Sneaks', tokens: sneaks, art: shoe, paper: '#fda5c2', size: 12.2, accent: sneaks.tkDliteSemanticColorActionPrimary },
  { slug: 'operation-santa', name: 'Operation Santa', tokens: santa, art: santaMark, paper: santa.tkDliteSemanticColorBrand, ink: santa.tkDliteSemanticColorTextOnBrand, size: 8.1, accent: santa.tkDliteSemanticColorFeedbackDanger },
  { slug: 'survivor', name: 'Survivor', tokens: survivor, art: mountains, paper: '#add989', size: 10.4, accent: survivor.tkDliteSemanticColorFeedbackInfo },
];

export type Brand = typeof brands[number];

function applyBrand(slug: string | null) {
  const brand = brands.find(b => b.slug === slug);
  const root = document.documentElement;
  if (brand) {
    const t = brand.tokens;
    root.dataset.brand = brand.slug;
    const properties = {
      '--paper': t.tkDliteSemanticColorBackground,
      '--ink': t.tkDliteSemanticColorForeground,
      '--primary': t.tkDliteSemanticColorActionPrimary,
      '--secondary': t.tkDliteSemanticColorSecondary,
      '--heading': t.tkDliteSemanticTypographyFontHeading,
      '--body': t.tkDliteSemanticTypographyFontBody,
      '--base-radius': t.tkDliteSemanticBorderRadiusMd + 'px',
    };
    for (const [key, value] of Object.entries(properties)) root.style.setProperty(key, value);
  } else {
    delete root.dataset.brand;
    for (const key of ['paper', 'ink', 'primary', 'secondary', 'heading', 'body', 'base-radius']) {
      root.style.removeProperty('--' + key);
    }
  }
  return brand;
}

export function bindBrand(render?: (brand?: Brand) => void) {
  const restore = () => {
    const brand = applyBrand(selectedBrand());
    render?.(brand);
  };
  restore();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
  return (slug: string) => {
    const brand = applyBrand(slug);
    rememberBrand(brand?.slug ?? '');
    render?.(brand);
  };
}
