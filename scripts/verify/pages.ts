import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { liveURL } from '../../playwright.live.config.ts';
import { deploymentReady, retry, verifyFiles } from './checks.ts';
import { hashes, save, summary } from './report.ts';

// The push that triggered publishing also triggered Pages. The release commit
// created by the bot does not trigger another deployment.
const source = execFileSync('git', ['rev-parse', 'HEAD^'], { encoding: 'utf8' }).trim();
const endpoint = `repos/{owner}/{repo}/actions/workflows/pages.yml/runs?event=push&head_sha=${source}`;
for (let attempt = 1; ; attempt++) {
  const runs = await retry(async () => JSON.parse(execFileSync('gh', ['api', endpoint], {
    encoding: 'utf8', timeout: 30_000,
  })).workflow_runs, { attempts: 3 });
  if (deploymentReady(runs, source)) break;
  if (attempt === 20) throw new Error(`Timed out waiting for Pages deployment of ${source}`);
  await wait(15_000);
}

const files = hashes('preview-dist');
await verifyFiles(files, file => fetch(new URL(file, liveURL), {
  cache: 'no-store', signal: AbortSignal.timeout(15_000),
}));
save('pages', { source, liveURL, files });
summary(`[GitHub Pages](${liveURL}) matched all ${Object.keys(files).length} files built from release source ${source}.`);
