import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { type RoofEdge, Roofs } from '#world/roofs';
import { makeWorld, square } from './fixture';

// on flat ground at 0 m: a flat-roofed house 5 m high over x and z 0..10, and a gabled one 5 m to the eaves over x 20..30,
// its ridge along x at z = 5 with a half width of 5 m, so it rises 3.5 m to 8.5 m
const WORLD = makeWorld({
  b: [
    { p: square(0, 0, 10), h: 5, k: BuildingKind.OTHER },
    { p: square(20, 0, 10), h: 5, k: BuildingKind.OTHER, g: [20, 5, 30, 5, 5] },
  ],
});
const build = () => {
  const index = new BuildingIndex(WORLD);
  return { index, roofs: new Roofs(WORLD, new Heightfield(WORLD), index) };
};
const edge = (): RoofEdge => ({ x: 0, z: 0, nx: 0, nz: 0, y: 0, d: 0 });

describe('Roofs', () => {
  it('gives the roof over a point, flat or pitched, and none beside a house', () => {
    const { roofs } = build();
    expect(roofs.topAt(5, 5)).toBe(5);
    expect(roofs.topAt(25, 5)).toBeCloseTo(8.5); // on the ridge
    expect(roofs.topAt(25, 0.5)).toBeCloseTo(5.35); // half a metre in from the eaves
    expect(roofs.topAt(15, 5)).toBe(-Infinity);
  });

  it("has no roof over a footprint that stopped colliding, such as Skroten's workshop", () => {
    const { index, roofs } = build();
    index.stopColliding(0);
    expect(roofs.topAt(5, 5)).toBe(-Infinity);
  });

  it("follows a house the builder moves, reshapes or adds, once it's given the new roof", () => {
    const { index, roofs } = build(),
      moved = { p: square(40, 0, 10), h: 7, k: BuildingKind.OTHER };
    index.replaceFootprint(0, moved.p);
    roofs.setRoof(0, moved);
    expect(roofs.topAt(5, 5)).toBe(-Infinity); // where it stood
    expect(roofs.topAt(45, 5)).toBe(7);
    expect(roofs.edgeNear(50.3, 5, 0.55, edge())?.y).toBe(7);
    const added = { p: square(60, 0, 10), h: 4, k: BuildingKind.OTHER },
      at = index.addFootprint(added.p);
    expect(roofs.topAt(65, 5)).toBe(-Infinity); // no roof until it's given one
    roofs.setRoof(at, added);
    expect(roofs.topAt(65, 5)).toBe(4);
  });

  it('finds the roof edge beside you, with the way into the house', () => {
    const { roofs } = build();
    const e = roofs.edgeNear(10.3, 5, 0.55, edge());
    expect(e).toMatchObject({ x: 10, z: 5, nx: -1, nz: 0, y: 5 });
    expect(e?.d).toBeCloseTo(0.3);
    expect(roofs.edgeNear(25, 10.2, 0.55, edge())?.y).toBeCloseTo(5); // under a gabled roof's eaves
    expect(roofs.edgeNear(11, 5, 0.55, edge())).toBeNull(); // out of reach
    expect(roofs.edgeNear(9.8, 5, 0.55, edge())).toBeNull(); // over the roof already
  });

  it('lets feet up at a roof pass over its walls, and stops feet below it', () => {
    const { index, roofs } = build(),
      beside = { x: 10.3, z: 5 },
      below = { x: 10.3, z: 5 },
      onTop = { x: 9.9, z: 5 };
    expect(index.collide(beside, 0.5, roofs.under(5))).toBe(false);
    expect(beside.x).toBe(10.3);
    expect(index.collide(below, 0.5, roofs.under(4))).toBe(true);
    expect(below.x).toBeCloseTo(10.5);
    expect(index.collide(onTop, 0.5, roofs.under(5))).toBe(false); // standing on it, by its edge
    expect(onTop.x).toBe(9.9);
  });

  it("lets you walk from a roof up onto a joined neighbour's a step higher, and not from the ground or the air", () => {
    // terraced houses sharing the wall at x = 10: 5 m high over x 0..10, 5.2 m over x 10..20, and 5.6 m over x 20..30
    const world = makeWorld({
        b: [
          { p: square(0, 0, 10), h: 5, k: BuildingKind.OTHER },
          { p: square(10, 0, 10), h: 5.2, k: BuildingKind.OTHER },
          { p: square(20, 0, 10), h: 5.6, k: BuildingKind.OTHER },
        ],
      }),
      index = new BuildingIndex(world),
      roofs = new Roofs(world, new Heightfield(world), index),
      up = { x: 9.8, z: 5 },
      tooHigh = { x: 19.8, z: 5 },
      inAir = { x: 30.3, z: 5 };
    expect(index.collide(up, 0.5, roofs.under(5))).toBe(false); // 0.2 m up: a step
    expect(up.x).toBe(9.8);
    expect(index.collide(tooHigh, 0.5, roofs.under(5.2))).toBe(true); // 0.4 m up: a wall
    expect(tooHigh.x).toBeCloseTo(19.5);
    expect(index.collide(inAir, 0.5, roofs.under(5.4))).toBe(true); // beside a house, 0.2 m below its edge
    expect(inAir.x).toBeCloseTo(30.5);
  });

  it("stops a jump from a roof at a taller neighbour's wall, in the air a step below its edge", () => {
    // a 5 m roof over x 0..10 beside a 6 m one over x 10..20
    const world = makeWorld({
        b: [
          { p: square(0, 0, 10), h: 5, k: BuildingKind.OTHER },
          { p: square(10, 0, 10), h: 6, k: BuildingKind.OTHER },
        ],
      }),
      index = new BuildingIndex(world),
      roofs = new Roofs(world, new Heightfield(world), index),
      jumped = { x: 9.8, z: 5 };
    expect(index.collide(jumped, 0.5, roofs.under(5.8))).toBe(true); // 0.8 m above the lower roof, 0.2 m below the edge
    expect(jumped.x).toBeCloseTo(9.5);
  });

  it("stops you at a gabled roof's slope that rises above your feet", () => {
    const { index, roofs } = build(),
      o = { x: 25, z: 2 }; // inside, where the roof is 6.4 m up
    expect(index.collide(o, 0.5, roofs.under(5))).toBe(true);
  });
});
