import path from 'node:path';
import { parseArgs } from 'node:util';
import { UsageError } from '../commands.js';
import { PACKAGE_ROOT } from '../paths.js';

export const usage = `Usage: dlite-tokens mcp [--root <directory> [--allow-write]]
       dlite-tokens mcp --http [--host 127.0.0.1|0.0.0.0] [--port <port>] [--origin <origin>]
       dlite-tokens mcp config <codex|claude|cursor|vscode|generic> [--root <directory> [--allow-write] | --url <endpoint>]

Default stdio exposes bundled themes, tokens and contrast.
--root adds project checks. --allow-write adds builds and scaffolds.
Streamable HTTP serves only the public catalog at /mcp (default 127.0.0.1:8080).
Repeat --origin to allow specific browser origins. Config prints settings without editing files.`;

function configuration(client: string, root: string | undefined, write: boolean, url?: string) {
  const command = process.execPath;
  const args = [path.join(PACKAGE_ROOT, 'lib/cli.js'), 'mcp'];
  if (root) args.push('--root', path.resolve(root));
  if (write) args.push('--allow-write');
  if (client === 'codex') {
    const settings = url ? 'url = ' + JSON.stringify(url)
      : 'command = ' + JSON.stringify(command) + '\nargs = ' + JSON.stringify(args);
    return '[mcp_servers.dlite]\n' + settings;
  }
  const local = { command, args };
  const connection = url ? { type: 'http', url } : { type: 'stdio', ...local };
  switch (client) {
    case 'vscode': return JSON.stringify({ servers: { dlite: connection } }, null, 2);
    case 'cursor':
    case 'claude': return JSON.stringify({ mcpServers: { dlite: url ? connection : local } }, null, 2);
    case 'generic': return JSON.stringify(connection, null, 2);
    default: throw new UsageError(usage);
  }
}

function parse(argv: string[]) {
  try {
    return parseArgs({ args: argv, allowPositionals: true, options: {
      root: { type: 'string' }, 'allow-write': { type: 'boolean' }, http: { type: 'boolean' },
      port: { type: 'string' }, host: { type: 'string' }, origin: { type: 'string', multiple: true },
      url: { type: 'string' }, help: { type: 'boolean', short: 'h' },
    } });
  } catch (error) { throw new UsageError((error as Error).message); }
}

export async function start(argv: string[]) {
  const { values, positionals } = parse(argv);
  if (values.help) return console.log(usage);
  const { root, http, host, port, origin = [], url, 'allow-write': write = false } = values;
  if (root !== undefined && !root.trim()) throw new UsageError('Expected a directory for --root');
  if (write && !root) throw new UsageError('--allow-write requires --root');
  if ((http || url !== undefined) && root) throw new UsageError('HTTP only supports the bundled catalog. Remove --root and --allow-write.');
  if (!http && (host !== undefined || port !== undefined || origin.length)) throw new UsageError('Use --http with --host, --port or --origin.');
  if (!http && positionals.length === 2 && positionals[0] === 'config') {
    if (url !== undefined) {
      const endpoint = URL.canParse(url) && new URL(url);
      if (!endpoint || !['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.hash) {
        throw new UsageError('Expected an HTTP(S) endpoint without credentials or fragments.');
      }
    }
    return console.log(configuration(positionals[1], root, write, url));
  }
  if (positionals.length || url !== undefined) throw new UsageError(usage);
  try {
    if (http) {
      const bind = host ?? '127.0.0.1';
      const number = Number(port ?? process.env.PORT ?? '8080');
      if (!['127.0.0.1', '0.0.0.0'].includes(bind) || !Number.isInteger(number) || number < 0 || number > 65535 ||
        origin.some(o => !/^https?:\/\//.test(o) || !URL.canParse(o) || new URL(o).origin !== o)) throw new UsageError(usage);
      const { startHttp } = await import('./http.js');
      await startHttp(bind, number, origin);
    } else {
      const { stdio } = await import('./server.js');
      await stdio(root, write);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ERR_MODULE_NOT_FOUND' &&
        /'(@modelcontextprotocol\/[^']+|zod)'/.test((error as Error).message)) {
      throw new Error('Install MCP support in your project with npm install -D @modelcontextprotocol/server@^2.6.0 zod@^4.6.7' +
        (http ? ' @modelcontextprotocol/node@^2.1.3' : ''));
    }
    throw error;
  }
}
