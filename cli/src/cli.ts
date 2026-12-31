#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { PACKAGE_ROOT } from './paths.js';
import { checkBrand, lintContrast, scaffoldBrand, scaffoldComponent, InvalidName } from './commands.js';

const USAGE = `Usage: dlite-tokens build --brand <file.tokens.json> --out <dir>
       dlite-tokens check --brand <file.tokens.json> --out <dir>
       dlite-tokens scaffold brand <name> --out <dir>
       dlite-tokens scaffold component <name> --out <dir>
       dlite-tokens lint --css <variables.css>

build     Compile a brand to web/ and rn/ under the output directory.
check     Fail on missing or changed build output without modifying it.
scaffold  Create a brand file or HTML/CSS component. Use lower-kebab-case.
lint      Check semantic colors in one mode against dLite's AA contrast pairs.

-h, --help      Show this help
-v, --version   Print the package version`;

function version(): string {
  return JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf-8')).version;
}

function usage(message: string) {
  console.error(`${message}\n\n${USAGE}`);
  return 2;
}

async function main(argv: string[]): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        brand: { type: 'string' },
        out: { type: 'string' },
        css: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    });
  } catch (err) {
    return usage((err as Error).message);
  }

  const { values, positionals } = parsed;
  if (values.help || values.version) {
    console.log(values.help ? USAGE : version());
    return 0;
  }

  const [command, kind, name] = positionals;
  const { brand, out, css } = values;
  try {
    switch (command) {
      case 'build':
      case 'check': {
        if (positionals.length !== 1 || !brand || !out || css !== undefined) {
          return usage(`${command} needs both --brand and --out`);
        }
        const options = { brandFile: brand, outDir: out };
        if (command === 'check') {
          const differences = await checkBrand(options);
          if (differences.length) throw new Error(differences.join('\n'));
          console.log(`Build output matches ${out}`);
        } else {
          const { buildBrand } = await import('./api.js');
          const result = await buildBrand(options);
          console.log(`\nBuilt ${result.brands.join(', ')} with style-dictionary-dlite-tokens ${version()} into ${result.outDir}`);
        }
        break;
      }
      case 'scaffold': {
        if (positionals.length !== 3 || !out || brand !== undefined || css !== undefined ||
            (kind !== 'brand' && kind !== 'component')) {
          return usage('scaffold needs brand or component, a name and --out');
        }
        const created = kind === 'brand' ? scaffoldBrand(name, out) : scaffoldComponent(name, out);
        console.log(`Created ${created}`);
        break;
      }
      case 'lint': {
        if (positionals.length !== 1 || !css || out !== undefined || brand !== undefined) {
          return usage('lint needs --css');
        }
        const errors = lintContrast(fs.readFileSync(css, 'utf8'));
        if (errors.length) throw new Error(`${css}\n${errors.join('\n')}`);
        console.log(`${css} passes dLite's AA contrast checks`);
        break;
      }
      default:
        return usage(command ? `Unknown command: ${command}` : 'Missing command');
    }
    return 0;
  } catch (err) {
    if (err instanceof InvalidName) return usage(err.message);
    console.error(`\ndlite-tokens: ${(err as Error).message}`);
    return 1;
  }
}

process.exitCode = await main(process.argv.slice(2));
