import { defineConfig } from 'vite';
import path from 'path';
import { renderCommands } from './commands.ts';
import { playgroundData } from './playground-data.ts';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [playgroundData(), {
    name: 'dlite-command-reference',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (ctx.path === '/cli.html') return renderCommands(html);
      },
    },
  }],
  base: '/style-dictionary-dlite/',
  publicDir: path.resolve(import.meta.dirname, '../dist'),
  server: {
    open: '/style-dictionary-dlite/',
  },
  preview: { open: false },
  build: {
    outDir: path.resolve(import.meta.dirname, '../preview-dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        system: path.resolve(import.meta.dirname, 'design-system.html'),
        cli: path.resolve(import.meta.dirname, 'cli.html'),
        mcp: path.resolve(import.meta.dirname, 'mcp.html'),
        catalog: path.resolve(import.meta.dirname, 'catalog.html'),
        contrast: path.resolve(import.meta.dirname, 'contrast.html'),
      },
    },
  },
});
