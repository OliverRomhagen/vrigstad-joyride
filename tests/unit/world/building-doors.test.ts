import { describe, expect, it } from 'vitest';
import { doorAlong, doorStreets, frontWall, nearestStreetPoint } from '#world/building-doors';
import { BuildingKind, type Road, RoadClass, RoadUse } from '#world/data';
import { houseFronts } from '#world/furniture/houses';
import { Heightfield } from '#world/heightfield';
import { RoadNetwork } from '#world/roads';
import { centred, makeWorld } from './fixture';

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

describe('doorStreets', () => {
  // an eastbound street along z = 0 and a northbound one along x = 22; the house stands between them, 14 m from the first
  const A: Road = { c: RoadClass.STREET, n: 'A', p: [-200, 0, 200, 0], i: 1 };
  const B: Road = { c: RoadClass.STREET, n: 'B', p: [22, -200, 22, 200], i: 2 };
  // a 20 × 12 m house at x 0..20, z 8..20 with extra corners down its west wall: the middle of its corners (5.7, 14) is
  // 16.3 m from B, but the middle of its bounding box (10, 14) is only 12 m from it
  const outline = [0, 8, 0, 11, 0, 14, 0, 17, 0, 20, 20, 20, 20, 8];
  const world = (r: Road[]) => {
    const data = makeWorld({ bounds: centred(1000), b: [{ p: outline, h: 5, k: BuildingKind.OTHER }], r });
    return { data, roads: new RoadNetwork(data, new Heightfield(data)) };
  };

  it('gives the door the street its mailbox and bins front, on a corner lot (#1343)', () => {
    const { data, roads } = world([A, B]);
    const [front] = houseFronts(data, roads, () => true);
    expect(front.ri).toBe(0); // A: the mailbox and the bins
    expect(nearestStreetPoint(data, roads, 10, 14)).toMatchObject({ x: 22 }); // the old door lookup: B, round the side
    const at = doorStreets(data, roads)(data.b[0].p, 10, 14);
    expect(at!.z).toBeCloseTo(0, 6);
    expect(at!.x).toBeCloseTo(front.alongM - 200, 6);
  });

  it('follows a mapped driveway to where it meets the street, as the mailbox does', () => {
    const driveway: Road = { c: RoadClass.SERVICE, n: '', p: [16, 2.75, 16, 8], i: 3, s: RoadUse.DRIVEWAY };
    const { data, roads } = world([A, driveway]);
    expect(doorStreets(data, roads)(data.b[0].p, 10, 14)!.x).toBeCloseTo(16, 6);
  });

  it('keeps a corner lot’s street for a copy of its outline, as the builder makes when it moves the house (#1343)', () => {
    const { data, roads } = world([A, B]);
    const same = doorStreets(data, roads)(data.b[0].p, 10, 14),
      moved = doorStreets(data, roads)([...data.b[0].p], 10, 14); // a new array: not the one houseFronts saw
    expect(moved!.z).toBeCloseTo(0, 6); // street A, not B round the side
    expect(moved!.x).toBeCloseTo(same!.x, 6);
  });

  it('gives a building the houses leave out the nearest street, as before', () => {
    const { data, roads } = world([A]);
    const small = [0, 8, 1, 8, 1, 9];
    expect(doorStreets(data, roads)(small, 10, 14)).toEqual(nearestStreetPoint(data, roads, 2 / 3, 25 / 3));
  });
});
