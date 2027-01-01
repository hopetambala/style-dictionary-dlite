import { explorer, registerExplorer } from './explorer.js';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod/v4';
import { registry } from '../registry.js';
import { tool } from './tools.js';

const tokenSchema = z.strictObject({
  cssName: z.string(), cssValue: z.string(), nativeKey: z.string(),
  nativeValue: z.union([z.string(), z.number(), z.array(z.number())]),
});
const word = z.string().trim().min(1).max(160);
const selection = {
  theme: word.describe('Exact brand/theme path from dlite_list_themes, e.g. survivor/jungle'),
  mode: word.describe('Exact mode, e.g. light or dark'),
};
const selected = { theme: z.string(), mode: z.string() };
const pairSchema = z.strictObject({
  fg: z.string(), bg: z.string(), fgHex: z.string(), bgHex: z.string(), role: z.string(),
  kind: z.enum(['text', 'non-text']), ratio: z.number(), minimum: z.number(), level: z.enum(['fail', 'AA', 'AAA']),
});

export function registerCatalog(server: McpServer) {
  tool(server, 'dlite_list_themes', registry['list themes'].description,
    z.strictObject({ brand: word.optional() }),
    { themes: z.array(z.strictObject({
      theme: z.string(), label: z.string(), nativeImport: z.string(),
      modes: z.array(z.strictObject({ mode: z.string(), cssImport: z.string() })),
    })) },
    input => registry['list themes'].run(input));

  tool(server, 'dlite_find_tokens', registry['find tokens'].description,
    z.strictObject({ ...selection, query: word, limit: z.int().min(1).max(50).optional(), offset: z.int().nonnegative().optional() }),
    { ...selected, cssImport: z.string(), nativeImport: z.string(), total: z.number(), tokens: z.array(tokenSchema) },
    ({ theme, mode, query, limit, offset }) => registry['find tokens'].run({
      theme, mode, query, ...(limit !== undefined && { limit: String(limit) }),
      ...(offset !== undefined && { offset: String(offset) }),
    }));

  registerExplorer(server);
  tool(server, 'dlite_contrast', registry.contrast.description +
    ' Opens the interactive dLite token explorer in MCP Apps clients. For a primary button preview use text-on-primary on action-primary.',
    z.strictObject({ ...selection, foreground: word.optional(), background: word.optional() }),
    { ...selected, passed: z.boolean(), failures: z.number(), pairs: z.array(pairSchema) },
    input => registry.contrast.run(input), 'read', explorer);
}
