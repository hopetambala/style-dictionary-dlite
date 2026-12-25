import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173/style-dictionary-dlite/';

export default defineConfig({
  testDir: './__tests__',
  testMatch: '**/*.browser.ts',
  use: { baseURL },
  webServer: {
    command: 'vite preview --config preview/vite.config.ts --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
});
