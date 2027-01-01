import fs from 'node:fs';
import path from 'node:path';
import type { McpServer, CallToolResult } from '@modelcontextprotocol/server';
import { z } from 'zod/v4';
import { PACKAGE_ROOT } from '../paths.js';
import { UsageError } from '../commands.js';

export const { version }: { version: string } =
  JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'));

// Keep text-only clients and clients that validate structuredContent in sync.
export function tool<I extends z.ZodRawShape, O extends z.ZodRawShape>(
  server: McpServer, name: string, description: string, inputSchema: z.ZodObject<I>, fields: O,
  run: (input: z.output<z.ZodObject<I>>) => Promise<z.input<z.ZodObject<O>>> | z.input<z.ZodObject<O>>,
  access: 'read' | 'create' | 'overwrite' = 'read',
  _meta?: Record<string, unknown>,
) {
  const outputSchema = z.strictObject({ version: z.string(), ...fields });
  server.registerTool(name, {
    description, inputSchema, outputSchema, _meta,
    annotations: {
      readOnlyHint: access === 'read', destructiveHint: access === 'overwrite',
      idempotentHint: access === 'read', openWorldHint: false,
    },
  }, async (args: z.output<z.ZodObject<I>>): Promise<CallToolResult> => {
    try {
      const structuredContent = outputSchema.parse({ version, ...await run(args) });
      return { content: [{ type: 'text', text: JSON.stringify(structuredContent) }], structuredContent };
    } catch (error) {
      // Only forward messages prepared for the caller. Node errors can contain absolute paths.
      const message = error instanceof UsageError ? error.message : 'Unable to complete the request. Check the input and dLite installation.';
      return { isError: true, content: [{ type: 'text', text: message }] };
    }
  });
}
