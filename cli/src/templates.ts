// New brands inherit the shared token tiers without any bundled brand overrides.
export const brandTemplates = ['global'] as const;

export function renderBrand(name: string, base: typeof brandTemplates[number] = brandTemplates[0]) {
  const brand = {
    $extends: `{${base}}`,
    themes: { default: { modes: { light: {}, dark: {} } } },
  };
  return JSON.stringify({ [name]: brand }, null, 2) + '\n';
}

function styles(name: string) {
  return `.${name} {
  color: var(--tk-dlite-semantic-color-text-primary);
  background: var(--tk-dlite-semantic-color-surface-base);
  padding: var(--tk-dlite-semantic-spacing-400);
  border-radius: var(--tk-dlite-semantic-border-radius-lg);
}
`;
}

export const componentTemplates = {
  html(name: string) {
    return {
      [`${name}.html`]: `<div class="${name}">${name}</div>\n`,
      [`${name}.css`]: styles(name),
    };
  },
};

export const componentChoices = Object.keys(componentTemplates) as (keyof typeof componentTemplates)[];
