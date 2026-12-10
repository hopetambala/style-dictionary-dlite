import fs from 'node:fs';
import path from 'node:path';
import type { TokenTree } from './types.ts';
import { loadTokenFiles, discoverThemes } from './tokens.ts';
import { resolveDocument, buildWeb, buildWebGlobal, buildReactNative } from './generate.ts';
import { GLOBALS_DIR, BRANDS_DIR, TIER_KEYS } from './paths.ts';

export interface BuildBrandOptions {
  /** Path to a `*.tokens.json` file whose top-level key(s) are brand names. Relative paths resolve against process.cwd(). */
  brandFile: string;
  /** Output root. Relative paths resolve against process.cwd(). Created if missing; existing files are overwritten, nothing else is deleted. */
  outDir: string;
}

export interface BuildBrandResult {
  /** The brands built, in order: the top-level keys of `brandFile`. */
  brands: string[];
  /** Absolute output root. Files are under `<outDir>/web/` and `<outDir>/rn/`. */
  outDir: string;
}

/**
 * Builds the brands in one outside brand file against dLite's bundled globals,
 * with the same pipeline as the repo build, into a folder the caller picks.
 *
 * Writes, per brand and theme:
 *   web/<brand>/<theme>/variables.css, variables.<mode>.css, reset.css, utilities.css,
 *   primitives.css, semantics.css, components.css
 *   rn/<brand>/<theme>/<mode>.js, <mode>.d.ts, index.js, index.d.ts
 * and once: web/custom-media.css, web/breakpoints.json.
 *
 * The brand may `$extends` `{global}` or any bundled dLite brand. Its name may not
 * be a tier key or a bundled brand name, since it would silently replace that node.
 */
export async function buildBrand({ brandFile, outDir }: BuildBrandOptions): Promise<BuildBrandResult> {
  if (typeof brandFile !== 'string' || brandFile === '') throw new Error('buildBrand: brandFile is required');
  if (typeof outDir !== 'string' || outDir === '') throw new Error('buildBrand: outDir is required');

  const brandPath = path.resolve(brandFile);
  const distDir = path.resolve(outDir);

  let brandDoc: unknown;
  try {
    brandDoc = JSON.parse(fs.readFileSync(brandPath, 'utf-8'));
  } catch (err) {
    throw new Error(`Cannot read brand file ${brandPath}: ${(err as Error).message}`);
  }
  if (!brandDoc || typeof brandDoc !== 'object' || Array.isArray(brandDoc)) {
    throw new Error(`${brandPath} must be a JSON object keyed by brand name`);
  }

  const bundled = { ...loadTokenFiles(GLOBALS_DIR), ...loadTokenFiles(BRANDS_DIR) };
  const brands = Object.keys(brandDoc);
  if (brands.length === 0) throw new Error(`${brandPath} declares no brand`);

  for (const name of brands) {
    if (TIER_KEYS.has(name)) {
      throw new Error(`"${name}" in ${brandPath} is a dLite token tier, not a brand name`);
    }
    if (name in bundled) {
      throw new Error(`"${name}" in ${brandPath} is already a bundled dLite brand; give the outside brand its own name`);
    }
  }

  const resolved = resolveDocument({ ...bundled, ...(brandDoc as TokenTree) });

  for (const name of brands) {
    const node = resolved[name];
    if (!node || typeof node !== 'object' || discoverThemes(node as TokenTree).length === 0) {
      throw new Error(`Brand "${name}" in ${brandPath} has no themes.<theme>.modes, so there is nothing to build`);
    }
  }

  fs.mkdirSync(distDir, { recursive: true });
  await buildWeb(resolved, brands, distDir);
  await buildWebGlobal(resolved, distDir);
  await buildReactNative(resolved, brands, distDir);

  return { brands, outDir: distDir };
}
