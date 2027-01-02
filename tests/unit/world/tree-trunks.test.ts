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

  describe('crowns, for Entrahaken’s hook', () => {
    // a crown from 2 to 10 m up, 2 m wide, round a trunk at (10, 0) on ground 1 m up
    const crown = () => new TreeTrunks([{ x: 10, z: 0, r: 0.3, canSnap: true, crown: { fromM: 2, toM: 10, r: 2 } }]),
      groundAt = () => 1,
      out = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };

    it('meet a line through the crown at its side, facing out', () => {
      expect(crown().crownOnSegment(0, 6, 0, 20, 6, 0, groundAt, out)).toBe(true);
      expect(out).toMatchObject({ y: 6, z: 0, nx: -1, ny: 0 });
      expect(out.x).toBeCloseTo(8);
    });

    it('meet a line from under the tree at the crown’s bottom, and one from above at its top', () => {
      expect(crown().crownOnSegment(10.5, 2, 0, 10.5, 20, 0, groundAt, out)).toBe(true);
      expect(out).toMatchObject({ x: 10.5, y: 3, ny: -1 }); // 2 m over the ground, 1 m up
      expect(crown().crownOnSegment(10, 20, 0, 10, 0, 0, groundAt, out)).toBe(true);
      expect(out).toMatchObject({ y: 11, ny: 1 });
    });

    it('miss a line that passes beside, under or over it, one from inside it, and a snapped tree', () => {
      expect(crown().crownOnSegment(0, 6, 3, 20, 6, 3, groundAt, out)).toBe(false);
      expect(crown().crownOnSegment(0, 2.5, 0, 20, 2.5, 0, groundAt, out)).toBe(false); // under its bottom
      expect(crown().crownOnSegment(0, 12, 0, 20, 12, 0, groundAt, out)).toBe(false);
      expect(crown().crownOnSegment(10, 6, 0, 20, 6, 0, groundAt, out)).toBe(false); // from inside it
      expect(crown().crownOnSegment(0, 6, 0, 7, 6, 0, groundAt, out)).toBe(false); // short of it
      const snapped = crown();
      snapped.snap(0);
      expect(snapped.crownOnSegment(0, 6, 0, 20, 6, 0, groundAt, out)).toBe(false);
    });

    it('meet the nearest of two crowns in a row, and none on a trunk without one', () => {
      const trunks = new TreeTrunks([
        { x: 30, z: 0, r: 0.3, canSnap: true, crown: { fromM: 2, toM: 10, r: 2 } },
        { x: 10, z: 0, r: 0.3, canSnap: true, crown: { fromM: 2, toM: 10, r: 2 } },
        { x: 5, z: 0, r: 0.3, canSnap: true },
      ]);
      expect(trunks.crownOnSegment(0, 6, 0, 40, 6, 0, groundAt, out)).toBe(true);
      expect(out.x).toBeCloseTo(8);
    });
  });
});
