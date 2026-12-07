import { describe, expect, it } from 'vitest';
import { minimapOffset, Waypoint } from '#game/waypoint';

describe('Waypoint', () => {
  it('starts with none, sets a spot, and clears it', () => {
    const w = new Waypoint();
    expect(w.current).toBeNull();
    w.set(120, -40);
    expect(w.current).toEqual({ x: 120, z: -40 });
    w.clear();
    expect(w.current).toBeNull();
  });

  it('keeps a spot inside the playable square, so it cannot point off the map', () => {
    const w = new Waypoint();
    w.set(5000, -5000);
    expect(w.current).toEqual({ x: 1100, z: -1100 });
  });
});

describe('minimapOffset', () => {
  it('leaves a point inside the edge where it is', () => {
    // range 210 m, edge 0.88 × 210 = 184.8 m; a point 100 m east stays put
    expect(minimapOffset(100, 0, 210)).toEqual({ dx: 100, dz: 0, onRim: false });
  });

  it('pins a point past the edge to the rim, in the same direction', () => {
    // 300 m east: pinned to 184.8 m east
    const o = minimapOffset(300, 0, 210);
    expect(o.onRim).toBe(true);
    expect(o.dx).toBeCloseTo(184.8);
    expect(o.dz).toBeCloseTo(0);
  });

  it('keeps the bearing when it pins a diagonal point', () => {
    const o = minimapOffset(300, 400, 210);
    expect(Math.hypot(o.dx, o.dz)).toBeCloseTo(184.8);
    expect(o.dx / o.dz).toBeCloseTo(300 / 400);
  });
});
