import StyleDictionary from 'style-dictionary';

// A platform overlay leaves light and dark variables available to the same window.
export interface MacOSOverlay {
  fontSize: string;
  overrides: Record<string, string>;
}

StyleDictionary.registerFormat({
  name: 'css/macos',
  format: ({ dictionary, options }) => {
    const { fontSize, overrides } = options.macos as MacOSOverlay;
    const names = new Set(dictionary.allTokens.map(token => token.name));
    const lines = ['/* Generated macOS overrides. Load after the mode variables. */', 'html.mac {', '  font-size: ' + fontSize + ';'];
    for (const [role, value] of Object.entries(overrides)) {
      const name = 'tk-dlite-semantic-' + role;
      if (!names.has(name)) throw new Error('Unknown macOS override: ' + role);
      lines.push('  --' + name + ': ' + value + ';');
    }
    return [...lines, '}', ''].join('\n');
  },
});
