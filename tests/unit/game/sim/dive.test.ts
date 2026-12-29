// Diving off Slättsjön's tower (#2603): a take-off, the spins in the air, and the score at the water. Each case flies a
// whole dive with the game's own hop, step by step, as the loop does, so the times in the air are the real ones.
import { describe, expect, it } from 'vitest';
import { HOP } from '#game/player';
import { DIVE, DiveKind, DiveLevel, type DiveResult, levelOf, newDive, score, spin, takeOff } from '#game/sim/dive';
import { STEP_S } from '#game/sim/fixed-step';

const TOP_M = 3,
  LOW_M = 1.2;
// the time from a jump until the body's middle, 0.9 m over the feet, meets the water, with the hop's numbers (s)
const airS = (fromM: number) => {
  const v = HOP.jumpMs,
    g = HOP.gravityMs2;
  return (v + Math.sqrt(v * v + 2 * g * (fromM + 0.9))) / g;
};
/** The stick, as forward (+1 W) and right (+1 D), and whether you tuck, until a share of the time in the air or a time (s). */
interface Hold {
  until?: number;
  untilS?: number;
  forward?: number;
  right?: number;
  tuck?: boolean;
}
const roll = () => 0.5;
// one dive from `fromM`, steering by `holds` (each until its share of the air time), in steps of `dt`
function fly(fromM: number, holds: Hold[], dt = STEP_S): DiveResult {
  const s = newDive(),
    total = airS(fromM);
  takeOff(s, fromM, 0, 0);
  for (let i = 0; i * dt < total - 1e-9; i++) {
    const t = i * dt,
      h = holds.find(k => t + 1e-9 < (k.untilS ?? (k.until ?? 0) * total)) ?? {};
    spin(s, h.forward ?? 0, h.right ?? 0, !!h.tuck, Math.min(dt, total - t));
  }
  return score(s, roll);
}

describe('dive', () => {
  it('scores a plain feet-first drop off the top at 2, clean', () => {
    const r = fly(TOP_M, []);
    expect(r.kind).toBe(DiveKind.CLEAN);
    expect(r.score).toBe(2);
    expect(r.halfSomersaults).toBe(0);
    expect(r.offDeg).toBe(0);
  });

  it('scores W held from the top into the water as one clean somersault, feet first (the issue: one fits from the top)', () => {
    // held from the take-off, or pressed as late as 0.15 s after it: a person's reaction to the jump
    for (const lateS of [0, 0.15]) {
      const r = fly(TOP_M, [{ untilS: lateS }, { until: 1, forward: 1 }]);
      expect(r.kind).toBe(DiveKind.CLEAN);
      expect(r.halfSomersaults).toBe(2);
      expect(r.offDeg).toBeLessThan(40);
      expect(r.score).toBeGreaterThanOrEqual(3);
      expect(r.score).toBeLessThanOrEqual(5);
    }
  });

  it('scores a header (half a somersault) off the top higher than a plain drop', () => {
    const r = fly(TOP_M, [{ until: 0.4, forward: 1 }]);
    expect(r.kind).toBe(DiveKind.CLEAN);
    expect(r.halfSomersaults).toBe(1);
    expect(r.score).toBeGreaterThan(2);
  });

  it('makes a magplask of a landing more than 45° off, scoring at most 2', () => {
    // a quarter turn: flat on the water
    const r = fly(TOP_M, [{ until: 0.2, forward: 1 }]);
    expect(r.offDeg).toBeGreaterThan(45);
    expect(r.kind).toBe(DiveKind.MAGPLASK);
    expect(r.score).toBeLessThanOrEqual(DIVE.MAGPLASK_MAX);
    // and a spinning one, however much it turned
    const spun = fly(TOP_M, [
      { until: 0.5, forward: 1, tuck: true },
      { until: 0.62, forward: 1 },
    ]);
    if (spun.offDeg > 45) expect(spun.score).toBeLessThanOrEqual(2);
  });

  it('makes a bomben of a tucked landing, whatever the angle, with no dive score', () => {
    for (const holds of [[{ until: 1, tuck: true }], [{ until: 1, tuck: true, forward: 1 }]]) {
      const r = fly(TOP_M, holds);
      expect(r.kind).toBe(DiveKind.BOMB);
      expect(r.score).toBe(0);
    }
  });

  it('spins faster tucked, so opening out in time lands a tucked somersault off the low platform clean', () => {
    const r = fly(LOW_M, [{ until: 0.5, forward: 1, tuck: true }]);
    expect(r.kind).toBe(DiveKind.CLEAN);
    expect(r.halfSomersaults).toBe(2);
    // straight, the same time gets only about half as far
    const straight = fly(LOW_M, [{ until: 0.5, forward: 1 }]);
    expect(straight.halfSomersaults).toBeLessThan(2);
  });

  it('counts half twists from A and D, which turn the body about its length and leave it upright', () => {
    const r = fly(TOP_M, [{ until: 0.6, right: 1 }]);
    expect(r.halfTwists).toBe(2);
    expect(r.offDeg).toBe(0);
    expect(r.kind).toBe(DiveKind.CLEAN);
    expect(r.score).toBeGreaterThan(fly(TOP_M, []).score);
  });

  it('scores the same platform the same, and the top more than the low platform for the same dive', () => {
    const top = fly(TOP_M, [{ until: 0.4, forward: 1 }]),
      low = fly(LOW_M, [{ until: 0.5, forward: 1 }]);
    expect(top.halfSomersaults).toBe(low.halfSomersaults);
    expect(top.score).toBeGreaterThan(low.score);
    expect(levelOf(TOP_M)).toBe(DiveLevel.TOP);
    expect(levelOf(LOW_M)).toBe(DiveLevel.LOW);
  });

  it('gives the same score at 30 and 60 frames a second', () => {
    // the stick changes on a frame, as input does: every 1/30 s is a frame at both rates
    const holds = [
      { untilS: 0.3, forward: 1, tuck: true },
      { untilS: 0.5, right: -1 },
      { untilS: 0.7, forward: 1 },
    ];
    for (const fromM of [TOP_M, LOW_M]) {
      const at60 = fly(fromM, holds, 1 / 60),
        at30 = fly(fromM, holds, 1 / 30),
        s60 = newDive(),
        s30 = newDive();
      expect({ ...at30, offDeg: 0 }).toEqual({ ...at60, offDeg: 0 });
      expect(at30.offDeg).toBeCloseTo(at60.offDeg, 9);
      // and the spin itself, step for step: one step of 1/30 s is two of 1/60
      takeOff(s60, fromM, 0, 0);
      takeOff(s30, fromM, 0, 0);
      spin(s60, 1, 0.5, true, 1 / 60);
      spin(s60, 1, 0.5, true, 1 / 60);
      spin(s30, 1, 0.5, true, 1 / 30);
      expect(s30.pitch).toBeCloseTo(s60.pitch, 12);
      expect(s30.twist).toBeCloseTo(s60.twist, 12);
    }
  });

  it('keeps every score in 0 to 10, in halves, with three judges around it that average to it', () => {
    let seed = 1;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 300; i++) {
      const s = newDive();
      takeOff(s, rnd() < 0.5 ? TOP_M : LOW_M, 0, 0);
      for (let t = 0; t < 1; t += STEP_S) spin(s, rnd() * 2 - 1, rnd() * 2 - 1, rnd() < 0.2, STEP_S);
      const r = score(s, rnd);
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(10);
      expect(r.score * 2).toBe(Math.round(r.score * 2));
      if (r.kind === DiveKind.BOMB) continue;
      const [a, b, c] = r.judges;
      for (const j of r.judges) {
        expect(j).toBeGreaterThanOrEqual(0);
        expect(j).toBeLessThanOrEqual(10);
        expect(Math.abs(j - r.score)).toBeLessThanOrEqual(0.5);
      }
      expect((a + b + c) / 3).toBeCloseTo(r.score, 9);
    }
  });

  it('carries the take-off: the run-up and a push out along the way you face', () => {
    const s = newDive();
    takeOff(s, TOP_M, Math.PI / 2, 2); // east, walking at 2 m/s
    expect(s.vx).toBeCloseTo(2 + DIVE.TAKE_OFF_PUSH_MS, 9);
    expect(s.vz).toBeCloseTo(0, 9);
    expect(s.fromM).toBe(TOP_M);
  });
});
