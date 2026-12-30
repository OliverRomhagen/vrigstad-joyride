// Climbing a ladder (#2603): getting on by pushing into it, climbing and coming down by the stick, stepping off at its
// landings, and letting go with Jump. A hand-built ladder facing east (+x): its foot at x 0 on a floor at 1 m, its top
// 2.6 m up and 0.6 m in, with a landing to its north side 0.8 m up.
import { describe, expect, it } from 'vitest';
import { STEP_S } from '#game/sim/fixed-step';
import { CLIMB_LADDER_MS, ClimbEnd, type ClimbState, climb, grab, LET_GO_M } from '#game/sim/ladder';
import type { Ladder } from '#world/diving-tower';

const EAST = Math.PI / 2,
  WEST = -Math.PI / 2,
  NORTH = 0,
  SOUTH = Math.PI;
const ladder: Ladder = {
  x: 0,
  y: 1,
  z: 0,
  rise: 2.6,
  run: 0.6,
  fx: 1,
  fz: 0,
  halfW: 0.3,
  landings: [
    { x: -0.45, z: 0, t: 0, wx: -1, wz: 0 },
    { x: 0.18, z: -0.7, t: 0.8, wx: 0, wz: -1 },
    { x: 1.05, z: 0, t: 2.6, wx: 1, wz: 0 },
  ],
};
// the same, its foot on a lake bed 1.6 m under its top's planks: a bathing ladder seen from the water
const bathing: Ladder = {
  x: 0,
  y: -1.2,
  z: 0,
  rise: 1.6,
  run: 0.6,
  fx: 1,
  fz: 0,
  halfW: 0.25,
  landings: [
    { x: -0.45, z: 0, t: 0, wx: -1, wz: 0 },
    { x: 1.05, z: 0, t: 1.6, wx: 1, wz: 0 },
  ],
};
const fresh = (): ClimbState => ({ ladder: -1, t: 0, phase: 0 });
const out = { x: 0, z: 0, feetY: 0, landing: -1 };

/** Steps the climb until it ends or `maxS` passes; returns how it ended and the time it took (s). */
function hold(s: ClimbState, l: Ladder, way: number | null, push: number, maxS = 10) {
  let t = 0;
  for (; t < maxS; t += STEP_S) {
    const end = climb(s, l, way, push, false, STEP_S, out);
    if (end !== ClimbEnd.NONE) return { end, t: t + STEP_S };
  }
  return { end: ClimbEnd.NONE, t };
}

describe('grab', () => {
  it('takes the ladder when you stand at its foot and push into it', () => {
    const s = fresh();
    expect(grab(s, [ladder], -0.5, 0.1, 1, EAST, 1)).toBe(true);
    expect(s).toMatchObject({ ladder: 0, t: 0 });
  });

  it('leaves it when you walk past its foot, away from it, too gently or from too far', () => {
    for (const [x, z, way, push] of [
      [-0.5, 0.1, NORTH, 1], // past it
      [-0.5, 0.1, WEST, 1], // away from it
      [-0.5, 0.1, EAST, 0.2], // barely pushing
      [-1.5, 0, EAST, 1], // too far off
    ] as const) {
      const s = fresh();
      expect(grab(s, [ladder], x, z, 1, way, push)).toBe(false);
      expect(s.ladder).toBe(-1);
    }
    expect(grab(fresh(), [ladder], -0.5, 0, 1, null, 0)).toBe(false);
  });

  it('takes it from its top and from a landing beside it, at their heights only', () => {
    const top = fresh();
    expect(grab(top, [ladder], 1, 0, 3.6, WEST, 1)).toBe(true);
    expect(top.t).toBe(2.6);
    const side = fresh();
    expect(grab(side, [ladder], 0.2, -0.6, 1.8, SOUTH, 1)).toBe(true);
    expect(side.t).toBe(0.8);
    expect(grab(fresh(), [ladder], 0.2, -0.6, 1, SOUTH, 1)).toBe(false); // the floor under that landing
  });

  it('takes a bathing ladder from the lake bed', () => {
    const s = fresh();
    expect(grab(s, [ladder, bathing], -0.4, 0, -1.2, EAST, 1)).toBe(true);
    expect(s.ladder).toBe(1);
  });
});

describe('climb', () => {
  it('climbs to the top in rise / CLIMB_LADDER_MS s, and steps you off onto its top landing', () => {
    const s = { ladder: 0, t: 0, phase: 0 };
    const { end, t } = hold(s, ladder, EAST, 1);
    expect(end).toBe(ClimbEnd.LANDING);
    expect(Math.abs(t - 2.6 / CLIMB_LADDER_MS)).toBeLessThanOrEqual(STEP_S + 1e-9);
    expect(out).toMatchObject({ x: 1.05, z: 0, landing: 2 });
    expect(out.feetY).toBeCloseTo(3.6, 9);
    expect(s.ladder).toBe(-1);
  });

  it('holds you where you stop, leaning in along its line, and climbs down again to its foot', () => {
    const s = { ladder: 0, t: 0, phase: 0 };
    for (let i = 0; i < 40; i++) climb(s, ladder, EAST, 1, false, STEP_S, out);
    const t = s.t;
    expect(climb(s, ladder, null, 0, false, STEP_S, out)).toBe(ClimbEnd.NONE);
    expect(s.t).toBe(t);
    expect(out.feetY).toBeCloseTo(1 + t, 9);
    const line = (0.6 * t) / 2.6;
    expect(out.x).toBeLessThan(line); // behind its rungs, your middle off its line
    expect(out.x).toBeGreaterThan(line - 0.5);
    const { end } = hold(s, ladder, WEST, 1);
    expect(end).toBe(ClimbEnd.LANDING);
    expect(out).toMatchObject({ x: -0.45, z: 0, feetY: 1, landing: 0 });
  });

  it('steps off at the side landing only when you push towards it at its height', () => {
    const s = { ladder: 0, t: 0.3, phase: 0 };
    expect(climb(s, ladder, NORTH, 1, false, STEP_S, out)).toBe(ClimbEnd.NONE); // too low yet
    s.t = 0.75;
    expect(climb(s, ladder, SOUTH, 1, false, STEP_S, out)).toBe(ClimbEnd.NONE); // away from it
    expect(climb(s, ladder, NORTH, 1, false, STEP_S, out)).toBe(ClimbEnd.LANDING);
    expect(out).toMatchObject({ x: 0.18, z: -0.7, landing: 1 });
    expect(out.feetY).toBeCloseTo(1.8, 9);
  });

  it('lets go with Jump, a little back off its face, where you are', () => {
    const s = { ladder: 0, t: 1.3, phase: 0 };
    climb(s, ladder, null, 0, false, STEP_S, out);
    const x = out.x;
    expect(climb(s, ladder, EAST, 1, true, STEP_S, out)).toBe(ClimbEnd.LET_GO);
    expect(out.x).toBeCloseTo(x - LET_GO_M, 9);
    expect(out.feetY).toBeCloseTo(2.3, 9);
    expect(s.ladder).toBe(-1);
  });

  it('climbs a bathing ladder out of the lake onto its planks', () => {
    const s = { ladder: 1, t: 0, phase: 0 };
    const { end } = hold(s, bathing, EAST, 1);
    expect(end).toBe(ClimbEnd.LANDING);
    expect(out.feetY).toBeCloseTo(0.4, 9);
    expect(out.landing).toBe(1);
  });

  it('moves the climbing pose with the climb, and not while you hang still', () => {
    const s = { ladder: 0, t: 0, phase: 0 };
    climb(s, ladder, EAST, 1, false, STEP_S, out);
    const p = s.phase;
    expect(p).toBeGreaterThan(0);
    climb(s, ladder, null, 0, false, STEP_S, out);
    expect(s.phase).toBe(p);
  });
});
