// Templates are local and deterministic. Each renderer returns files relative
// to a new component directory or, for a brand, the requested output directory.
export const brandTemplates = ['puente', 'altadena-bagel-co'] as const;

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
  react(name: string) {
    const component = name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join('');
    return {
      [`${name}.tsx`]: `import type { ReactNode } from 'react';
import './${name}.css';

export function ${component}({ children }: { children: ReactNode }) {
  return <div className="${name}">{children}</div>;
}
`,
      [`${name}.css`]: styles(name),
    };
  },
};

export const componentChoices = Object.keys(componentTemplates) as (keyof typeof componentTemplates)[];
