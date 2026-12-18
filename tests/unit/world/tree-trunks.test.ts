import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { TreeTrunks } from '#world/tree-trunks';
import { makeWorld } from './fixture';

describe('tree trunks', () => {
  it('push a circle out to touch the trunk, and say they did', () => {
    const trunks = new TreeTrunks([{ x: 10, z: 0, r: 0.3, canSnap: false }]);
    const o = { x: 9.5, z: 0 };
    expect(trunks.collide(o, 0.5)).toBe(true);
    expect(o.x).toBeCloseTo(9.2); // 0.5 + 0.3 west of the trunk
    expect(o.z).toBeCloseTo(0);
    expect(trunks.collide({ x: 8, z: 0 }, 0.5)).toBe(false);
  });

  it('find trunks across grid cells, and at negative coordinates', () => {
    const trunks = new TreeTrunks([{ x: -0.1, z: -16.05, r: 0.2, canSnap: true }]);
    const o = { x: 0.3, z: -16.05 };
    expect(trunks.collide(o, 0.3)).toBe(true);
    expect(o.x).toBeCloseTo(0.4);
  });

  it('collide no more once snapped', () => {
    const trunks = new TreeTrunks([
      { x: 0, z: 0, r: 0.2, canSnap: true },
      { x: 1, z: 0, r: 0.2, canSnap: true },
    ]);
    expect(trunks.standingNear(0.5, 0, 0.5, [])).toEqual([0, 1]);
    trunks.snap(0);
    expect(trunks.isStanding(0)).toBe(false);
    expect(trunks.standingNear(0.5, 0, 0.5, [])).toEqual([1]);
    expect(trunks.collide({ x: 0, z: 0.3 }, 0.3)).toBe(false);
  });

  it('stop whatever the buildings stop, as a barrier', () => {
    const buildings = new BuildingIndex(makeWorld({}));
    buildings.addBarrier(new TreeTrunks([{ x: 50, z: 50, r: 0.3, canSnap: false }]));
    const o = { x: 50.5, z: 50 };
    expect(buildings.collide(o, 0.5)).toBe(true);
    expect(o.x).toBeCloseTo(50.8);
  });
});
