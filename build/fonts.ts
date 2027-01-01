/**
 * Fonts packaged with the bundled brands. The one list both the repo build
 * (copies the files, writes fonts/fonts.css) and the web platform (makes
 * reset.css @import that fonts.css) read, so the two can't drift apart.
 */

type FontFormat = {
  extension: 'woff2' | 'ttf';
  format: 'woff2' | 'truetype';
};

type FontFace = {
  suffix: string;
  weight: number;
  style: 'normal' | 'italic';
};

export type BrandFontConfig = {
  family: string;
  filePrefix: string;
  formats: FontFormat[];
  faces: FontFace[];
  /** Copy these files for existing consumers without declaring them in fonts.css. */
  legacyFiles?: string[];
  /** License file in assets/fonts/licenses/, copied next to the fonts in dist. */
  license?: string;
};

export const BRAND_FONT_CONFIGS: Record<string, BrandFontConfig[]> = {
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
  'operation-santa': [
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
      license: 'PlusJakartaSans-OFL.txt',
    },
  ],
  puente: [
    {
      family: 'Roboto',
      filePrefix: 'Roboto',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
        { suffix: 'Medium', weight: 500, style: 'normal' },
        { suffix: 'SemiBold', weight: 600, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
      ],
      license: 'Roboto-OFL.txt',
      // Deprecated Puente font paths remain available for direct imports.
      legacyFiles: ['PlusJakartaSans-Regular.woff2', 'PlusJakartaSans-Bold.woff2'],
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
  'altadena-bagel-co': [
    {
      family: 'Barlow Condensed',
      filePrefix: 'BarlowCondensed',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Medium', weight: 500, style: 'normal' },
        { suffix: 'SemiBold', weight: 600, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
        { suffix: 'ExtraBold', weight: 800, style: 'normal' },
      ],
      license: 'BarlowCondensed-OFL.txt',
    },
    {
      family: 'Barlow',
      filePrefix: 'Barlow',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
        { suffix: 'Medium', weight: 500, style: 'normal' },
        { suffix: 'SemiBold', weight: 600, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
      ],
      license: 'Barlow-OFL.txt',
    },
    {
      family: 'Oleo Script Swash Caps',
      filePrefix: 'OleoScriptSwashCaps',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
        { suffix: 'Bold', weight: 700, style: 'normal' },
      ],
      license: 'OleoScriptSwashCaps-OFL.txt',
    },
    {
      family: 'Permanent Marker',
      filePrefix: 'PermanentMarker',
      formats: [
        { extension: 'woff2', format: 'woff2' },
      ],
      faces: [
        { suffix: 'Regular', weight: 400, style: 'normal' },
      ],
      license: 'PermanentMarker-Apache-2.0.txt',
    },
  ],
};

export function expectedFontFiles(config: BrandFontConfig): string[] {
  return config.faces.flatMap((face) =>
    config.formats.map((fontFormat) => `${config.filePrefix}-${face.suffix}.${fontFormat.extension}`),
  );
}

export function buildFontFaceCss(config: BrandFontConfig): string {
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

/** Brands whose reset.css imports ./fonts/fonts.css. */
export const PACKAGED_FONT_BRANDS: ReadonlySet<string> = new Set(Object.keys(BRAND_FONT_CONFIGS));
