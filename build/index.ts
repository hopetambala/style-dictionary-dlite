import fs from 'node:fs';
import path from 'node:path';
import type { TokenTree } from './types.ts';
import { loadTokenFiles, discoverThemes } from './tokens.ts';
import { resolveDocument, buildWeb, buildWebGlobal, buildReactNative } from './generate.ts';
import { generateManifest } from './manifest/index.ts';
import { PACKAGE_ROOT, GLOBALS_DIR, BRANDS_DIR, FONTS_DIR, TIER_KEYS } from './paths.ts';

/**
 * The repo build: every brand in tokens/brands into <package root>/dist, plus
 * packaged fonts and the preview manifest. Not shipped in the npm package (it
 * deletes dist/); outside brands go through buildBrand() in build/api.ts.
 */

const DIST = path.join(PACKAGE_ROOT, 'dist');
const DIST_WEB = path.join(DIST, 'web');

console.log('Build started...');

fs.rmSync(DIST, { recursive: true, force: true });

// Load global + brand files into one document, then resolve $extends
const doc: TokenTree = {
  ...loadTokenFiles(GLOBALS_DIR),
  ...loadTokenFiles(BRANDS_DIR),
};

console.log('Resolving $extends references...');
const resolved = resolveDocument(doc);

const brandNames = Object.keys(resolved)
  .filter((k) => !TIER_KEYS.has(k))
  .sort();

await buildWeb(resolved, brandNames, DIST);
await buildWebGlobal(resolved, DIST);
await buildReactNative(resolved, brandNames, DIST);

console.log('\n==============================================');

type FontFormat = {
  extension: 'woff2' | 'ttf';
  format: 'woff2' | 'truetype';
};

type FontFace = {
  suffix: string;
  weight: number;
  style: 'normal' | 'italic';
};

type BrandFontConfig = {
  family: string;
  filePrefix: string;
  formats: FontFormat[];
  faces: FontFace[];
};

const BRAND_FONT_CONFIGS: Record<string, BrandFontConfig[]> = {
  kooky: [
    {
      family: 'Recoleta',
      filePrefix: 'Recoleta',
      formats: [
        { extension: 'woff2', format: 'woff2' },
        { extension: 'ttf', format: 'truetype' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
        { suffix: 'Medium', weight: 500, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
        { suffix: 'Black', weight: 900, style: 'normal' },
      ],
    },
  ],
  puente: [
    {
      family: 'Plus Jakarta Sans',
      filePrefix: 'PlusJakartaSans',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
      ],
    },
  ],
  survivor: [
    {
      family: 'Fraunces',
      filePrefix: 'Fraunces',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
      ],
    },
  ],
  sneaks: [
    {
      family: 'Space Grotesk',
      filePrefix: 'SpaceGrotesk',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Medium', weight: 500, style: 'normal' },
        { suffix: 'SemiBold', weight: 600, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
      ],
    },
    {
      family: 'Inter',
      filePrefix: 'Inter',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
      ],
    },
  ],
};

function expectedFontFiles(config: BrandFontConfig): string[] {
  return config.faces.flatMap((face) =>
    config.formats.map((fontFormat) => `${config.filePrefix}-${face.suffix}.${fontFormat.extension}`),
  );
}

function buildFontFaceCss(config: BrandFontConfig): string {
  const blocks = config.faces.map((face) => {
    const src = config.formats
      .map(
        (fontFormat) =>
          `url('../../fonts/${config.filePrefix}-${face.suffix}.${fontFormat.extension}') format('${fontFormat.format}')`,
      )
      .join(',\n       ');

    return `@font-face {
  font-family: '${config.family}';
  src: ${src};
  font-weight: ${face.weight};
  font-style: ${face.style};
}`;
  });

  return `/* ${config.family} font faces */\n${blocks.join('\n\n')}\n`;
}

// ── Font distribution for configured web brands ──
console.log('\nHandling font distribution...');
const fontSourceDir = FONTS_DIR;

// Only require assets/fonts if at least one font-packaged brand is being built
const builtFontBrands = Object.keys(BRAND_FONT_CONFIGS).filter((b) => resolved[b]);
if (builtFontBrands.length > 0 && !fs.existsSync(fontSourceDir)) {
  throw new Error(
    `Font packaging requires assets at ${fontSourceDir}, but directory does not exist.\n` +
      'Please add the configured brand font files in assets/fonts/.',
  );
}

for (const [brandName, fontConfigs] of Object.entries(BRAND_FONT_CONFIGS)) {
  if (!resolved[brandName]) continue;

  const requiredFiles = fontConfigs.flatMap(expectedFontFiles);
  const missingFiles = requiredFiles.filter((fileName) => !fs.existsSync(path.join(fontSourceDir, fileName)));
  if (missingFiles.length > 0) {
    throw new Error(
      `${brandName} requires missing font assets in assets/fonts/:\n- ${missingFiles.join('\n- ')}`,
    );
  }

  const fontBrandDir = path.join(DIST_WEB, brandName, 'fonts');
  fs.mkdirSync(fontBrandDir, { recursive: true });

  for (const fontFile of requiredFiles) {
    const src = path.join(fontSourceDir, fontFile);
    const dest = path.join(fontBrandDir, fontFile);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(src, dest);
      console.log(`✔︎ Copied font: ${fontFile} to ${fontBrandDir}`);
    }
  }

  const themes = [...new Set(discoverThemes(resolved[brandName] as TokenTree).map((combo) => combo.theme))];
  const fontFaceCss = fontConfigs.map(buildFontFaceCss).join('\n');

  for (const theme of themes) {
    const fontDistDir = path.join(DIST_WEB, brandName, theme, 'fonts');
    fs.mkdirSync(fontDistDir, { recursive: true });
    fs.writeFileSync(path.join(fontDistDir, 'fonts.css'), fontFaceCss);
    console.log(`✔︎ Generated: dist/web/${brandName}/${theme}/fonts/fonts.css`);
  }
}

console.log('\n==============================================');
console.log('\nBuild completed!');

// Generate preview manifest (brand/theme discovery for the preview app)
generateManifest(DIST_WEB);
