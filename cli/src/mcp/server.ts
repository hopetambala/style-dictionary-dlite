import { McpServer } from '@modelcontextprotocol/server';
import { registerCatalog } from './catalog.js';
import { projectRoot, registerProject } from './project.js';
import { version } from './tools.js';

export function createServer(root?: string, write = false) {
  const server = new McpServer({ name: 'dlite', version });
  registerCatalog(server);
  if (root) registerProject(server, root, write);
  return server;
}

export async function stdio(root?: string, write = false) {
  const { serveStdio } = await import('@modelcontextprotocol/server/stdio');
  const project = root === undefined ? undefined : projectRoot(root);
  const handle = serveStdio(() => createServer(project, write));
  process.stdin.once('end', () => void handle.close());
}
