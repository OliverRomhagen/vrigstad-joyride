import { describe, expect, it } from 'vitest';
import { crowdAt, crowdMultiplierAt, TORGET_CROWD, VILLAGE_CROWD, ZONE_FADE_M } from '#game/crowd-hours';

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

describe('the crowd at a place and an hour', () => {
  // a zone twice as busy as the village at every hour, so each value can be worked out
  const zone = { x: 100, z: -50, r: 80, hours: [[12, 2]] as const };
  const village = (h: number) => crowdAt(VILLAGE_CROWD, h);

  it("follows the village's hours away from any zone", () => {
    expect(crowdMultiplierAt([], 0, 0, 10)).toBeCloseTo(village(10));
    expect(crowdMultiplierAt([], 0, 0, 1)).toBeLessThan(crowdMultiplierAt([], 0, 0, 12) / 5);
  });

  it("gives a zone's hours in full within its radius, and fades them into the village's beyond it", () => {
    const at = (d: number) => crowdMultiplierAt([zone], zone.x + d, zone.z, 10);
    expect(at(0)).toBeCloseTo(2);
    expect(at(zone.r)).toBeCloseTo(2);
    expect(at(zone.r + ZONE_FADE_M / 2)).toBeCloseTo((2 + village(10)) / 2);
    expect(at(zone.r + ZONE_FADE_M)).toBeCloseTo(village(10));
    expect(at(zone.r + ZONE_FADE_M + 300)).toBeCloseTo(village(10));
  });
});
