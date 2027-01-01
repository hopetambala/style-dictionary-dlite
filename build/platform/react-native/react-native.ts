/** @param distDir absolute output root; files land under `<distDir>/rn/`. */
export function reactNativePlatform(brandName: string, theme: string, mode: string, distDir: string) {
  return {
    rn: {
      brandName,
      transforms: [
        'attribute/cti', 'value/dtcg-color', 'value/shadow-css', 'value/dimension-to-number', 'value/duration-to-ms',
        ...(brandName === 'operation-santa' ? ['value/native-font-family'] : []),
        'name/brand-tier-camel',
      ],
      buildPath: `${distDir}/rn/${brandName}/${theme}/.tmp/`,
      files: [
        {
          destination: `${mode}.json`,
          format: 'json/flat-map',
        },
      ],
    },
  };
}
