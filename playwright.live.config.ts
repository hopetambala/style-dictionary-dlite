import preview from './playwright.config.ts';

export const liveURL = 'https://hopetambala.github.io/style-dictionary-dlite/';

export default {
  ...preview,
  testMatch: [...[preview.testMatch!].flat(), '**/*.live.ts'],
  webServer: undefined,
  timeout: 60_000,
  retries: 1,
  use: { ...preview.use, baseURL: liveURL },
};
