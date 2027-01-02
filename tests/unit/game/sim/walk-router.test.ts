import { describe, expect, it } from 'vitest';
import { pointAlong, type RoadPiece, toVerge, WalkRouter, walkThrough } from '#game/sim/walk-router';
import { ROAD_WIDTH_M, RoadClass } from '#world/data';
import { segmentDistance } from '#world/polygon';

describe('the walk along a street', () => {
  // a street east, then a right turn south (x east, z south): the right of the way walked is south, then west
  const street = [
    [0, 0],
    [100, 0],
    [100, 100],
  ] as [number, number][];
  const edge = ROAD_WIDTH_M[RoadClass.STREET] / 2,
    onStreet: RoadPiece = { c: RoadClass.STREET, ri: 0, forward: true },
    pavement = () => edge + 1.2; // the crowd's walking line, the same on both sides here

  it('keeps off the carriageway round a corner, on the right of the way walked', () => {
    const kept = toVerge(street, [onStreet, onStreet], pavement);
    for (const [x, z] of kept) {
      const fromCentre = Math.min(segmentDistance(x, z, 0, 0, 100, 0), segmentDistance(x, z, 100, 0, 100, 100));
      expect(fromCentre).toBeGreaterThan(edge);
    }
    expect(kept[0][1]).toBeGreaterThan(0); // south of the first stretch, walking east
    expect(kept[1][0]).toBeLessThan(100); // the corner, inside the turn
  });

  it('keeps off the carriageway round a left turn too, on the outside of it', () => {
    const left = [
        [0, 0],
        [100, 0],
        [100, -100],
      ] as [number, number][],
      kept = toVerge(left, [onStreet, onStreet], pavement);
    for (const [x, z] of kept)
      expect(Math.min(segmentDistance(x, z, 0, 0, 100, 0), segmentDistance(x, z, 100, 0, 100, -100))).toBeGreaterThan(
        edge,
      );
    expect(kept[1][0]).toBeGreaterThan(100); // outside the turn
  });

  it('walks the middle of a path, which has no carriageway', () => {
    const path: RoadPiece = { c: RoadClass.PATH, ri: 0, forward: true };
    expect(toVerge(street, [path, path], pavement)).toEqual(street);
  });

  it('keeps to the pavement on the road’s own side it walks along: its right going the way it’s drawn, its left going back', () => {
    const east = [
        [0, 0],
        [100, 0],
      ] as [number, number][],
      // a pavement on the road's right (south, as it's drawn east), none on its left
      sides = (_ri: number, side: -1 | 1) => (side === 1 ? edge + 2 : edge + 0.8),
      along = toVerge(east, [onStreet], sides),
      back = toVerge([...east].reverse(), [{ ...onStreet, forward: false }], sides);
    expect(along[0][1]).toBeCloseTo(edge + 2, 9); // south of it, walking east
    expect(back[0][1]).toBeCloseTo(-(edge + 0.8), 9); // north of it, walking west
  });

  it('drops a corner that would double back on a tight bend', () => {
    // a street running east with a tight jog in it, walked east: the walking line out to its right never turns back west
    const jog = [
        [0, 0],
        [10, 0],
        [10.5, -1], // a tight jog north, on the far side from the walking line
        [11, 0],
        [20, 0],
      ] as [number, number][],
      kept = toVerge(jog, [onStreet, onStreet, onStreet, onStreet], pavement);
    expect(kept.length).toBeLessThan(jog.length);
    for (let i = 1; i < kept.length; i++) expect(kept[i][0] - kept[i - 1][0]).toBeGreaterThan(0);
  });
});

describe('a walk between two spots', () => {
  it('measures a walk along its points, and finds the point and heading at a distance along it', () => {
    const walk = walkThrough([
      [0, 0],
      [3, 4],
      [3, 10],
    ]);
    expect(walk.cum).toEqual([0, 5, 11]);
    expect(walk.len).toBe(11);
    const at = pointAlong(walk, 8, { x: 0, z: 0, h: 0 });
    expect([at.x, at.z]).toEqual([3, 7]);
    expect(at.h).toBeCloseTo(Math.PI, 9); // south, +z
  });

  it('goes straight where no path leads, and meets both spots exactly', () => {
    const router = new WalkRouter({ lines: [], walkOffset: () => 0, costOf: () => 1 });
    const walk = router.walkBetween({ x: 0, z: 0 }, { x: 30, z: 40 });
    expect(walk.pts).toEqual([
      [0, 0],
      [30, 40],
    ]);
    expect(walk.len).toBe(50);
    expect(router.walkBetween({ x: 0, z: 0 }, { x: 30, z: 40 })).toBe(walk); // routed once
  });

  it('keeps to the paths on a long detour to a spot no path reaches, not straight through', () => {
    // a path looping 2.65 km round to end 150 m beside the spot 200 m away, which has a stub of its own (#2739)
    const lines = [
        {
          p: [
            [0, 0],
            [1300, 0],
            [1300, -200],
            [150, -200],
          ] as [number, number][],
          c: RoadClass.PATH,
          n: '',
        },
        {
          p: [
            [0, -200],
            [0, -210],
          ] as [number, number][],
          c: RoadClass.PATH,
          n: '',
        },
      ],
      router = new WalkRouter({ lines, walkOffset: () => 0, costOf: () => 1 }),
      round = [
        [0, 0],
        [0, 0], // the spot, then its foot on the path
        [1300, 0],
        [1300, -200],
        [150, -200],
        [0, -200],
      ];
    expect(router.walkBetween({ x: 0, z: 0 }, { x: 0, z: -200 }).pts).toEqual(round);
    // back from the cut-off spot, whose own stub leads nowhere
    expect(router.walkBetween({ x: 0, z: -200 }, { x: 0, z: 0 }).pts).toEqual([...round].reverse());
  });

  it('walks back the way it came: a route between two spots is planned one way round only', () => {
    // a square of paths, with two ways of the same length between opposite corners
    const lines = [
        {
          p: [
            [0, 0],
            [50, 0],
            [50, 50],
            [0, 50],
            [0, 0],
          ] as [number, number][],
          c: RoadClass.PATH,
          n: '',
        },
      ],
      router = new WalkRouter({ lines, walkOffset: () => 0, costOf: () => 1 }),
      a = { x: -5, z: -5 },
      b = { x: 55, z: 55 },
      there = router.walkBetween(a, b).pts,
      back = router.walkBetween(b, a).pts;
    expect(back).toEqual([...there].reverse());
  });

  it('takes the way the walker finds cheaper, not the shorter', () => {
    // two ways from (0, 0) to (100, 0): straight along a street, or round by a path 40 m north
    const lines = [
        {
          p: [
            [0, 0],
            // corners near each end: the steps from a spot onto the paths are walked at their length, unweighed
            [10, 0],
            [90, 0],
            [100, 0],
          ] as [number, number][],
          c: RoadClass.STREET,
          n: '',
        },
        {
          p: [
            [0, 0],
            [0, -40],
            [100, -40],
            [100, 0],
          ] as [number, number][],
          c: RoadClass.PATH,
          n: '',
        },
      ],
      route = (streetCost: number) =>
        new WalkRouter({
          lines,
          walkOffset: () => 0,
          costOf: c => (c === RoadClass.STREET ? streetCost : 1),
        }).walkBetween({ x: 0, z: 0 }, { x: 100, z: 0 }).len;
    expect(route(1)).toBeCloseTo(100, 6);
    expect(route(5)).toBeCloseTo(180, 6); // 5 × 80 m of street costs more than 180 m of path
  });
});
