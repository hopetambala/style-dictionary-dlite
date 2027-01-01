import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod/v4';
import { UsageError } from '../commands.js';
import { defaultsFor } from '../config.js';
import { registry, validateFields, type CommandName } from '../registry.js';
import { tool } from './tools.js';

const maxBytes = 2 * 1024 * 1024;
const inputs = {
  brand: 'Project-relative .tokens.json file',
  css: 'Project-relative variables stylesheet (.css)',
  out: 'Project-relative output directory',
  name: 'Lowercase kebab-case name',
};

function schema(command: CommandName) {
  const shape: Record<string, z.ZodType<string | undefined>> = {};
  for (const [key, field] of Object.entries(registry[command].fields)) {
    if (typeof field !== 'string') shape[key] = z.enum(field).optional();
    else {
      const value = z.string().trim().min(1).max(1024).describe(inputs[key as keyof typeof inputs]);
      // Project config can supply paths. Validate the complete input again after merging.
      shape[key] = field === 'path' ? value.optional() : value;
    }
  }
  return z.strictObject(shape);
}

export function projectRoot(root: string) {
  const resolved = fs.realpathSync(root);
  if (!fs.statSync(resolved).isDirectory()) throw new UsageError('--root must name an existing directory');
  return resolved;
}

export function registerProject(server: McpServer, root: string, write: boolean) {
  const selected = fs.statSync(root);
  const relative = (file: string) => path.relative(root, file).split(path.sep).join('/') || '.';

  // Check every existing component, including dangling symlinks and the final file.
  function resolve(value: string, kind: 'file' | 'directory') {
    const project = fs.lstatSync(root, { throwIfNoEntry: false });
    if (!project?.isDirectory() || project.dev !== selected.dev || project.ino !== selected.ino || fs.realpathSync(root) !== root) {
      throw new UsageError('Project root changed. Restart the server to select the project again.');
    }
    if (!value.trim() || value.includes('\0') || value.split(/[\\/]/).includes('..')) {
      throw new UsageError('Use a path under the project root without .. segments.');
    }
    const full = path.resolve(root, value);
    const rel = path.relative(root, full);
    if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) {
      throw new UsageError('Path is outside the project root.');
    }
    let current = root;
    for (const segment of rel.split(path.sep)) {
      current = path.join(current, segment);
      const stat = fs.lstatSync(current, { throwIfNoEntry: false });
      if (!stat) break;
      if (stat.isSymbolicLink()) throw new UsageError('Project paths cannot contain symbolic links.');
      if (current !== full || kind === 'directory') {
        if (!stat.isDirectory()) throw new UsageError('Expected a project directory.');
      } else if (!stat.isFile() || stat.size > maxBytes || stat.nlink > 1) {
        throw new UsageError('Expected a regular file with one link, no larger than 2 MiB.');
      }
    }
    return full;
  }

  function options(command: CommandName, args: Record<string, string | undefined>) {
    const config = resolve('dlite.config.json', 'file');
    let defaults: Record<string, string> = {};
    if (fs.existsSync(config)) {
      try { defaults = defaultsFor(command, config); }
      catch { throw new UsageError('Invalid dlite.config.json. Check the command names, fields and templates.'); }
    }
    const values = { ...defaults, ...args };
    validateFields(registry[command].fields, values);
    for (const key of ['brand', 'css'] as const) {
      if (!values[key]) continue;
      const suffix = key === 'brand' ? '.tokens.json' : '.css';
      if (!values[key].endsWith(suffix)) throw new UsageError('Expected a ' + suffix + ' file.');
      values[key] = resolve(values[key], 'file');
      if (!fs.existsSync(values[key])) throw new UsageError('Missing project file for ' + key + '.');
    }
    if (values.out) values.out = resolve(values.out, 'directory');
    return values;
  }

  // Serialize project operations so a check cannot observe a partially copied build.
  let pending = Promise.resolve();
  function enqueue<T>(operation: () => Promise<T>) {
    const result = pending.then(operation);
    pending = result.then(() => {}, () => {});
    return result.catch((error: NodeJS.ErrnoException) => {
      if (error instanceof UsageError) throw error;
      if (error.code === 'EEXIST') throw new UsageError('Destination already exists. Choose another name.');
      throw new UsageError('Project command failed. Check the token document, paths and permissions.');
    });
  }

  tool(server, 'dlite_lint', registry.lint.description + ' Uses the project lint config when css is omitted.',
    schema('lint'), { passed: z.boolean(), errors: z.array(z.string()) },
    args => enqueue(async () => {
      const { css } = options('lint', args);
      const { errors } = await registry.lint.run({ css });
      return { passed: errors.length === 0, errors };
    }));

  tool(server, 'dlite_check', registry.check.description + ' Omitted paths use project check or build config.',
    schema('check'), { passed: z.boolean(), differences: z.array(z.string()), total: z.number() },
    args => enqueue(async () => {
      const { brand, out } = options('check', args);
      const differences = await registry.check.run({ brand, out }, {
        quiet: true, validateOutput: file => resolve(file, 'file'),
      });
      return { passed: !differences.length, differences: differences.slice(0, 100), total: differences.length };
    }));

  if (!write) return;

  for (const command of ['scaffold brand', 'scaffold component'] as const) {
    tool(server, 'dlite_' + command.replace(' ', '_'), registry[command].description + ' Never overwrites an existing destination.',
      schema(command), { created: z.string() },
      args => enqueue(async () => {
        const values = options(command, args);
        const result = await registry[command].runFromFields(values);
        return { created: relative(result.created) };
      }), 'create');
  }

  tool(server, 'dlite_build', registry.build.description + ' Replaces generated files. Omitted paths use project build config.',
    schema('build'), { brands: z.array(z.string()), outDir: z.string(), files: z.number() },
    args => enqueue(async () => {
      const { brand, out } = options('build', args);
      const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'dlite-mcp-'));
      try {
        const { brands } = await registry.build.run({ brand, out: stage });
        const files = fs.readdirSync(stage, { recursive: true, withFileTypes: true })
          .filter(entry => entry.isFile())
          .map(entry => {
            const src = path.join(entry.parentPath, entry.name);
            const dest = resolve(path.join(out, path.relative(stage, src)), 'file');
            return { src, dest };
          });
        // Preflight the entire destination tree before modifying any project file.
        for (const { src, dest } of files) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(src, dest);
        }
        return { brands, outDir: relative(out), files: files.length };
      } finally {
        fs.rmSync(stage, { recursive: true, force: true });
      }
    }), 'overwrite');
}
