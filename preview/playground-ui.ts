import type { PlaygroundMode } from './playground-data.ts';

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

export function tokenRow(token: PlaygroundMode['tokens'][number]) {
  const row = element('div', '', 'token-row');
  const swatch = element('span', '', 'swatch');
  if (/^#[a-f\d]{3,8}$/i.test(token.cssValue)) swatch.style.backgroundColor = token.cssValue;
  else swatch.textContent = 'Aa';
  const web = element('div');
  web.append(element('code', token.cssName), element('strong', token.cssValue));
  const native = element('div');
  native.append(element('code', token.nativeKey), element('strong', JSON.stringify(token.nativeValue).replace(/^"|"$/g, '')));
  row.append(swatch, web, native);
  return row;
}
