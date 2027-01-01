import { readFileSync } from 'node:fs';
import type { McpServer } from '@modelcontextprotocol/server';
import { version } from './tools.js';

const uri = 'ui://dlite/explorer-' + version + '.html';
const mimeType = 'text/html;profile=mcp-app';
// Publish both forms for clients predating the nested MCP Apps metadata.
export const explorer = { ui: { resourceUri: uri }, 'ui/resourceUri': uri };

export function registerExplorer(server: McpServer) {
  const _meta = { ui: { permissions: { clipboardWrite: {} }, csp: { connectDomains: [], resourceDomains: [] } } };
  server.registerResource('dLite token explorer', uri, { mimeType, _meta }, () => {
    // The same artifact ships on Pages. Bind the actual npm version at runtime,
    // since the release workflow bumps package.json after compiling the package.
    const text = readFileSync(new URL('./explorer.html', import.meta.url), 'utf8')
      .replace('data-version="preview"', 'data-version="' + version + '"');
    return { contents: [{ uri, mimeType, text, _meta }] };
  });
}
