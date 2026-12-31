import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';

type Attempts = { attempts?: number; sleep?: () => Promise<void> };

export async function retry<T>(operation: () => Promise<T>, options: Attempts = {}): Promise<T> {
  const { attempts = 17, sleep = () => wait(30_000) } = options;
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= attempts) throw error;
      if (!options.sleep) console.warn(`Attempt ${attempt}/${attempts}: ${String(error).slice(0, 500)}`);
      await sleep();
    }
  }
}

type Package = { version: string; integrity: string };

export function assertPackage(expected: Package, installed: Package) {
  assert.equal(installed.version, expected.version, `Installed ${installed.version}, expected ${expected.version}`);
  assert.equal(installed.integrity, expected.integrity, 'Registry integrity differs from the rebuilt package');
}

type Attestation = { bundle: { dsseEnvelope: { payload: string } } };

// Match npm's recorded build inputs. This is not a signature verifier.
export function verifyProvenance(attestations: Attestation[], integrity: string, source: string) {
  const statement = attestations
    .map(a => JSON.parse(Buffer.from(a.bundle.dsseEnvelope.payload, 'base64').toString()))
    .find(s => s.predicateType === 'https://slsa.dev/provenance/v1');
  assert(statement, 'No SLSA provenance on npm');
  const digest = Buffer.from(integrity.slice('sha512-'.length), 'base64').toString('hex');
  assert.equal(statement.subject[0].digest.sha512, digest, 'Wrong provenance digest');
  assert.equal(statement.predicate.buildDefinition.resolvedDependencies[0].digest.gitCommit, source, 'Wrong provenance commit');
}

type Run = { head_sha: string; status: string; conclusion: string | null };

export function deploymentReady(runs: Run[], source: string) {
  const run = runs.find(item => item.head_sha === source);
  if (run?.status !== 'completed') return false;
  assert.equal(run.conclusion, 'success', `Pages deployment for ${source}: ${run.conclusion}`);
  return true;
}

export type Hashes = Record<string, string>;
export const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

export function compare(before: Hashes, after: Hashes) {
  return {
    added: Object.keys(after).filter(p => !Object.hasOwn(before, p)),
    removed: Object.keys(before).filter(p => !Object.hasOwn(after, p)),
    changed: Object.keys(before).filter(p => Object.hasOwn(after, p) && before[p] !== after[p]),
  };
}

// Keep successful files out of subsequent requests while CDN caches expire.
export async function verifyFiles(files: Hashes, get: (file: string) => Promise<Response>, options?: Attempts) {
  const pending = new Set(Object.keys(files));
  assert(pending.size, 'Empty preview build');
  await retry(async () => {
    const errors: string[] = [];
    const queue = [...pending];
    async function worker() {
      for (let file; (file = queue.pop()); ) {
        try {
          const response = await get(file);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const actual = sha256(new Uint8Array(await response.arrayBuffer()));
          if (actual !== files[file]) throw new Error(`SHA-256 ${actual}, expected ${files[file]}`);
          pending.delete(file);
        } catch (error) {
          errors.push(`${file}: ${error}`);
        }
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker));
    if (errors.length) throw new Error(errors.sort().join('\n'));
  }, options);
}
