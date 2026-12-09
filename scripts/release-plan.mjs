// Decides whether a push to main should publish, and at what version.
//
// commit-and-tag-version bumps for any commit, so without this gate every docs or
// ci merge cut a new npm version. A release happens only when a commit since the
// last tag is releasable: feat, fix, perf, revert, or a breaking change (`!` or a
// BREAKING CHANGE footer). A `Release-As: x.y.z` footer pins the version, since
// while 0.x commit-and-tag-version turns feat into a patch and there's no other
// way to ask for a minor without running anything by hand.
//
// In CI: `node scripts/release-plan.mjs` writes `release` and `release_as` to
// $GITHUB_OUTPUT. Repo-only; not part of the npm package.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const RELEASABLE_SUBJECT = /^(feat|fix|perf|revert)(\([^)]*\))?!?: /;
const BREAKING_SUBJECT = /^[a-z]+(\([^)]*\))?!: /;
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE: /m;
const RELEASE_AS_FOOTER = /^Release-As: *(\S+) *$/im;
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

function compareSemver(a, b) {
  const pa = SEMVER.exec(a).slice(1).map(Number);
  const pb = SEMVER.exec(b).slice(1).map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/**
 * @param {{ subject: string, body: string }[]} commits newest first
 * @param {string} currentVersion package.json version
 * @returns {{ release: boolean, releaseAs: string, reason: string }}
 */
export function planRelease(commits, currentVersion) {
  const releasable = commits.filter(
    (c) => RELEASABLE_SUBJECT.test(c.subject) || BREAKING_SUBJECT.test(c.subject) || BREAKING_FOOTER.test(c.body),
  );
  if (releasable.length === 0) {
    return { release: false, releaseAs: '', reason: `none of ${commits.length} commit(s) since the last tag is feat, fix, perf, revert or breaking` };
  }

  // Newest Release-As wins; only a valid x.y.z above the current version counts.
  let releaseAs = '';
  for (const c of commits) {
    const m = RELEASE_AS_FOOTER.exec(c.body);
    if (!m) continue;
    const v = m[1].replace(/^v/, '');
    if (SEMVER.test(v) && compareSemver(v, currentVersion) > 0) {
      releaseAs = v;
      break;
    }
    console.warn(`Ignoring "Release-As: ${m[1]}" in "${c.subject}": not an x.y.z version above ${currentVersion}`);
  }

  return {
    release: true,
    releaseAs,
    reason: `${releasable.length} releasable commit(s), e.g. "${releasable[0].subject}"${releaseAs ? `; Release-As ${releaseAs}` : ''}`,
  };
}

function commitsSinceLastTag() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf-8' }).trim();
  let range = 'HEAD';
  try {
    range = `${git('describe', '--tags', '--abbrev=0', '--match', 'v*')}..HEAD`;
  } catch {
    // No tag yet: every commit counts.
  }
  const SEP = '\x1e';
  return git('log', range, `--format=%s%x1f%b${SEP}`)
    .split(SEP)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [subject, body = ''] = entry.split('\x1f');
      return { subject: subject.trim(), body };
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = JSON.parse(fs.readFileSync('package.json', 'utf-8')).version;
  const plan = planRelease(commitsSinceLastTag(), version);
  console.log(`${plan.release ? 'Releasing' : 'Not releasing'}: ${plan.reason}`);
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `release=${plan.release}\nrelease_as=${plan.releaseAs}\n`);
  }
}
