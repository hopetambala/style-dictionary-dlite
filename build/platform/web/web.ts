import type { MacOSOverlay } from '../../formats/css-macos.ts';
import { PACKAGED_FONT_BRANDS } from '../../fonts.ts';

/** @param distDir absolute output root; files land under `<distDir>/web/`. */
export function webPlatform(brandName: string, theme: string, mode: string, distDir: string, macos?: MacOSOverlay) {
  // Opt in only the themes whose component colors have been audited together.
  const semanticControls = ['kooky', 'sneaks', 'survivor', 'operation-santa'].includes(brandName);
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
              ...(macos ? [{ destination: 'macos.css', format: 'css/macos', options: { macos } }] : []),
              {
                destination: 'reset.css',
                format: 'css/reset',
                options: { brandName, includeFontsImport: PACKAGED_FONT_BRANDS.has(brandName) },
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
                options: { brandName, semanticControls },
              },
              {
                destination: 'components.css',
                format: 'css/components',
                options: { brandName, semanticControls },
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
