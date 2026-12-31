import { describe, expect, it } from 'vitest';
import { SketchMarkKind, SketchRoute } from '#game/sim/mode-setup';
import { SKETCH_ASPECT, sketchCourse } from '#game/sim/setup-sketch';
import type { Building, Road } from '#world/data';

// two marks 100 m apart west to east; a street and a house by them, and one of each far off
const road = (p: number[]): Road => ({ c: 0, n: '', p });
const house = (p: number[]): Building => ({ p, h: 5, k: 0 }) as Building;
const world = {
  r: [road([-60, 0, 60, 0]), road([900, 900, 950, 900])],
  b: [house([10, 10, 20, 10, 20, 20, 10, 20]), house([800, 800, 810, 800, 810, 810])],
  w: [[[0, -30, 30, -30, 30, -10]], [[2000, 2000, 2010, 2000, 2010, 2010]]],
};
const marks = [
  { kind: SketchMarkKind.RING, x: -50.2, z: 0, h: 0, radius: 3 },
  { kind: SketchMarkKind.RING, x: 50, z: 0, h: Math.PI / 2, radius: 3 },
];

describe('a course sketch', () => {
  it('fits a box round the marks with a margin, widened to the cards shape', () => {
    const s = sketchCourse(world, 'two rings', marks, SketchRoute.OPEN),
      [x0, z0, x1, z1] = s.box;
    expect(x0).toBeLessThan(-53.2);
    expect(x1).toBeGreaterThan(53);
    expect((x1 - x0) / (z1 - z0)).toBeCloseTo(SKETCH_ASPECT, 1);
    expect((z0 + z1) / 2).toBeCloseTo(0, 0); // about the marks' middle
  });

  it('takes in a reach, and only what of the world is in the box', () => {
    const s = sketchCourse(world, 'reach', [{ kind: SketchMarkKind.START, x: 0, z: 0 }], SketchRoute.NONE, {
      x: 0,
      z: 0,
      r: 40,
    });
    expect(s.box[2] - s.box[0]).toBeGreaterThan(80);
    expect(s.streets).toEqual([[-60, 0, 60, 0]]);
    expect(s.blocks).toHaveLength(1);
    expect(s.water).toEqual([[0, -30, 30, -30, 30, -10]]); // a lake's outline, without its islands
    expect(s.reach).toEqual({ x: 0, z: 0, r: 40 });
  });

  it('rounds its marks to half a metre and keeps their headings and sizes', () => {
    const s = sketchCourse(world, 'two rings', marks, SketchRoute.LOOP);
    expect(s.marks[0]).toEqual({ kind: SketchMarkKind.RING, x: -50, z: 0, h: 0, radius: 3 });
    expect(s.route).toBe(SketchRoute.LOOP);
  });
});
