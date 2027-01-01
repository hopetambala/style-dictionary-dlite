export function normalize(text: string) {
  return text.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    .replace(/^var\((.+)\)$/, '$1').replace(/^--/, '').replace(/[ ._]+/g, '-');
}

export function matchTokens<T extends { cssName: string; nativeKey: string }>(tokens: T[], query: string) {
  const term = normalize(query);
  const rank = (token: typeof tokens[number]) => {
    const full = normalize(token.cssName);
    const short = full.replace(/^tk-dlite-(semantic|primitive)-/, '');
    if (full === term || short === term || token.nativeKey === query) return 0;
    if (short.endsWith('-' + term)) return 1;
    if (term === '*' || full.includes(term)) return 2;
    return -1;
  };
  return tokens.filter(t => rank(t) >= 0).sort((a, b) => rank(a) - rank(b));
}
