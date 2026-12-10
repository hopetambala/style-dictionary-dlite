#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { buildBrand } from './api.ts';
import { PACKAGE_ROOT } from './paths.ts';

const USAGE = `Usage: dlite-tokens build --brand <file.tokens.json> --out <dir>

Builds an outside brand file against dLite's globals into <dir>:
  <dir>/web/<brand>/<theme>/variables.css (+ variables.<mode>.css and class layers)
  <dir>/web/custom-media.css, <dir>/web/breakpoints.json
  <dir>/rn/<brand>/<theme>/*.js

Options:
  --brand <file>  brand token file (required)
  --out <dir>     output folder, created if missing (required)
  -h, --help      show this help
  -v, --version   print the package version`;

function version(): string {
  return JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf-8')).version;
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
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    });
  } catch (err) {
    console.error(`${(err as Error).message}\n\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;

  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (values.version) {
    console.log(version());
    return 0;
  }

  const [command, ...extra] = positionals;
  if (command !== 'build' || extra.length > 0) {
    console.error(`${command ? `Unknown command: ${[command, ...extra].join(' ')}\n\n` : ''}${USAGE}`);
    return 2;
  }
  if (!values.brand || !values.out) {
    console.error(`build needs both --brand and --out\n\n${USAGE}`);
    return 2;
  }

  try {
    const result = await buildBrand({ brandFile: values.brand, outDir: values.out });
    console.log(`\nBuilt ${result.brands.join(', ')} with style-dictionary-dlite-tokens ${version()} into ${result.outDir}`);
    return 0;
  } catch (err) {
    console.error(`\ndlite-tokens: ${(err as Error).message}`);
    return 1;
  }
}

process.exitCode = await main(process.argv.slice(2));
