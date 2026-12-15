import { describe, expect, it } from 'vitest';
import { loopShares, rpmOf, VOLVO240_LOOPS } from '#game/audio/recorded-engine';

const RPMS = [1000, 2000, 4000];

describe('loopShares', () => {
  it('plays the lowest loop alone at and below its rpm', () => {
    expect(loopShares(RPMS, 1000)).toEqual([1, 0, 0]);
    expect(loopShares(RPMS, 300)).toEqual([1, 0, 0]);
  });

  it('plays the highest loop alone above its rpm', () => {
    expect(loopShares(RPMS, 6000)).toEqual([0, 0, 1]);
  });

  it('crossfades the two loops either side with equal power, halfway on a log scale', () => {
    const [low, mid, high] = loopShares(RPMS, Math.sqrt(2000 * 4000));
    expect(low).toBe(0);
    expect(mid).toBeCloseTo(Math.SQRT1_2);
    expect(high).toBeCloseTo(Math.SQRT1_2);
    expect(mid ** 2 + high ** 2).toBeCloseTo(1);
  });

  it('reaches a loop exactly at its own rpm', () => {
    const shares = loopShares(RPMS, 2000);
    expect(shares[0]).toBeCloseTo(0);
    expect(shares[1]).toBeCloseTo(1);
  });
});

describe('rpmOf', () => {
  it('maps the revs share from idle to the top, and under idle as the starter turns it', () => {
    expect(rpmOf(0)).toBe(900);
    expect(rpmOf(1)).toBeCloseTo(5500);
    expect(rpmOf(-0.7)).toBeLessThan(400);
  });

  it('keeps the Volvo loops lowest first, inside the revs it plays', () => {
    const rpms = VOLVO240_LOOPS.map(l => l.rpm);
    expect([...rpms].sort((a, b) => a - b)).toEqual(rpms);
    expect(rpms[0]).toBeGreaterThanOrEqual(rpmOf(0));
    expect(rpms.at(-1)).toBeLessThanOrEqual(rpmOf(1));
  });
});
