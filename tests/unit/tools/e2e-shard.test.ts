import { describe, expect, it } from 'vitest';
import { dealTests, testListLines, timingsFromLog } from '../../../tools/e2e-shard';

describe('the smoke tests are dealt out to the CI runners by how long they take', () => {
  it('lists each test by its file, its describes and its title, in order', () => {
    const lines = testListLines([
      { title: 'fleet.spec.js', specs: [{ title: 'loads a model' }] },
      {
        title: 'smoke.spec.js',
        suites: [
          {
            title: 'game (index.html)',
            specs: [{ title: 'builds the streetscape' }, { title: 'starts you on a roof' }],
          },
          { title: 'map (play/map.html)', specs: [{ title: 'loads' }] },
        ],
      },
    ]);
    expect(lines).toEqual([
      'fleet.spec.js › loads a model',
      'smoke.spec.js › game (index.html) › builds the streetscape',
      'smoke.spec.js › game (index.html) › starts you on a roof',
      'smoke.spec.js › map (play/map.html) › loads',
    ]);
  });

  it('deals the longest first, each to the runner with the least time so far, and every test to exactly one', () => {
    const tests = ['a', 'b', 'c', 'd', 'e', 'f'];
    const seconds = { a: 100, b: 90, c: 80, d: 70, e: 20, f: 10 };
    const shards = [1, 2, 3].map(shard => dealTests(tests, shard, 3, seconds));
    // a, b and c open the three runners; d joins c (80, then 150), e joins b (90, then 110), f joins a (100, then 110).
    expect(shards).toEqual([
      ['a', 'f'],
      ['b', 'e'],
      ['c', 'd'],
    ]);
    expect(shards.flat().sort()).toEqual(tests);
  });

  it('puts the slow neighbours that round-robin would bunch on different runners', () => {
    const tests = ['slow1', 'quick1', 'quick2', 'slow2', 'quick3', 'quick4'];
    const seconds = { slow1: 180, slow2: 180, quick1: 30, quick2: 30, quick3: 30, quick4: 30 };
    const withSlow = [1, 2].map(shard => dealTests(tests, shard, 3, seconds).filter(test => test.startsWith('slow')));
    expect(withSlow).toEqual([['slow1'], ['slow2']]);
  });

  it('counts a test with no time as the median test', () => {
    const shards = [1, 2].map(shard =>
      dealTests(['known', 'other', 'new'], shard, 2, { known: 60, other: 10, spare: 30 }),
    );
    // new counts as 30: known (60) opens runner 1, new (30) runner 2, and other (10) joins runner 2.
    expect(shards).toEqual([['known'], ['other', 'new']]);
  });

  it('refuses a shard that is not one of the total', () => {
    expect(() => dealTests(['a'], 0, 3, {})).toThrow('2/3');
    expect(() => dealTests(['a'], 4, 3, {})).toThrow();
    expect(() => dealTests(['a'], Number.NaN, 3, {})).toThrow();
  });

  it("reads each passed test's median time from the list reporter in CI's logs", () => {
    const log = [
      'Smoke tests (Playwright) shard 1/3\tRun pnpm test:e2e\t2026-12-22T12:19:35Z   ✓   1 tests/e2e/fleet.spec.js:22:1 › loads a model (34.0s)',
      'Smoke tests (Playwright) shard 2/3\tRun pnpm test:e2e\t2026-12-22T12:19:35Z   ✓   3 tests/e2e/smoke.spec.js:84:3 › game (index.html) › drives (1.5m)',
      'Smoke tests (Playwright) shard 2/3\tRun pnpm test:e2e\t2026-12-22T12:20:35Z   ✘   4 tests/e2e/smoke.spec.js:99:3 › game (index.html) › fails (12.0s)',
      'Smoke tests (Playwright) shard 3/3\tRun pnpm test:e2e\t2026-12-22T12:21:35Z   \x1b[32m✓\x1b[39m   2 tests/e2e/fleet.spec.js:22:1 › loads a model (40.0s)',
      'Smoke tests (Playwright) shard 3/3\tRun pnpm test:e2e\t2026-12-22T12:21:36Z   ✓   5 tests/e2e/smoke.spec.js:84:3 › game (index.html) › drives (retry #1) (60.0s)',
      'Smoke tests (Playwright) shard 3/3\tRun pnpm test:e2e\t2026-12-22T12:21:37Z   ✓ 628 modules transformed.',
    ].join('\n');
    expect(timingsFromLog(log)).toEqual({
      'fleet.spec.js › loads a model': 37,
      'smoke.spec.js › game (index.html) › drives': 75,
    });
  });
});
