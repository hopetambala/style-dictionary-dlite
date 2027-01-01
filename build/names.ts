/** Match the web custom property's segments to the React Native name transform. */
export function nativeTokenName(cssName: string) {
  return cssName.replace(/^--/, '').split('-').map((s, i) =>
    i === 0 ? s.toLowerCase() : s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(),
  ).join('');
}
