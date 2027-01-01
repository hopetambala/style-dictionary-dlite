import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

// Run the installed CLI from the consumer directory. Neither server can resolve
// dependencies from the checkout. Keep the SDK client in the verification job.
export async function verifyMcp(cwd: string, version: string) {
  const cli = path.join(cwd, 'node_modules/style-dictionary-dlite-tokens/lib/cli.js');
  const run = (...args: string[]) => JSON.parse(execFileSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' }));
  const registration = run('mcp', 'config', 'cursor').mcpServers.dlite;
  const http = spawn(process.execPath, [cli, 'mcp', '--http', '--port', '0'], { cwd, stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const url = await new Promise<URL>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('HTTP server startup timed out')), 10_000);
      http.once('error', reject);
      http.once('exit', code => {
        clearTimeout(timer);
        reject(new Error('MCP HTTP server exited with code ' + code));
      });
      createInterface({ input: http.stderr }).on('line', line => {
        const endpoint = line.match(/http:\/\/127\.0\.0\.1:\d+\/mcp$/);
        if (endpoint) {
          clearTimeout(timer);
          resolve(new URL(endpoint[0]));
        }
      });
    });
    for (const transport of [new StdioClientTransport({ ...registration, cwd }), new StreamableHTTPClientTransport(url)]) {
      await verifyCatalog(transport, cli, cwd, version);
    }
  } finally {
    http.kill();
  }
}

export async function verifyCatalog(
  transport: StdioClientTransport | StreamableHTTPClientTransport, cli: string, cwd: string, version: string,
) {
  const run = (...args: string[]) => JSON.parse(execFileSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' }));
  const expected = run('list', 'themes');
  assert.equal(expected.version, version);
  assert(expected.themes.length);
  const client = new Client({ name: 'dlite-release', version });
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(t => t.name).sort(),
      ['dlite_contrast', 'dlite_find_tokens', 'dlite_list_themes']);
    const uri = 'ui://dlite/explorer-' + version + '.html';
    assert.deepEqual(tools.find(t => t.name === 'dlite_contrast')?._meta?.ui, { resourceUri: uri });
    const { contents: [view] } = await client.readResource({ uri });
    assert.equal(view.mimeType, 'text/html;profile=mcp-app');
    const html = readFileSync(path.join(path.dirname(cli), 'mcp/explorer.html'), 'utf8');
    assert('text' in view && view.text === html.replace('data-version="preview"', 'data-version="' + version + '"'),
      'The served explorer does not match the release');
    const formats = html.match(/id="formats"[^>]*>([\s\S]+?)<\/div>/)?.[1] ?? '';
    assert.deepEqual([...formats.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map(match => match[1]),
      ['CSS', 'React Native'], 'Unexpected explorer code formats');
    const result = await client.callTool({ name: 'dlite_list_themes', arguments: {} });
    assert.deepEqual(result.structuredContent, expected);
    const { theme, modes } = expected.themes[0];
    const mode = modes[0].mode;
    const tokens = await client.callTool({ name: 'dlite_find_tokens', arguments: { theme, mode, query: 'action-primary' } });
    assert.deepEqual(tokens.structuredContent, run('find', 'tokens', '--theme', theme, '--mode', mode, '--query', 'action-primary'));
    const contrast = await client.callTool({ name: 'dlite_contrast', arguments: { theme, mode } });
    assert.deepEqual(contrast.structuredContent, run('contrast', '--theme', theme, '--mode', mode));
  } finally {
    await client.close();
  }
}
