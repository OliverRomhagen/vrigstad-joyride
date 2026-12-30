import { describe, expect, it } from 'vitest';
import { STEP_S } from '#game/sim/fixed-step';
import {
  POLICE_SNAP_MAX_R_M,
  SNAP_MIN_MS,
  type SnappingCar,
  snapTreesAhead,
  speedAfterSnap,
  speedToSnap,
  TREE_PUSH_KG,
} from '#game/sim/tree-snapping';
import type { CarType } from '#game/sim/vehicle-spec';
import { TreeTrunks } from '#world/tree-trunks';

// a 4.8 × 1.8 m car heading north (-z) at `v` m/s, its middle at (0, 0): its nose is at z = -2.4
const car = (v: number, type: CarType = 'volvo'): SnappingCar => ({
  x: 0,
  z: 0,
  h: 0,
  vh: 0,
  v,
  type,
  T: { lengthM: 4.8, widthM: 1.8 },
});
const trunk = (x: number, z: number, r = 0.15, canSnap = true) => ({ x, z, r, canSnap });
const none = () => {};

describe('the speed to snap a trunk', () => {
  it('grows with the trunk and falls with the weight', () => {
    expect(speedToSnap(0.22, 1300)).toBeCloseTo(6.5); // a birch, at the Volvo's weight: about 23 km/h
    expect(speedToSnap(0.3, TREE_PUSH_KG.volvo) * 3.6).toBeCloseTo(43.5, 0); // a grown spruce
    expect(speedToSnap(0.45, TREE_PUSH_KG.volvo)).toBeGreaterThan(38 * 0.5); // the biggest: more than the Volvo makes off the road
    expect(speedToSnap(0.45, TREE_PUSH_KG.traktor)).toBeLessThan(11); // which the tractor pushes over within its top speed
    expect(speedToSnap(0.15, TREE_PUSH_KG.traktor)).toBe(SNAP_MIN_MS); // but not at a crawl
    expect(speedToSnap(0.15, TREE_PUSH_KG.volvo) * 3.6).toBeCloseTo(15, 0); // nor does a car parking against a street tree
    expect(speedToSnap(0.15, TREE_PUSH_KG.crosser)).toBeGreaterThan(speedToSnap(0.15, TREE_PUSH_KG.volvo) * 4);
  });
});

describe('snapping trees', () => {
  it('measures a boxed car to its corners, which reach past the capsule’s rounded nose', () => {
    // off the front-left corner (−0.9, −2.4): 0.11 m from the box, 0.48 m from the capsule, past its margin
    const at = trunk(-0.95, -2.5),
      capsule = new TreeTrunks([at]),
      boxed = new TreeTrunks([at]);
    expect(snapTreesAhead(car(5), capsule, STEP_S, none)).toBe(0);
    expect(snapTreesAhead(car(5), boxed, STEP_S, none, undefined, true)).toBe(1);
    expect(boxed.isStanding(0)).toBe(false);
  });

  it('snaps a trunk just ahead of a fast car, slows the car, and fells the tree its way', () => {
    const trunks = new TreeTrunks([trunk(0, -2.9)]); // 0.35 m ahead of the nose: 15 m/s covers 0.5 m in two steps
    const c = car(15),
      fell: number[][] = [];
    expect(snapTreesAhead(c, trunks, STEP_S, (_c, i, dx, dz, lost) => fell.push([i, dx, dz, lost]))).toBe(1);
    expect(trunks.isStanding(0)).toBe(false);
    const [i, dx, dz, lost] = fell[0];
    expect(i).toBe(0);
    expect(dx).toBeCloseTo(0);
    expect(dz).toBeCloseTo(-1); // north, as the car goes
    expect(c.v).toBeCloseTo(speedAfterSnap(15, speedToSnap(0.15, TREE_PUSH_KG.volvo)));
    expect(lost).toBeCloseTo(15 - c.v);
    expect(lost).toBeLessThan(1); // a birch costs a fast car little
  });

  it('leaves it standing when the car is too slow for it, it is a landmark, beside the car, or still far', () => {
    expect(snapTreesAhead(car(2), new TreeTrunks([trunk(0, -2.6)]), STEP_S, none)).toBe(0);
    const spruce = new TreeTrunks([trunk(0, -2.9, 0.4)]); // needs about 77 km/h of a Volvo
    expect(snapTreesAhead(car(15), spruce, STEP_S, none)).toBe(0);
    expect(snapTreesAhead(car(15, 'traktor'), spruce, STEP_S, none)).toBe(1); // a tractor's weight takes it at 54 km/h
    const landmark = new TreeTrunks([trunk(0, -2.9, 0.15, false)]);
    expect(snapTreesAhead(car(30), landmark, STEP_S, none)).toBe(0);
    expect(snapTreesAhead(car(15), new TreeTrunks([trunk(1.5, -1)]), STEP_S, none)).toBe(0);
    expect(snapTreesAhead(car(15), new TreeTrunks([trunk(0, -6)]), STEP_S, none)).toBe(0);
    // within reach of the body, but behind the car's middle: a slide into it is a crash, not a run-down
    const behind = new TreeTrunks([trunk(1, 1.2)]);
    expect(snapTreesAhead(car(15), behind, STEP_S, none)).toBe(0);
    expect(behind.isStanding(0)).toBe(true);
  });

  it('costs the speed of each trunk in turn, so a slowed car stops at the next', () => {
    // two spruces side by side across the nose: the first takes all but a little of the speed, the second is then a wall
    const needed = speedToSnap(0.3, TREE_PUSH_KG.volvo),
      trunks = new TreeTrunks([trunk(-0.3, -2.9, 0.3), trunk(0.3, -2.9, 0.3)]);
    const c = car(needed + 1);
    expect(snapTreesAhead(c, trunks, STEP_S, none)).toBe(1);
    expect(c.v).toBeCloseTo(Math.sqrt(2 * needed + 1));
  });

  it('stops at the first trunk in the way that it cannot snap, leaving the ones behind it standing', () => {
    // a police car flat out at a spruce it can't snap, and a birch just behind it, both within reach this step
    const birchOnly = new TreeTrunks([trunk(0, -3.4)]);
    expect(snapTreesAhead(car(30, 'polis'), birchOnly, STEP_S, none, POLICE_SNAP_MAX_R_M)).toBe(1);
    const trunks = new TreeTrunks([trunk(0, -2.8, 0.3), trunk(0, -3.4)]);
    expect(snapTreesAhead(car(30, 'polis'), trunks, STEP_S, none, POLICE_SNAP_MAX_R_M)).toBe(0);
    expect(trunks.isStanding(1)).toBe(true);
    const landmark = new TreeTrunks([trunk(0, -2.8, 0.15, false), trunk(0, -3.4)]);
    expect(snapTreesAhead(car(30), landmark, STEP_S, none)).toBe(0);
    // one beside the car, out of its way, doesn't stop it reaching one ahead
    const beside = new TreeTrunks([trunk(1.5, -2.8, 0.3), trunk(0, -3.4)]);
    expect(snapTreesAhead(car(30, 'polis'), beside, STEP_S, none, POLICE_SNAP_MAX_R_M)).toBe(1);
    // nor does one it passes within a few centimetres, inside the snapping margin but not touching
    const grazed = new TreeTrunks([trunk(1.25, -2.8, 0.3), trunk(0, -3.4)]);
    expect(snapTreesAhead(car(30, 'polis'), grazed, STEP_S, none, POLICE_SNAP_MAX_R_M)).toBe(1);
    expect(grazed.isStanding(0)).toBe(true);
  });

  it('never costs a faster car more than a slower one', () => {
    expect(speedAfterSnap(10, 10)).toBe(0); // only just fast enough: stopped dead, as by a wall
    expect(speedAfterSnap(20, 10) / 20).toBeCloseTo(0.866); // twice as fast: keeps most of it
    for (let v = 10; v < 30; v += 0.5)
      expect(v - speedAfterSnap(v, 10)).toBeGreaterThan(v + 0.5 - speedAfterSnap(v + 0.5, 10));
  });

  it('lets a police car snap a birch, but never a grown spruce, however fast', () => {
    const birch = new TreeTrunks([trunk(0, -2.9, 0.2)]);
    expect(snapTreesAhead(car(15, 'polis'), birch, STEP_S, none, POLICE_SNAP_MAX_R_M)).toBe(1);
    const spruce = new TreeTrunks([trunk(0, -2.9, 0.3)]);
    expect(snapTreesAhead(car(30, 'polis'), spruce, STEP_S, none, POLICE_SNAP_MAX_R_M)).toBe(0);
    expect(snapTreesAhead(car(30, 'polis'), spruce, STEP_S, none)).toBe(1); // the same car without the limit would
  });

  it('snaps behind a car going backwards, felling it that way', () => {
    const trunks = new TreeTrunks([trunk(0, 2.7)]); // 0.3 m behind the rear: full reverse covers 0.23 m in two steps
    const fell: number[] = [];
    expect(snapTreesAhead(car(-7), trunks, STEP_S, (_c, _i, _dx, dz) => fell.push(dz))).toBe(1);
    expect(fell[0]).toBeCloseTo(1);
  });
});
