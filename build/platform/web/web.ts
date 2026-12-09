/** @param distDir absolute output root; files land under `<distDir>/web/`. */
export function webPlatform(brandName: string, theme: string, mode: string, distDir: string) {
  const brandsWithPackagedFonts = new Set(['kooky', 'puente', 'survivor']);

  return {
    web: {
      brandName,
      transforms: ['attribute/cti', 'value/dtcg-color', 'value/shadow-css', 'value/cubic-bezier-css', 'name/brand-tier-kebab'],
      buildPath: `${distDir}/web/${brandName}/${theme}/`,
      files: [
        {
          destination: mode === 'light' ? 'variables.css' : `variables.${mode}.css`,
          format: 'css/variables',
        },
        ...(mode === 'light'
          ? [
              {
                destination: 'reset.css',
                format: 'css/reset',
                options: { brandName, includeFontsImport: brandsWithPackagedFonts.has(brandName) },
              },
              {
                destination: 'utilities.css',
                format: 'css/utilities',
                options: { brandName },
              },
              {
                destination: 'primitives.css',
                format: 'css/primitives',
                options: { brandName },
              },
              {
                destination: 'semantics.css',
                format: 'css/semantics',
                options: { brandName },
              },
              {
                destination: 'components.css',
                format: 'css/components',
                options: { brandName },
              },
            ]
          : []),
      ],
    },
  };
}

/** Brand-independent web outputs, built once from the shared semantic layer. */
export function webGlobalPlatform(distDir: string) {
  return {
    'web-global': {
      transforms: ['attribute/cti', 'name/brand-tier-kebab'],
      buildPath: `${distDir}/web/`,
      files: [
        { destination: 'custom-media.css', format: 'css/custom-media' },
        { destination: 'breakpoints.json', format: 'json/breakpoints' },
      ],
    },
  };
}
