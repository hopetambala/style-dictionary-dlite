import fs from 'node:fs';
import { checkBrand, lintContrast, scaffoldBrand, scaffoldComponent, UsageError } from './commands.js';
import { brandTemplates, componentChoices } from './templates.js';

// An array is a closed choice of values with its default listed first.
export type Fields = Record<string, 'path' | 'argument' | readonly string[]>;
type Inputs<F extends Fields> = {
  -readonly [K in keyof F as F[K] extends string ? K : never]: string
} & {
  -readonly [K in keyof F as F[K] extends readonly string[] ? K : never]?:
    F[K] extends readonly (infer V)[] ? V : never
};
type Input<F extends Fields> = { [K in keyof Inputs<F>]: Inputs<F>[K] };

export function validateFields(fields: Fields, values: Record<string, unknown>, config = false): asserts values is Record<string, string> {
  for (const [key, value] of Object.entries(values)) {
    if (!Object.hasOwn(fields, key) || (config && fields[key] === 'argument')) {
      throw new UsageError(`Unknown option --${key}`);
    }
    if (typeof value !== 'string' || !value.trim()) throw new UsageError(`Expected a value for --${key}`);
    const field = fields[key];
    if (typeof field !== 'string' && !field.includes(value)) {
      throw new UsageError(`--${key} must be one of ${field.join(', ')}`);
    }
  }
  if (config) return;
  for (const [key, field] of Object.entries(fields)) {
    if (typeof field === 'string' && !Object.hasOwn(values, key)) {
      throw new UsageError(`Missing ${field === 'argument' ? key : '--' + key}`);
    }
  }
}

function command<const F extends Fields, R>(
  description: string,
  fields: F,
  handler: (input: Input<F>, options: { quiet: boolean }) => R,
  format: (result: Awaited<R>, input: Input<F>, version: string) => string,
) {
  // The same validation protects programmatic clients and parsed CLI arguments.
  async function run(input: Input<F>, options = { quiet: true }): Promise<Awaited<R>> {
    validateFields(fields, input);
    return await handler(input, options);
  }
  return {
    description, fields, run,
    async invoke(values: Record<string, string>, version: string) {
      const input = values as Input<F>;
      return format(await run(input, { quiet: false }), input, version);
    },
  };
}

const buildFields = { brand: 'path', out: 'path' } as const;
const created = (result: { created: string }) => `Created ${result.created}`;

export const registry = {
  build: command('Compile a brand to web/ and rn/.', buildFields,
    async ({ brand, out }, { quiet }) => {
      const { buildBrand } = await import('./api.js');
      return buildBrand({ brandFile: brand, outDir: out, quiet });
    },
    (result, _, version) => `\nBuilt ${result.brands.join(', ')} with style-dictionary-dlite-tokens ${version} into ${result.outDir}`,
  ),
  check: command('Compare expected files without modifying them.', buildFields,
    ({ brand, out }) => checkBrand({ brandFile: brand, outDir: out }),
    (differences, { out }) => {
      if (differences.length) throw new Error(differences.join('\n'));
      return `Build output matches ${out}`;
    },
  ),
  'scaffold brand': command('Create a brand extending {global} with light and dark modes.',
    { name: 'argument', out: 'path', template: brandTemplates },
    ({ name, out, template }) => scaffoldBrand(name, out, template), created,
  ),
  'scaffold component': command('Create plain HTML and CSS using semantic variables.',
    { name: 'argument', out: 'path', template: componentChoices },
    ({ name, out, template }) => scaffoldComponent(name, out, template), created,
  ),
  lint: command('Check one stylesheet against dLite’s AA contrast pairs.', { css: 'path' },
    ({ css }) => ({ errors: lintContrast(fs.readFileSync(css, 'utf8')) }),
    ({ errors }, { css }) => {
      if (errors.length) throw new Error(`${css}\n${errors.join('\n')}`);
      return `${css} passes dLite's AA contrast checks`;
    },
  ),
};

export type CommandName = keyof typeof registry;
export const commandNames = Object.keys(registry) as CommandName[];
