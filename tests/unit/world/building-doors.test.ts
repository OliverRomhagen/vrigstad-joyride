import { describe, expect, it } from 'vitest';
import {
  CANOPY_BASE_M,
  doorAlong,
  doorCanopy,
  doorStreets,
  frontDoor,
  frontWall,
  nearestStreetPoint,
} from '#world/building-doors';
import { PLINTH_TOP_M } from '#world/buildings';
import { BuildingKind, type Road, RoadClass, RoadUse } from '#world/data';
import { applyBuildingEdits, type BuildingEdit, BuildingEditOp, buildingKey, parseEditKey } from '#world/edits';
import { houseFronts } from '#world/furniture/houses';
import { Heightfield } from '#world/heightfield';
import { HouseStyle } from '#world/house-styles';
import { pointInPolygon, vertexCentre } from '#world/polygon';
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
    const at = doorStreets(data, roads)(data.b[0].p, 0);
    expect(at!.z).toBeCloseTo(0, 6);
    expect(at!.x).toBeCloseTo(front.alongM - 200, 6);
  });

  it('follows a mapped driveway to where it meets the street, as the mailbox does', () => {
    const driveway: Road = { c: RoadClass.SERVICE, n: '', p: [16, 2.75, 16, 8], i: 3, s: RoadUse.DRIVEWAY };
    const { data, roads } = world([A, driveway]);
    expect(doorStreets(data, roads)(data.b[0].p, 0)!.x).toBeCloseTo(16, 6);
  });

  it('keeps a corner lot’s street for a copy of its outline, as the builder makes when it moves the house (#1343)', () => {
    const { data, roads } = world([A, B]);
    const same = doorStreets(data, roads)(data.b[0].p, 0),
      moved = doorStreets(data, roads)([...data.b[0].p], 0); // a new array: not the one houseFronts saw
    expect(moved!.z).toBeCloseTo(0, 6); // street A, not B round the side
    expect(moved!.x).toBeCloseTo(same!.x, 6);
  });

  it('keeps a house the builder moved or turned at its mailbox street and driveway (#1650)', () => {
    const driveway: Road = { c: RoadClass.SERVICE, n: '', p: [16, 2.75, 16, 8], i: 3, s: RoadUse.DRIVEWAY };
    const { data, roads } = world([A, B, driveway]);
    const at = parseEditKey(buildingKey(data.b[0].p));
    const streetAt = doorStreets(data, roads);
    const edited = (edit: Partial<BuildingEdit>) =>
      applyBuildingEdits(data.b, [{ at, ...edit } as BuildingEdit]).buildings[0].p;
    for (const p of [
      edited({ op: BuildingEditOp.TRANSLATE, dx: 5, dz: 4 }), // nearer street B
      edited({ op: BuildingEditOp.ROTATE, degrees: 90 }),
    ]) {
      expect(streetAt(p, 0)!.x).toBeCloseTo(16, 6); // the driveway's mouth
      expect(streetAt(p, 0)!.z).toBeCloseTo(0, 6);
    }
    // away from its driveway it faces its street, straight ahead, and out of reach of that the nearest one
    const along = edited({ op: BuildingEditOp.TRANSLATE, dx: -60, dz: 0 });
    expect(streetAt(along, 0)).toMatchObject({ z: 0 });
    expect(streetAt(along, 0)!.x).toBeCloseTo(vertexCentre(along).x, 6);
    const away = edited({ op: BuildingEditOp.TRANSLATE, dx: 0, dz: 60 });
    expect(streetAt(away, 0)!.x).toBeCloseTo(22, 6);
  });

  it('drops the driveway of a house moved out of reach of its end, though not of where the house stood (#2279)', () => {
    const at = (dx: number, reversed = false) => {
      const p = reversed ? [16, 8, 16, 2.75] : [16, 2.75, 16, 8]; // mapped from the street, or towards it
      const { data, roads } = world([A, { c: RoadClass.SERVICE, n: '', p, i: 3, s: RoadUse.DRIVEWAY }]);
      const moved = outline.map((v, i) => (i % 2 ? v : v + dx));
      return { middle: vertexCentre(moved).x, door: doorStreets(data, roads)(moved, 0)!.x };
    };
    for (const reversed of [false, true]) {
      const west = at(-15, reversed); // 26 m from the driveway's end at (16, 8)
      expect(west.door).toBeCloseTo(west.middle, 6); // its street straight ahead
      // the other way it passes the driveway's end and is still 15 m from it, though 25 m from where it stood
      expect(at(25, reversed).door).toBeCloseTo(16, 6);
    }
  });

  it('gives a building the houses leave out the nearest street, as before', () => {
    const { data, roads } = world([A]);
    const small = [0, 8, 1, 8, 1, 9];
    expect(doorStreets(data, roads)(small, 1)).toEqual(nearestStreetPoint(data, roads, 2 / 3, 25 / 3));
  });
});

describe('doorCanopy', () => {
  // the ring's house 200 m along for each x, its walls `wallTop` m up from a flat ground at 0; `drop` is how far the
  // roof's edge is under the wall's top where it runs on past the wall
  const shape = (x: number, wallTop: number, gabled: boolean, drop = 0) =>
    ({
      ring,
      yAt: () => wallTop,
      roofY: () => wallTop - drop,
      hi: 0,
      building: { p: [], h: 5, k: 0, ...(gabled ? { g: {} } : {}) },
      centre: { x, z: 0 },
    }) as unknown as Parameters<typeof doorCanopy>[0];
  const door = frontDoor(
    { ring, winding: -1, yAt: () => 6, hi: 0, area: 80 } as unknown as Parameters<typeof frontDoor>[0],
    { x: 5, z: 30 },
    0.5,
  )!;
  const canopy = (x: number, wallTop: number, style: HouseStyle, gabled = true, drop = 0) =>
    doorCanopy(shape(x, wallTop, gabled, drop), door, style);
  const xs = Array.from({ length: 400 }, (_, i) => i * 3.7);
  const with1 = xs.find(x => canopy(x, 6, HouseStyle.RURAL))!; // a house whose roll gives it a canopy
  const base = PLINTH_TOP_M + CANOPY_BASE_M;

  it("follows the house's style, and is a slab on any house without a ridge", () => {
    const kinds = (gabled: boolean) =>
      Object.values(HouseStyle).map(s => new Set(xs.flatMap(x => canopy(x, 6, s, gabled)?.kind ?? [])));
    expect(Object.values(HouseStyle)).toEqual(['traditional', 'suburban', 'rural', 'centre']);
    expect(kinds(true)).toEqual(['porch', 'slab', 'gable', 'slab'].map(k => new Set([k])));
    expect(kinds(false)).toEqual(new Array(4).fill(new Set(['slab'])));
  });

  it('leaves about a quarter of the houses with only the stoop, the same ones every time', () => {
    const none = xs.filter(x => !canopy(x, 6, HouseStyle.TRADITIONAL));
    expect(none.length / xs.length).toBeGreaterThan(0.18);
    expect(none.length / xs.length).toBeLessThan(0.32);
    expect(xs.filter(x => !canopy(x, 6, HouseStyle.TRADITIONAL))).toEqual(none);
  });

  it('gets its lower rise where the higher one does not fit under the eave, and is dropped where neither does', () => {
    const drop = 0.2; // so the board at the roof's edge ends 0.35 m under the wall's top, and the canopy 0.05 m under that
    const rise = (room: number) => canopy(with1, base + room + 0.4, HouseStyle.TRADITIONAL, true, drop)?.riseM;
    expect(rise(0.51)).toBe(0.5);
    expect(rise(0.49)).toBe(0.3);
    expect(rise(0.29)).toBeUndefined();
    // a slab is thinner, so it fits where a gabled one doesn't
    expect(canopy(with1, base + 0.13 + 0.4, HouseStyle.SUBURBAN, true, drop)).toMatchObject({ kind: 'slab' });
    // without a ridge there is no eave, only the wall's top
    expect(canopy(with1, base + 0.12 + 0.21, HouseStyle.SUBURBAN, false)).not.toBeNull();
    expect(canopy(with1, base + 0.12 + 0.19, HouseStyle.SUBURBAN, false)).toBeNull();
  });

  // an L: its door wall along z = 0, from x = 0 to 12, and a wing whose side leans out over that wall by `lean` m
  const wing = (lean: number) =>
    [
      [0, 0],
      [0, 8],
      [18, 8],
      [18, -6],
      [12 - lean, -3],
      [12, 0],
    ].map(([x, z]) => ({ x, z }));
  it("keeps the stoop, and so the door, off the house's other wing", () => {
    const doorOn = (lean: number, roll: number) =>
      frontDoor(
        { ring: wing(lean), winding: -1, yAt: () => 6, hi: 0, area: 180 } as unknown as Parameters<typeof frontDoor>[0],
        { x: 2, z: -10 },
        roll,
      )!;
    const spots = (lean: number) => new Set([0, 0.25, 0.5, 0.75, 0.99].map(roll => doorOn(lean, roll).x));
    expect(spots(20).size).toBeLessThan(spots(0).size); // the leaning wing takes a spot
    const p = wing(20).flatMap(v => [v.x, v.z]);
    for (const x of spots(20)) for (const s of [-0.8, 0.8]) expect(pointInPolygon(p, x + s, -0.5)).toBe(false);
  });
  it("is dropped where it would reach into the house's other wing", () => {
    const at = (x: number) =>
      doorCanopy(
        { ...shape(with1, 6, true), ring: wing(15) },
        { x, z: 0, nx: 0, nz: -1, wall: 5, along: 12 - x },
        HouseStyle.RURAL,
      );
    expect(at(4)).not.toBeNull();
    expect(at(8)).toBeNull(); // the wing's side is at x = 6.5 as far out as the canopy reaches
  });
});
