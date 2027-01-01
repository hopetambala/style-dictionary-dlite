#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { PACKAGE_ROOT } from './paths.js';
import { UsageError } from './commands.js';
import { defaultsFor } from './config.js';
import { commandNames, registry, type Fields } from './registry.js';

function help(names = commandNames) {
  const usage = names.map(name => {
    const { fields, description } = registry[name];
    const args = Object.entries(fields).map(([key, field]) => {
      if (field === 'argument') return `<${key}>`;
      if (field === 'path') return `--${key} <${key === 'out' ? 'dir' : 'file'}>`;
      if (field === 'text') return `--${key} <${key}>`;
      if (field === 'optional') return `[--${key} <${key}>]`;
      return `[--${key} ${field.join('|')}]`;
    });
    return `dlite-tokens ${name} ${args.join(' ')}\n         ${description}`;
  });
  const list = names.some(name => 'template' in registry[name].fields)
    ? '--list-templates  List choices for a scaffold command\n'
    : '';
  const mcp = names === commandNames ? '\n       dlite-tokens mcp --help\n         Serve MCP tools or print client configuration.' : '';
  return `Usage: ${usage.join('\n       ')}${mcp}

--config <file>   Read defaults from a JSON file (default: ./dlite.config.json)
${list}-h, --help        Show help
-v, --version     Print the package version`;
}

function parse(argv: string[]) {
  const options = Object.fromEntries(Object.values(registry).flatMap(({ fields }) =>
    Object.entries(fields).filter(([, field]) => field !== 'argument').map(([key]) => [key, { type: 'string' as const }]),
  ));
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...options,
      config: { type: 'string' },
      'list-templates': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
}

async function main(argv: string[]) {
  let parsed;
  try {
    parsed = parse(argv);
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
  const { positionals, values } = parsed;
  const { help: showHelp, version: showVersion, config, 'list-templates': list, ...flags } = values;
  const name = commandNames.find(key => key.split(' ').every((word, i) => positionals[i] === word));
  if (showHelp) return help(name ? [name] : commandNames);
  const version: string = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8')).version;
  if (showVersion) return version;
  if (!name) throw new UsageError(positionals.length ? `Unknown command: ${positionals.join(' ')}` : 'Missing command');

  const command = registry[name];
  const fields: Fields = command.fields;
  const args = positionals.slice(name.split(' ').length);
  if (list) {
    if (!Array.isArray(fields.template) || args.length || Object.keys(flags).length) {
      throw new UsageError('Use --list-templates with a scaffold command and no other arguments');
    }
    return fields.template.join('\n');
  }

  const input = defaultsFor(name, config);
  Object.assign(input, flags);
  for (const [key, field] of Object.entries(fields)) {
    if (field === 'argument' && args.length) input[key] = args.shift()!;
  }
  if (args.length) throw new UsageError(`Unexpected argument: ${args[0]}`);
  return command.invoke(input, version);
}

try {
  if (process.argv[2] === 'mcp') {
    const { start } = await import('./mcp/start.js');
    await start(process.argv.slice(3));
  } else {
    console.log(await main(process.argv.slice(2)));
  }
} catch (error) {
  const usage = error instanceof UsageError;
  const hint = process.argv[2] === 'mcp' ? 'See dlite-tokens mcp --help' : help();
  console.error(`dlite-tokens: ${(error as Error).message}${usage ? '\n\n' + hint : ''}`);
  process.exitCode = usage ? 2 : 1;
}
