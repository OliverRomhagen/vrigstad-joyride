import { describe, expect, it } from 'vitest';
import {
  advanceOnRoute,
  offRouteDistM,
  routeLength,
  steerPoint,
} from '#game/sim/police-route';
import type { Point } from '#world/roads';

const STRAIGHT: Point[] = [
  [0, 0],
  [100, 0],
];
// an L: 100 m east along z = 0, then 100 m south along x = 100
const L: Point[] = [
  [0, 0],
  [100, 0],
  [100, 100],
];

describe('routeLength', () => {
  it('is the total metres along the polyline', () => {
    expect(routeLength(STRAIGHT)).toBe(100);
    expect(routeLength(L)).toBe(200);
    expect(routeLength([[0, 0]])).toBe(0);
  });
});

describe('advanceOnRoute', () => {
  it('stays on the first leg until the corner is reached', () => {
    expect(advanceOnRoute(L, 1, 50, 0)).toBe(1);
    expect(advanceOnRoute(L, 1, 100, 10)).toBe(2);
  });

  it('advances to the next leg once the corner is behind it', () => {
    expect(advanceOnRoute(L, 1, 100, 50)).toBe(2);
  });

  it('never moves backwards', () => {
    // even pointed back down the first leg, a car already on the second stays there
    expect(advanceOnRoute(L, 2, 10, 0)).toBe(2);
  });
});

describe('steerPoint', () => {
  it('is look-ahead metres ahead on the line, into the reused out object', () => {
    const out = { x: 0, z: 0 };
    const got = steerPoint(STRAIGHT, 1, 10, 0, 20, out);
    expect(got).toBe(out);
    expect(out.x).toBeCloseTo(30);
    expect(out.z).toBeCloseTo(0);
  });

  it('turns the corner: look-ahead counts the remaining first leg, then along the next', () => {
    const out = { x: 0, z: 0 };
    steerPoint(L, 1, 80, 0, 50, out);
    expect(out.x).toBeCloseTo(100);
    expect(out.z).toBeCloseTo(30);
  });

  it('clamps to the final vertex at the end of the line', () => {
    const out = { x: 0, z: 0 };
    steerPoint(L, 2, 100, 90, 50, out);
    expect(out.x).toBeCloseTo(100);
    expect(out.z).toBeCloseTo(100);
  });
});

describe('offRouteDistM', () => {
  it('is zero on the line and grows sideways', () => {
    expect(offRouteDistM(L, 50, 0)).toBeCloseTo(0);
    expect(offRouteDistM(L, 100, 50)).toBeCloseTo(0);
    expect(offRouteDistM(L, 50, 5)).toBeCloseTo(5);
    expect(offRouteDistM(L, 100, 100)).toBeCloseTo(0);
  });
});
