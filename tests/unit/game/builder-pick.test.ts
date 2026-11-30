import { describe, expect, it } from 'vitest';
import { buildingAt, buildingOnRay } from '../../../src/game/builder';
import type { Building } from '../../../src/world/data';
import { square } from '../world/fixture';

const houses: Building[] = [
  { p: square(0, 0, 10), h: 6, k: 0 },
  { p: square(100, 0, 10), h: 6, k: 0 },
];
const flat = () => 0;

describe('buildingAt', () => {
  it('returns the house whose footprint holds the point', () => {
    expect(buildingAt(houses, 104, 3)?.index).toBe(1);
    expect(buildingAt(houses, 4, 4)?.key).toBe('5,5');
  });

  it('returns null on open ground', () => {
    expect(buildingAt(houses, 50, 50)).toBeNull();
  });
});

describe('buildingOnRay', () => {
  it('hits a house from the wall side, at wall height', () => {
    // from in front of the house, level with the walls, looking along +z
    const hit = buildingOnRay(houses, { x: 5, y: 3, z: -20 }, { x: 0, y: 0, z: 1 }, flat);
    expect(hit?.index).toBe(0);
  });

  it('returns null when the ray reaches the open ground first', () => {
    expect(buildingOnRay(houses, { x: 50, y: 1, z: -20 }, { x: 0, y: -1, z: 0 }, flat)).toBeNull();
  });

  it('returns null for a ray that passes over every house', () => {
    expect(buildingOnRay(houses, { x: 50, y: 1.5, z: -20 }, { x: 0, y: 0, z: 1 }, flat, 100)).toBeNull();
  });
});
