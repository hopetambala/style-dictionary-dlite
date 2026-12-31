import StyleDictionary from 'style-dictionary';
import fs from 'node:fs';
import path from 'node:path';
import type { TokenTree } from './types.ts';
import { deepMerge, resolveExtends, extractTokens, discoverThemes } from './tokens.ts';
import './transforms/index.ts';
import './formats/index.ts';
import { webPlatform, webGlobalPlatform, reactNativePlatform } from './platform/index.ts';

/**
 * The generation core shared by the repo build (build/index.ts) and the public
 * buildBrand() API (build/api.ts). Everything is written under `distDir`, which
 * must be absolute; nothing here reads or writes relative to process.cwd().
 */

export function resolveDocument(doc: TokenTree): TokenTree {
  // These brands shipped the original semantic colors before global added
  // its AA overrides. Preserve only those inherited tokens. Apply them before
  // resolving $extends so descendants inherit the same colors and explicit
  // brand and theme choices still win.
  const colors = (doc.semantic as TokenTree | undefined)?.color as TokenTree | undefined;
  const root = { ...doc };
  if (colors) {
    const warning = { 'feedback-warning-fg': colors['feedback-warning-fg'] };
    const feedback = { ...warning, 'feedback-danger': colors['feedback-danger'] };
    for (const [name, color] of Object.entries({ kooky: warning, sneaks: feedback, survivor: feedback })) {
      const brand = doc[name] as TokenTree | undefined;
      if (brand?.$extends === '{global}') root[name] = deepMerge({ color }, brand);
    }
  }
  return resolveExtends(root, root) as TokenTree;
}

function sortedCombos(brand: TokenTree) {
  const combos = discoverThemes(brand);
  combos.sort((a, b) => a.theme.localeCompare(b.theme) || a.mode.localeCompare(b.mode));
  return combos;
}

/** CSS per brand/theme/mode under `<distDir>/web/<brand>/<theme>/`. */
export async function buildWeb(resolved: TokenTree, brandNames: string[], distDir: string, quiet = false): Promise<void> {
  const primitives = (resolved.primitive ?? {}) as TokenTree;

  for (const brandName of brandNames) {
    for (const { theme, mode } of sortedCombos(resolved[brandName] as TokenTree)) {
      if (!quiet) console.log(`\n==============================================\n\nProcessing web: [${brandName}] [${theme}] [${mode}]`);

      const tokens = extractTokens(resolved, brandName, theme, mode, primitives);

      const sd = new StyleDictionary({
        tokens,
        usesDtcg: true,
        log: { verbosity: quiet ? 'silent' : 'default' },
        platforms: webPlatform(brandName, theme, mode, distDir),
      } as any);

      await sd.buildAllPlatforms();
    }
  }
}

/** Brand-independent web outputs: `<distDir>/web/custom-media.css` and `breakpoints.json`. */
export async function buildWebGlobal(resolved: TokenTree, distDir: string, quiet = false): Promise<void> {
  if (!quiet) console.log(`\n==============================================\n\nProcessing web: [global]`);
  const semantic = (resolved.semantic ?? {}) as TokenTree;
  const sd = new StyleDictionary({
    tokens: { breakpoint: structuredClone(semantic.breakpoint) },
    usesDtcg: true,
    log: { verbosity: quiet ? 'silent' : 'default' },
    platforms: webGlobalPlatform(distDir),
  } as any);
  await sd.buildAllPlatforms();
}

/** Combined JS + .d.ts per brand/theme under `<distDir>/rn/<brand>/<theme>/`. */
export async function buildReactNative(resolved: TokenTree, brandNames: string[], distDir: string, quiet = false): Promise<void> {
  const primitives = (resolved.primitive ?? {}) as TokenTree;

  for (const brandName of brandNames) {
    // Group modes by theme
    const themeMap = new Map<string, string[]>();
    for (const { theme, mode } of sortedCombos(resolved[brandName] as TokenTree)) {
      if (!themeMap.has(theme)) themeMap.set(theme, []);
      themeMap.get(theme)!.push(mode);
    }

    for (const theme of Array.from(themeMap.keys()).sort()) {
      const modes = themeMap.get(theme)!.sort();
      if (!quiet) console.log(`\n==============================================\n\nProcessing react-native: [${brandName}] [${theme}]`);

      // Build each mode to a temp JSON file
      for (const mode of modes) {
        const tokens = extractTokens(resolved, brandName, theme, mode, primitives);

        const sd = new StyleDictionary({
          tokens,
          usesDtcg: true,
          log: { verbosity: quiet ? 'silent' : 'default' },
          platforms: reactNativePlatform(brandName, theme, mode, distDir),
        } as any);

        await sd.buildAllPlatforms();
      }

      // Read temp JSON files and write separate mode files + barrel index
      const outDir = path.join(distDir, 'rn', brandName, theme);
      const tmpDir = path.join(outDir, '.tmp');

      for (const mode of modes) {
        const data = fs.readFileSync(path.join(tmpDir, `${mode}.json`), 'utf-8');
        const capMode = mode.charAt(0).toUpperCase() + mode.slice(1);

        // .js
        fs.writeFileSync(
          path.join(outDir, `${mode}.js`),
          `export const ${mode} = ${data};\n`,
        );
        // .d.ts
        fs.writeFileSync(
          path.join(outDir, `${mode}.d.ts`),
          `export declare const ${mode}: ${data};\nexport type ${capMode}Tokens = typeof ${mode};\n`,
        );
      }

      // Barrel index
      const imports = modes.map((m) => `import { ${m} } from './${m}.js';`);
      const reExports = modes.map((m) => `export { ${m} } from './${m}.js';`);
      const modeNames = modes.join(', ');

      // index.js
      const indexJs = [
        ...imports,
        '',
        ...reExports,
        '',
        `export const tokens = { ${modeNames} };`,
        '',
      ].join('\n');
      fs.writeFileSync(path.join(outDir, 'index.js'), indexJs);

      // index.d.ts
      const dtsReExports = modes.map((m) => `export { ${m} } from './${m}.js';`);
      const indexDts = [
        ...dtsReExports,
        '',
        `export declare const tokens: { ${modes.map((m) => `readonly ${m}: typeof import('./${m}.js').${m}`).join('; ')} };`,
        `export type Tokens = (typeof tokens)[keyof typeof tokens];`,
        '',
      ].join('\n');
      fs.writeFileSync(path.join(outDir, 'index.d.ts'), indexDts);

      // Clean up temp files
      fs.rmSync(tmpDir, { recursive: true, force: true });

      if (!quiet) {
        for (const mode of modes) console.log(`✔︎ rn/${brandName}/${theme}/${mode}.js`);
        console.log(`✔︎ rn/${brandName}/${theme}/index.js`);
      }
    }
  }
}
