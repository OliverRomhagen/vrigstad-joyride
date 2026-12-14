import { describe, expect, it } from 'vitest';
import { doorAlong, frontWall } from '#world/building-doors';

// a 10 × 6 m house, counter-clockwise on the map (x east, z south): its signed area is negative, so BuildingShape gives it winding -1
const ring = [
  { x: 0, z: 0 },
  { x: 0, z: 6 },
  { x: 10, z: 6 },
  { x: 10, z: 0 },
];

describe('frontWall', () => {
  it('picks the wall that faces the street, whichever way the ring runs', () => {
    const south = frontWall(ring, -1, { x: 5, z: 30 });
    const north = frontWall(ring, -1, { x: 5, z: -30 });
    expect(south).not.toBe(north);
    const flipped = [...ring].reverse();
    // the same wall, as the segment between the same two points
    const wallOf = (r: typeof ring, i: number) => [r[i], r[(i + 1) % r.length]].map(p => `${p.x},${p.z}`).sort();
    expect(wallOf(flipped, frontWall(flipped, 1, { x: 5, z: 30 }))).toEqual(wallOf(ring, south));
  });
  it('is -1 without a street, or with a street behind no wall long enough', () => {
    expect(frontWall(ring, -1, null)).toBe(-1);
    const hut = [
      { x: 0, z: 0 },
      { x: 0, z: 1 },
      { x: 1, z: 1 },
      { x: 1, z: 0 },
    ];
    expect(frontWall(hut, -1, { x: 0.5, z: 30 })).toBe(-1);
  });
});

describe('frontWall with a fit check', () => {
  it('passes over a wall that cannot take a door for the next best one that faces the street', () => {
    const street = { x: 30, z: 30 }; // diagonal: two walls face it
    const first = frontWall(ring, -1, street);
    const next = frontWall(ring, -1, street, i => i !== first);
    expect(first).toBe(1); // the south wall, z = 6
    expect(next).toBe(2); // the east wall, x = 10
    expect(frontWall(ring, -1, street, () => false)).toBe(-1);
  });
});

describe('doorAlong', () => {
  it('goes between two windows, clear of the corners', () => {
    const run = { count: 3, start: 0.2, tile: 3.2 };
    const along = doorAlong(10, run, 0.5);
    expect(along).not.toBeNull();
    expect([3.4, 6.6].some(v => Math.abs(v - (along ?? 0)) < 1e-9)).toBe(true);
    expect(along).toBeGreaterThanOrEqual(0.8);
    expect(along).toBeLessThanOrEqual(9.2);
  });
  it('goes beside the one window of a mid-sized wall, clear of it and the corner', () => {
    const along = doorAlong(6, { count: 1, start: 1.28, tile: 3.44 }, 0.5);
    expect(along).not.toBeNull();
    expect(Math.abs((along ?? 0) - 3)).toBeGreaterThanOrEqual(1.3);
    expect(along).toBeGreaterThanOrEqual(0.8);
    expect(along).toBeLessThanOrEqual(5.2);
  });
  it('never goes at the wall ends', () => {
    expect(doorAlong(4, { count: 1, start: 0.56, tile: 2.88 }, 0.5)).toBeNull();
    for (const pick of [0, 0.5, 0.99])
      expect(doorAlong(10, { count: 3, start: 0.68, tile: 2.88 }, pick)).not.toBeCloseTo(0.68);
  });
  it('goes in the middle of a wall with no windows, and nowhere on a wall too short', () => {
    expect(doorAlong(4, null, 0.9)).toBe(2);
    expect(doorAlong(1.5, null, 0.9)).toBeNull();
  });
});
