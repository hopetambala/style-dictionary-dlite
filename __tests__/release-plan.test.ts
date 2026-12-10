import { describe, test, expect, vi } from 'vitest';
// @ts-expect-error: plain .mjs script with JSDoc types, no declaration file
import { planRelease } from '../scripts/release-plan.mjs';

/** The gate publish.yml runs on every push to main. */

const c = (subject: string, body = '') => ({ subject, body });

describe('planRelease', () => {
  test.each([
    ['feat', 'feat: add a brand'],
    ['scoped fix', 'fix(web): dark mode values'],
    ['perf', 'perf: faster build'],
    ['revert', 'revert: undo the thing'],
    ['breaking bang on a non-releasable type', 'refactor!: rename tokens'],
    ['squash-merged PR title', 'feat!: accessible contrast tokens (#13)'],
  ])('releases for %s', (_label, subject) => {
    expect(planRelease([c(subject)], '0.4.0')).toMatchObject({ release: true, releaseAs: '' });
  });

  test('releases for a BREAKING CHANGE footer', () => {
    expect(planRelease([c('refactor: names', 'Body.\n\nBREAKING CHANGE: renamed')], '0.4.0').release).toBe(true);
  });

  test.each([
    [['docs: readme'], 'docs only'],
    [['ci: workflow', 'chore: deps', 'test: more', 'refactor: tidy', 'style: fmt', 'build: tsc'], 'non-release types'],
    [['Merge pull request #12 from hopetambala/sneaks'], 'a bare merge commit'],
    [['Update README.md'], 'a non-conventional subject'],
    [[], 'no commits'],
  ])('does not release for %s (%s)', (subjects) => {
    expect(planRelease((subjects as string[]).map((s) => c(s)), '0.4.0').release).toBe(false);
  });

  test('a merge commit still releases when the merged commits are releasable', () => {
    // git log since the last tag includes the branch's own commits
    expect(planRelease([c('Merge pull request #14 from x/y'), c('fix: a bug')], '0.4.0').release).toBe(true);
  });

  test('a "fix:" line inside a body is not a releasable subject', () => {
    expect(planRelease([c('docs: notes', 'fix: this is prose, not a commit')], '0.4.0').release).toBe(false);
  });

  test('Release-As pins the version', () => {
    const commits = [c('feat: thing', 'Body.\n\nRelease-As: 0.5.0\nCo-Authored-By: x')];
    expect(planRelease(commits, '0.4.0')).toMatchObject({ release: true, releaseAs: '0.5.0' });
  });

  test('Release-As survives a squash merge, where branch commits land in the body', () => {
    const body = '* feat: thing\n\n* ci: gate\n\nRelease-As: 0.5.0\n\n* fix: other';
    expect(planRelease([c('feat: thing (#14)', body)], '0.4.0').releaseAs).toBe('0.5.0');
  });

  test('Release-As alone does not trigger a release', () => {
    expect(planRelease([c('docs: readme', 'Release-As: 0.5.0')], '0.4.0').release).toBe(false);
  });

  test('the newest valid Release-As wins', () => {
    const commits = [c('feat: b', 'Release-As: 0.6.0'), c('feat: a', 'Release-As: 0.5.0')];
    expect(planRelease(commits, '0.4.0').releaseAs).toBe('0.6.0');
  });

  test.each([
    ['0.4.0', 'equal to current'],
    ['0.3.9', 'below current'],
    ['0.5', 'not x.y.z'],
    ['0.5.0-beta.1', 'a prerelease'],
  ])('ignores Release-As %s (%s) and falls back to the computed bump', (v) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(planRelease([c('feat: thing', `Release-As: ${v}`)], '0.4.0')).toMatchObject({ release: true, releaseAs: '' });
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  test('accepts a v prefix', () => {
    expect(planRelease([c('feat: thing', 'Release-As: v0.5.0')], '0.4.0').releaseAs).toBe('0.5.0');
  });
});
