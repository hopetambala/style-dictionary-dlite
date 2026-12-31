import fs from 'node:fs';
import path from 'node:path';
import { UsageError } from './commands.js';
import { registry, validateFields, type CommandName, type Fields } from './registry.js';

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function defaultsFor(command: CommandName, explicit?: string): Record<string, string> {
  const file = path.resolve(explicit ?? 'dlite.config.json');
  if (explicit === undefined && !fs.existsSync(file)) return {};
  try {
    const doc: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!isObject(doc)) throw new Error('Expected an object keyed by command name');
    const sections: Partial<Record<CommandName, Record<string, string>>> = {};
    for (const [key, section] of Object.entries(doc)) {
      if (!Object.hasOwn(registry, key)) throw new Error(`Unknown command "${key}"`);
      if (!isObject(section)) throw new Error(`Expected an object for "${key}"`);
      const name = key as CommandName;
      const fields: Fields = registry[name].fields;
      validateFields(fields, section, true);
      const values: Record<string, string> = {};
      for (const [option, value] of Object.entries(section)) {
        values[option] = fields[option] === 'path' ? path.resolve(path.dirname(file), value) : value;
      }
      sections[name] = values;
    }
    return { ...(command === 'check' ? sections.build : {}), ...sections[command] };
  } catch (error) {
    throw new UsageError(`${file}: ${(error as Error).message}`);
  }
}
