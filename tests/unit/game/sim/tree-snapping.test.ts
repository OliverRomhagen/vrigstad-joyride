import { describe, expect, it } from 'vitest';
import { STEP_S } from '#game/sim/fixed-step';
import { type SnappingCar, snapTreesAhead } from '#game/sim/tree-snapping';
import { TreeTrunks } from '#world/tree-trunks';

// a 4.8 × 1.8 m car heading north (-z) at `v` m/s, its middle at (0, 0): its nose is at z = -2.4
const car = (v: number, h = 0): SnappingCar => ({ x: 0, z: 0, h, vh: h, v, T: { lengthM: 4.8, widthM: 1.8 } });
const thin = (x: number, z: number) => ({ x, z, r: 0.15, canSnap: true });

describe('snapping trees', () => {
  it('snaps a thin trunk just ahead of a fast car, slows the car, and fells the tree its way', () => {
    const trunks = new TreeTrunks([thin(0, -2.9)]); // 0.35 m ahead of the nose: 15 m/s covers 0.5 m in two steps
    const c = car(15),
      fell: number[][] = [];
    expect(snapTreesAhead(c, trunks, STEP_S, (i, dx, dz) => fell.push([i, dx, dz]))).toBe(1);
    expect(trunks.isStanding(0)).toBe(false);
    expect(c.v).toBeCloseTo(12);
    expect(fell[0][0]).toBe(0);
    expect(fell[0][1]).toBeCloseTo(0);
    expect(fell[0][2]).toBeCloseTo(-1); // north, as the car goes
  });

  it('leaves it standing when the car is slow, the trunk thick, beside the car, or still far', () => {
    const slow = new TreeTrunks([thin(0, -2.6)]);
    expect(snapTreesAhead(car(4), slow, STEP_S, () => {})).toBe(0);
    const thick = new TreeTrunks([{ x: 0, z: -2.9, r: 0.4, canSnap: false }]);
    expect(snapTreesAhead(car(15), thick, STEP_S, () => {})).toBe(0);
    const beside = new TreeTrunks([thin(1.5, -1)]);
    expect(snapTreesAhead(car(15), beside, STEP_S, () => {})).toBe(0);
    // within reach of the body, but behind the car's middle: a slide into it is a crash, not a run-down
    const behind = new TreeTrunks([thin(1, 1.2)]);
    expect(snapTreesAhead(car(15), behind, STEP_S, () => {})).toBe(0);
    expect(behind.isStanding(0)).toBe(true);
    const far = new TreeTrunks([thin(0, -6)]);
    expect(snapTreesAhead(car(15), far, STEP_S, () => {})).toBe(0);
  });

  it('snaps behind a car going backwards, felling it that way', () => {
    const trunks = new TreeTrunks([thin(0, 2.9)]);
    const fell: number[] = [];
    expect(snapTreesAhead(car(-15), trunks, STEP_S, (_i, _dx, dz) => fell.push(dz))).toBe(1);
    expect(fell[0]).toBeCloseTo(1);
  });
});
