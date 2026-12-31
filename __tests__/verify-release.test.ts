import { expect, test, vi } from 'vitest';
import { createHash } from 'node:crypto';
import {
  assertPackage, compare, deploymentReady, retry, verifyFiles, verifyProvenance,
} from '../scripts/verify/checks.ts';

const sha = (value: string) => createHash('sha256').update(value).digest('hex');
const expected = { version: '1.2.3', integrity: 'sha512-dGVzdA==' };

test('npm latest must install the release version with the rebuilt tarball integrity', () => {
  expect(() => assertPackage(expected, { ...expected })).not.toThrow();
  expect(() => assertPackage(expected, { ...expected, version: '1.2.2' })).toThrow(/1.2.2.*1.2.3/);
  expect(() => assertPackage(expected, { ...expected, integrity: 'wrong' })).toThrow(/integrity/i);
});

test('registry propagation can return a stale latest and then a cached 404', async () => {
  const install = vi.fn().mockRejectedValueOnce(Error('stale latest')).mockRejectedValueOnce(Error('404')).mockResolvedValue('ready');
  const sleep = vi.fn();
  await expect(retry(install, { attempts: 3, sleep })).resolves.toBe('ready');
  expect(sleep).toHaveBeenCalledTimes(2);
});

test('repeated failures stop with the final diagnostic', async () => {
  const fail = vi.fn().mockRejectedValue(Error('registry 404'));
  await expect(retry(fail, { attempts: 2, sleep: vi.fn() })).rejects.toThrow('registry 404');
  expect(fail).toHaveBeenCalledTimes(2);
});

test('the provenance must identify both the released bytes and the source push', () => {
  const bundle = (digest: string, gitCommit: string) => {
    const statement = {
      predicateType: 'https://slsa.dev/provenance/v1',
      subject: [{ digest: { sha512: digest } }],
      predicate: { buildDefinition: { resolvedDependencies: [{ digest: { gitCommit } }] } },
    };
    return { bundle: { dsseEnvelope: { payload: Buffer.from(JSON.stringify(statement)).toString('base64') } } };
  };
  const check = (digest: string, commit: string) => verifyProvenance([bundle(digest, commit)], expected.integrity, 'push');
  expect(() => check('74657374', 'push')).not.toThrow();
  expect(() => check('bad', 'push')).toThrow(/digest/i);
  expect(() => check('74657374', 'other')).toThrow(/commit/i);
  expect(() => verifyProvenance([], expected.integrity, 'push')).toThrow(/provenance/i);
});

test('only the Pages run for this push can satisfy deployment readiness', () => {
  const done = { head_sha: 'push', status: 'completed', conclusion: 'success' };
  expect(deploymentReady([], 'push')).toBe(false);
  expect(deploymentReady([done], 'other')).toBe(false);
  expect(deploymentReady([{ ...done, status: 'in_progress' }], 'push')).toBe(false);
  expect(deploymentReady([done], 'push')).toBe(true);
  for (const conclusion of ['failure', 'cancelled', 'skipped']) {
    expect(() => deploymentReady([{ ...done, conclusion }], 'push')).toThrow(conclusion);
  }
});

test('distinguish intentional release diffs from missing, extra or corrupted published files', () => {
  const before = { kept: 'a', removed: 'b', edited: 'c' };
  const after = { kept: 'a', added: 'b', edited: 'd' };
  expect(compare(before, after)).toEqual({ added: ['added'], removed: ['removed'], changed: ['edited'] });
});

test('Pages checks retry only missing or stale bytes, including binary assets', async () => {
  const fetchFile = vi.fn(async (file: string) => new Response(file));
  const initial = new Map([['index.html', new Response('stale')], ['font.woff2', new Response('font.woff2', { status: 404 })]]);
  const get = vi.fn(async (file: string) => {
    const first = initial.get(file);
    initial.delete(file);
    return first ?? fetchFile(file);
  });
  const files = { 'index.html': sha('index.html'), 'font.woff2': sha('font.woff2'), 'contrast.html': sha('contrast.html') };
  await verifyFiles(files, get, { attempts: 2, sleep: vi.fn() });
  expect(get).toHaveBeenCalledTimes(5);
  expect(fetchFile).toHaveBeenCalledWith('font.woff2');
});

test('a persistent mismatch identifies the live path and HTTP failure', async () => {
  const files = { 'index.html': sha('correct'), 'missing.css': sha('missing') };
  const get = async (name: string) => new Response('outdated', { status: name.endsWith('css') ? 404 : 200 });
  await expect(verifyFiles(files, get, { attempts: 1 })).rejects.toThrow(/index.html.*missing.css.*404/s);
  await expect(verifyFiles({}, get, { attempts: 1 })).rejects.toThrow(/empty/i);
});

test('local Playwright still starts Vite, live verification targets production only', async () => {
  const local = (await import('../playwright.config.ts')).default;
  expect(local.webServer).toBeTruthy();
  expect(local.use?.baseURL).toMatch(/^http:\/\/127\.0\.0\.1:/);
  const live = (await import('../playwright.live.config.ts')).default;
  expect(live.webServer).toBeUndefined();
  expect(live.use?.baseURL).toBe('https://hopetambala.github.io/style-dictionary-dlite/');
  expect(live.testMatch).toContain(local.testMatch);
  expect(live.testMatch).toContain('**/*.live.ts');
  expect(local.testMatch).not.toContain('*.live.ts');
});

test('release comparisons allow intentional changes only across versions and reject lost paths', async () => {
  const { checkFiles } = await import('../scripts/verify/report.ts');
  const original = { 'dist/main.css': 'a' };
  const changed = { 'dist/main.css': 'b', 'dist/new.css': 'x' };
  expect(() => checkFiles(original, original, 'exact')).not.toThrow();
  expect(() => checkFiles(original, changed, 'exact')).toThrow(/main.css/);
  expect(() => checkFiles(original, changed, 'upgrade')).not.toThrow();
  expect(() => checkFiles(changed, original, 'upgrade')).toThrow(/new.css/);
  // Content hashes in filenames change when a brand intentionally changes.
  expect(() => checkFiles({ 'index-old.js': 'a' }, { 'index-new.js': 'b' }, 'bundle')).not.toThrow();
  expect(() => checkFiles(original, {}, 'bundle')).toThrow(/empty/i);
  expect(() => checkFiles({}, {}, 'exact')).toThrow(/empty/i);
});

test('verification follows publishing in a separate read-only job and stays out of PR CI', async () => {
  const { readFileSync } = await import('node:fs');
  const workflow = (name: string) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');
  const [publish, verify] = workflow('publish').split('\n  verify:\n');
  expect(publish).toContain('git push origin main --follow-tags');
  expect(verify).toContain('needs: release');
  expect(verify).toContain('ref: ${{ needs.release.outputs.commit }}');
  expect(verify).toContain('contents: read');
  expect(verify).not.toMatch(/: write|npm publish|environment: release/);
  for (const command of ['scripts/verify/npm.ts', 'scripts/verify/pages.ts', 'playwright.live.config.ts']) {
    expect(verify).toContain(command);
    expect(workflow('ci')).not.toContain(command);
  }
});
