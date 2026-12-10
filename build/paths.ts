import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The package root, found from this file rather than process.cwd(), so the build
 * finds its own token sources whether it runs from a checkout (build/*.ts via tsx)
 * or from an installed package (lib/*.js). Both sit one level below the root.
 */
export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const GLOBALS_DIR = path.join(PACKAGE_ROOT, 'tokens', 'globals');
export const BRANDS_DIR = path.join(PACKAGE_ROOT, 'tokens', 'brands');
export const FONTS_DIR = path.join(PACKAGE_ROOT, 'assets', 'fonts');

/** Top-level keys of the token document that are tiers, not brands. */
export const TIER_KEYS = new Set(['global', 'primitive', 'semantic']);
