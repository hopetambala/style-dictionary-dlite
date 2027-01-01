import http from 'node:http';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createServer } from './server.js';
import { version } from './tools.js';

export function catalogHttp(host: string, origins: string[]) {
  const maxRequestBodySize = 64 * 1024;
  const handler = createMcpHandler(() => createServer(), { maxRequestBodySize });
  const handle = toNodeHandler(handler, { maxRequestBodySize });
  let windowStart = Date.now();
  let requests = 0;
  const server = http.createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, (req, res) => {
    const { origin, host: authority } = req.headers;
    if (host === '127.0.0.1' && !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(authority ?? '')) {
      res.writeHead(403).end();
      return;
    }
    if (origin !== undefined) {
      if (!origins.includes(origin)) {
        res.writeHead(403).end();
        return;
      }
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, MCP-Protocol-Version, MCP-Session-Id, MCP-Method, MCP-Name');
    }
    if (req.url === '/healthz' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ version }));
      return;
    }
    if (req.url !== '/mcp') {
      res.writeHead(404).end();
      return;
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }
    // A bounded instance-wide budget works behind a proxy without trusting forwarded IPs.
    if (Date.now() - windowStart >= 60_000) {
      requests = 0;
      windowStart = Date.now();
    }
    if (++requests > 600) {
      res.writeHead(429, { 'Retry-After': '60' }).end();
      return;
    }
    res.setTimeout(30_000, () => res.destroy());
    void handle(req, res).catch(() => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });
  server.once('close', () => void handler.close());
  return server;
}

export async function startHttp(host: string, port: number, origins: string[]) {
  const server = catalogHttp(host, origins);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  if (address && typeof address === 'object') console.error(`dLite catalog listening at http://${host}:${address.port}/mcp`);
  process.once('SIGTERM', () => server.close());
  process.once('SIGINT', () => server.close());
}
