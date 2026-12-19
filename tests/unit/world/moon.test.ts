import { describe, expect, it } from 'vitest';
import { moonAt, moonLit } from '#world/moon';

describe('moonAt', () => {
  it('puts a full moon high in the south at midnight, and a new moon below the horizon', () => {
    const full = moonAt(Date.UTC(2024, 0, 25, 23, 0)); // full moon 2024-01-25 17:54 UTC; 00:00 in Vrigstad
    expect(full.elevationDeg).toBeGreaterThan(40);
    expect(full.z).toBeGreaterThan(0.5);
    expect(Math.hypot(full.x, full.y, full.z)).toBeCloseTo(1, 9);
    expect(moonAt(Date.UTC(2024, 0, 11, 23, 0)).elevationDeg).toBeLessThan(0); // new moon: down with the sun
  });

  it('rises in the east and sets in the west', () => {
    // 2024-01-25: the full moon rises in the late afternoon and sets in the morning
    const rising = moonAt(Date.UTC(2024, 0, 25, 16, 0)),
      setting = moonAt(Date.UTC(2024, 0, 26, 7, 0));
    expect(rising.x).toBeGreaterThan(0);
    expect(setting.x).toBeLessThan(0);
  });
});

describe('moonLit', () => {
  it('is full opposite the sun and new beside it', () => {
    expect(moonLit({ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 })).toBe(1);
    expect(moonLit({ x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).toBe(0);
    expect(moonLit({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })).toBeCloseTo(0.5, 9);
  });
});
