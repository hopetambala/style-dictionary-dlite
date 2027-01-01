import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { nativeTokenName } from '../build/names.ts';
import { AA_MIN, contrastRatio, semanticColors } from '../build/a11y/contrast.ts';

// Frozen four-file baseline from operation-santa v0.4.26 (the old external
// build snapshots). Compare every declaration, including maps, routes, fonts
// and layout. Only the documented button contrast adjustments may differ.
const baseline = (file: string) => readFileSync(`__tests__/__snapshots__/external/web/${file}.snap`, 'utf8');
const current = (file: string) => readFileSync(`dist/web/${file}`, 'utf8');
function declarations(css: string) {
  return Object.fromEntries([...css.matchAll(/--tk-dlite-([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));
}

for (const file of ['custom-media.css', 'breakpoints.json']) {
  test(`desktop ${file} is unchanged`, () => expect(current(file)).toBe(baseline(file)));
}

for (const file of ['variables.css', 'variables.dark.css']) {
  test(`Operation Santa ${file} preserves the desktop design except audited button colors`, () => {
    const previous = baseline('opsanta/default/' + file);
    const next = current('operation-santa/default/' + file);
    const dark = file === 'variables.dark.css';
    // Keep every historical declaration covered while allowing new roles.
    expect(declarations(next)).toMatchObject({
      ...declarations(previous),
      'semantic-color-text-on-feedback': dark ? '#1a1917' : '#ffffff',
      ...(dark && {
        'semantic-color-primary': '#32805e',
        'semantic-color-action-primary': '#32805e',
        'semantic-color-action-primary-hover': '#20865a',
        'semantic-color-action-primary-active': '#428051',
      }),
    });
  });

  test(`Operation Santa ${file} matches the native color exports including alpha`, async () => {
    const mode = file === 'variables.dark.css' ? 'dark' : 'light';
    const { tokens } = await import('../dist/rn/operation-santa/default/index.js');
    const native: Record<string, unknown> = tokens[mode];
    const colors = semanticColors(current('operation-santa/default/' + file));
    for (const [name, value] of Object.entries(colors)) {
      expect(native[nativeTokenName('tk-dlite-semantic-color-' + name)], name).toBe(value);
    }
  });

  test(`Operation Santa ${file} keeps app-specific text readable`, () => {
    const colors = semanticColors(current('operation-santa/default/' + file));
    const check = (fg: string, bg: string) => {
      expect(contrastRatio(colors[fg], colors[bg]), fg + ' on ' + bg).toBeGreaterThanOrEqual(AA_MIN.text);
    };
    check('text-on-brand', 'brand');
    check('letter-ink', 'letter-paper');
    check('map-pin', 'map-ground');
    check('map-pin', 'map-street');
    check('street-text', 'street-land');
    check('street-text', 'street-road');
    check('print-green', 'print-table-fill');
    for (const kind of ['standard', 'short', 'special', 'north-pole']) check('marker-paper', 'assignment-' + kind);
    for (let route = 1; route <= 10; route++) check('text-on-primary', 'route-' + route);
  });

  test(`Operation Santa ${file} button states meet AA`, () => {
    const old = semanticColors(baseline('opsanta/default/' + file));
    const colors = semanticColors(current('operation-santa/default/' + file));
    if (file === 'variables.dark.css') {
      expect(contrastRatio(old['action-primary'], old['surface-raised'])).toBeCloseTo(2.80, 2);
      expect(contrastRatio(old['text-on-primary'], old['feedback-danger'])).toBeLessThan(4.5);
    }
    for (const state of ['', '-hover', '-active']) {
      const fill = colors['action-primary' + state];
      expect(contrastRatio(fill, colors['surface-raised'])).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(colors['text-on-primary'], fill)).toBeGreaterThanOrEqual(4.5);
    }
    for (const kind of ['success', 'danger', 'success-active', 'danger-active']) {
      expect(contrastRatio(colors['text-on-feedback'], colors['feedback-' + kind])).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('street layers adapt to the screen while marker, icon and printed colors stay fixed', () => {
  const light = semanticColors(current('operation-santa/default/variables.css'));
  const dark = semanticColors(current('operation-santa/default/variables.dark.css'));
  const layers = ['land', 'road', 'park', 'campus', 'freeway', 'edge', 'text', 'water'];
  expect(layers.map(name => light['street-' + name])).toEqual([
    '#efeee9', '#ffffff', '#bbe7ce', '#f6ead4', '#95aac8', '#d2dadd', '#445463', '#8ed1ee',
  ]);
  expect(layers.map(name => dark['street-' + name])).toEqual([
    '#252a31', '#424951', '#203f33', '#3a3326', '#647790', '#303740', '#e6edf5', '#365871',
  ]);
  for (const role of ['rim', 'ink', 'highlight', 'link']) {
    expect(dark['route-' + role]).not.toBe(light['route-' + role]);
  }
  for (const [name, value] of Object.entries(light)) {
    if (/^(print|assignment|dev-icon|marker|site)-/.test(name)) expect(dark[name], name).toBe(value);
  }
  expect(light).toMatchObject({
    'assignment-standard': '#204a87', 'assignment-short': '#8f4310', 'assignment-special': '#67389b',
    'assignment-north-pole': '#93293f', 'print-green': '#214c3e', 'print-table-fill': '#e9eee6',
    'assignment-shadow': '#00000055', 'site-cursor': '#191a19', 'site-action-highlight': '#ffffff33',
  });
});
