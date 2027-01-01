import path from 'node:path';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { verifyCatalog } from './mcp.ts';
import pkg from '../../package.json' with { type: 'json' };

const { version } = pkg;

const url = new URL(process.argv[2]);
await verifyCatalog(new StreamableHTTPClientTransport(url), path.resolve('lib/cli.js'), process.cwd(), version);
console.log('Hosted MCP catalog matches the local CLI for dLite ' + version);
