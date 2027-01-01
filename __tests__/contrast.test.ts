import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  AA_MIN,
  CONTRAST_PAIRS,
  contrastRatio,
  evaluatePairs,
  formatRatio,
  semanticColors,
  wcagLevel,
} from '../build/a11y/contrast.ts';

const DIST_WEB = path.resolve('dist/web');
const { brands } = JSON.parse(fs.readFileSync(path.join(DIST_WEB, 'manifest.json'), 'utf8')) as {
  brands: { path: string }[];
};

function readMode(theme: string, mode: string): Record<string, string> {
  const file = path.join(DIST_WEB, theme, mode === 'light' ? 'variables.css' : `variables.${mode}.css`);
  return semanticColors(fs.readFileSync(file, 'utf-8'));
}

describe('contrast math', () => {
  test('matches WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#ffffff', '#1b5fdb')).toBeCloseTo(5.67, 2);
  });

  test('composites translucent foregrounds over the background', () => {
    expect(contrastRatio('#00000000', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#000000ff', '#ffffff')).toBeCloseTo(21, 5);
  });

  test('levels', () => {
    expect(wcagLevel(7.1, 'text')).toBe('AAA');
    expect(wcagLevel(4.5, 'text')).toBe('AA');
    expect(wcagLevel(4.49, 'text')).toBe('fail');
    expect(wcagLevel(3, 'non-text')).toBe('AA');
    expect(wcagLevel(2.99, 'non-text')).toBe('fail');
  });
});

describe.each(brands)('$path meets WCAG 2.2 AA', ({ path: theme }) => {
  for (const mode of ['light', 'dark']) {
    describe(mode, () => {
      const colors = readMode(theme, mode);
      const results = evaluatePairs(colors);

      test('defines every token the gate needs', () => {
        expect(results).toHaveLength(CONTRAST_PAIRS.length);
      });

      test('text-secondary and text-tertiary stay distinct', () => {
        // Text hierarchy collapses if the two greys match (they did briefly in 0.4.0 work).
        expect(colors['text-secondary']).not.toBe(colors['text-tertiary']);
        const ratio = contrastRatio(colors['text-secondary'], colors['text-tertiary']);
        expect(ratio, `secondary vs tertiary is only ${formatRatio(ratio)}:1`).toBeGreaterThanOrEqual(1.3);
      });

      for (const r of results) {
        test(`${r.fg} on ${r.bg} ≥ ${AA_MIN[r.kind]}:1`, () => {
          expect(r.ratio, `${mode} ${r.fg} on ${r.bg}: ${r.fgHex} on ${r.bgHex} is ${formatRatio(r.ratio)}:1`).toBeGreaterThanOrEqual(
            AA_MIN[r.kind],
          );
        });
      }
    });
  }
});

test('Sneaks uses pure red on darker surfaces in dark mode', () => {
  expect(readMode('sneaks/default', 'dark')).toMatchObject({
    background: '#101010',
    'surface-base': '#101010',
    'surface-sunken': '#101010',
    'surface-raised': '#161616',
    'text-link': '#ff0000',
    'action-primary': '#ff0000',
    'focus-ring': '#ff0000',
    'action-primary-hover': '#ff6453',
    'action-primary-active': '#ff6453',
  });
});
