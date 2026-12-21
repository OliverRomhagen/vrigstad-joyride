import { describe, expect, it } from 'vitest';
import { crowdAt, TORGET_CROWD, VILLAGE_CROWD } from '#game/crowd-hours';

describe('crowd hours', () => {
  const hours = [
    [6, 0.2],
    [12, 1],
    [18, 0.6],
  ] as const;

  it('reads its points and the straight line between them', () => {
    const want = [0.2, 0.6, 1, 0.8, 0.6];
    [6, 9, 12, 15, 18].forEach((h, i) => {
      expect(crowdAt(hours, h)).toBeCloseTo(want[i]);
    });
  });

  it('runs round midnight from the last point back to the first', () => {
    // 18 to 6 is 12 hours, from 0.6 down to 0.2
    expect(crowdAt(hours, 0)).toBeCloseTo(0.4);
    expect(crowdAt(hours, 3)).toBeCloseTo(0.3);
    expect(crowdAt(hours, 21)).toBeCloseTo(0.5);
  });

  it('stays quiet through the night, not only right after the evening', () => {
    for (const hours of [VILLAGE_CROWD, TORGET_CROWD]) {
      expect(crowdAt(hours, 1)).toBeLessThan(crowdAt(hours, 23));
      expect(crowdAt(hours, 2)).toBeLessThan(crowdAt(hours, 1));
    }
  });

  it('fills Torget at lunch and empties it at dawn', () => {
    expect(crowdAt(TORGET_CROWD, 12)).toBeGreaterThan(crowdAt(TORGET_CROWD, 10));
    expect(crowdAt(TORGET_CROWD, 12)).toBeGreaterThan(crowdAt(TORGET_CROWD, 13.5));
    expect(crowdAt(TORGET_CROWD, 6)).toBeLessThan(crowdAt(TORGET_CROWD, 12) / 3);
    expect(crowdAt(VILLAGE_CROWD, 6)).toBeLessThan(crowdAt(VILLAGE_CROWD, 12) / 2);
  });
});
