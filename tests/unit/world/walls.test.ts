import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { wallsBeside } from '#world/walls';
import { makeWorld, square } from './fixture';

// A street running north (towards −z) from the origin: a house 8 m to the west whose east wall is at x = −8, and one
// 20 m to the east whose west wall is at x = 20. Both 10 m square, level with the origin.
const street = () =>
  new BuildingIndex(makeWorld({ b: [{ p: square(-18, -5, 10) }, { p: square(20, -5, 10) }] as never }));
const NORTH = [0, -1] as const;
const walls = (index: BuildingIndex, x: number, z: number, [fx, fz]: readonly [number, number], rangeM = 60) =>
  wallsBeside(index, x, z, fx, fz, rangeM, { leftM: 0, rightM: 0 });

describe('wallsBeside', () => {
  it('gives the nearest wall on each side, as seen looking along forward', () => {
    // looking north, west is on the left
    expect(walls(street(), 0, 0, NORTH)).toEqual({ leftM: 8, rightM: 20 });
    // turned round, the same houses have changed sides
    expect(walls(street(), 0, 0, [0, 1])).toEqual({ leftM: 20, rightM: 8 });
  });

  it('measures to the nearest point of the outline, a corner when you are past the house', () => {
    const { leftM, rightM } = walls(street(), 0, 9, NORTH); // 4 m south of the houses' south walls
    expect(leftM).toBeCloseTo(Math.hypot(8, 4));
    expect(rightM).toBeCloseTo(Math.hypot(20, 4));
  });

  it('has no wall on a side with none in range, as in a field', () => {
    expect(walls(street(), 0, 0, NORTH, 15)).toEqual({ leftM: 8, rightM: Number.POSITIVE_INFINITY });
    expect(walls(new BuildingIndex(makeWorld()), 0, 0, NORTH)).toEqual({
      leftM: Number.POSITIVE_INFINITY,
      rightM: Number.POSITIVE_INFINITY,
    });
  });

  it('finds a house in another cell of the grid, and takes the nearer of two on one side', () => {
    // 40 m cells: this one is two cells east, 55 m away
    const far = new BuildingIndex(makeWorld({ b: [{ p: square(55, -5, 10) }, { p: square(30, -5, 10) }] as never }));
    expect(walls(far, 0, 0, NORTH)).toEqual({ leftM: Number.POSITIVE_INFINITY, rightM: 30 });
  });

  it('writes into the object it is given', () => {
    const out = { leftM: 0, rightM: 0 };
    expect(wallsBeside(street(), 0, 0, 0, -1, 60, out)).toBe(out);
  });
});
