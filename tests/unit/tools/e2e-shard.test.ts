import { describe, expect, it } from 'vitest';
import { dealTests, testListLines } from '../../../tools/e2e-shard';

describe('the smoke tests are dealt out to the CI runners round-robin', () => {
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

  it('gives neighbouring tests to different runners, and every test to exactly one', () => {
    const tests = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const shards = [1, 2, 3].map(shard => dealTests(tests, shard, 3));
    expect(shards).toEqual([
      ['a', 'd', 'g'],
      ['b', 'e'],
      ['c', 'f'],
    ]);
    expect(shards.flat().sort()).toEqual(tests);
  });

  it('refuses a shard that is not one of the total', () => {
    expect(() => dealTests(['a'], 0, 3)).toThrow('2/3');
    expect(() => dealTests(['a'], 4, 3)).toThrow();
    expect(() => dealTests(['a'], Number.NaN, 3)).toThrow();
  });
});
