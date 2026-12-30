import { describe, expect, it } from 'vitest';
import {
  inLapWay,
  LAP_LOOP,
  LapBlock,
  type LapIntent,
  lapBacking,
  lapStep,
  nearestLapSeg,
  newLapState,
} from '#game/sim/rc-laps';
import { TORGET_TRIAL } from '#game/sim/ring-course';
import { clamp, wrap } from '#world/math';

const DT = 1 / 60;

/** A toy car on flat ground: speed follows the throttle, the heading turns with the steer and the speed. */
function car(x: number, z: number, h: number) {
  return { x, z, h, v: 0 };
}
function drive(c: ReturnType<typeof car>, o: LapIntent, dt: number) {
  c.v = o.brake ? Math.max(0, c.v - 12 * dt) : clamp(c.v + o.throttle * 6 * dt, -2, 15);
  c.h = wrap(c.h + o.steer * Math.min(Math.abs(c.v), 6) * 0.55 * dt * Math.sign(c.v || 1));
  c.x += Math.sin(c.h) * c.v * dt;
  c.z -= Math.cos(c.h) * c.v * dt;
}

// the time trial's gate k, as a point
const gate = (k: number) => TORGET_TRIAL.rings[k % TORGET_TRIAL.rings.length]!;
const start = () => {
  const g0 = gate(0),
    g1 = gate(1);
  return car(g0.x, g0.z, Math.atan2(g1.x - g0.x, -(g1.z - g0.z)));
};

describe("Lillebror's laps round Torget", () => {
  it('closes the loop over the time trial’s gates', () => {
    expect(LAP_LOOP).toHaveLength(TORGET_TRIAL.rings.length + 2);
    expect(LAP_LOOP[TORGET_TRIAL.rings.length]).toEqual([gate(0).x, gate(0).z]);
  });

  it('drives past every gate in order, and round again', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    let next = 1,
      passed = 0;
    for (let t = 0; t < 90 && passed < TORGET_TRIAL.rings.length + 2; t += DT) {
      expect(lapStep(c, s, LapBlock.CLEAR, DT, o)).toBe(true);
      drive(c, o, DT);
      const g = gate(next);
      if (Math.hypot(c.x - g.x, c.z - g.z) < 3) {
        next++;
        passed++;
      }
    }
    expect(passed).toBeGreaterThanOrEqual(TORGET_TRIAL.rings.length + 2);
  });

  it('brakes to a stop while someone is in its way, and sets off again a moment after', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    for (let t = 0; t < 3; t += DT) {
      lapStep(c, s, LapBlock.CLEAR, DT, o);
      drive(c, o, DT);
    }
    expect(c.v).toBeGreaterThan(2);
    for (let t = 0; t < 2; t += DT) {
      lapStep(c, s, LapBlock.SOMEONE, DT, o);
      drive(c, o, DT);
    }
    expect(c.v).toBeLessThan(0.1); // stopped, or as near as braking leaves it
    lapStep(c, s, LapBlock.CLEAR, DT, o);
    expect(o.throttle).toBe(0); // waits a beat once the way clears
    for (let t = 0; t < 2; t += DT) {
      lapStep(c, s, LapBlock.CLEAR, DT, o);
      drive(c, o, DT);
    }
    expect(c.v).toBeGreaterThan(1);
  });

  it('finds the loop again when pushed off it, and asks to go home when pushed far', () => {
    const near = nearestLapSeg(gate(4).x + 3, gate(4).z);
    expect(near.offM).toBeLessThan(4);
    const s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    expect(lapStep(car(gate(4).x + 3, gate(4).z, 0), s, LapBlock.CLEAR, DT, o)).toBe(true);
    expect(s.seg).toBe(near.seg);
    expect(lapStep(car(gate(4).x + 40, gate(4).z, 0), newLapState(), LapBlock.CLEAR, DT, o)).toBe(false);
  });

  it('backs out when stuck with its way clear, and gives up after a few tries', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    let backed = false,
      home = false;
    for (let t = 0; t < 30 && !home; t += DT) {
      home = !lapStep(c, s, LapBlock.CLEAR, DT, o); // never moved: held against a wall
      if (o.throttle < 0) backed = true;
    }
    expect(backed).toBe(true);
    expect(home).toBe(true);
  });

  it('gives up on a kerb or a bin it keeps bumping into, even when it gets going between the tries', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    let home = false,
      rollS = 0;
    for (let t = 0; t < 60 && !home; t += DT) {
      home = !lapStep(c, s, LapBlock.CLEAR, DT, o);
      if (lapBacking(s)) rollS = 0.5;
      else rollS -= DT;
      c.v = rollS > 0 && !lapBacking(s) ? 2 : 0; // rolls off at speed after each back-out, then stalls against it again
    }
    expect(home).toBe(true);
  });

  it('waits for someone in its way as long as they stand there, never backing out or going home', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    for (let t = 0; t < 30; t += DT) {
      expect(lapStep(c, s, LapBlock.SOMEONE, DT, o)).toBe(true);
      expect(o.throttle).toBe(0);
      drive(c, o, DT);
    }
    expect(lapBacking(s)).toBe(false);
  });

  it('backs out from a car that holds it up a while, and goes home when it can never get past', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    let t = 0;
    for (; t < 4.9; t += DT) lapStep(c, s, LapBlock.CAR, DT, o);
    expect(lapBacking(s)).toBe(false); // a moment's wait, as for someone
    for (; t < 5.2; t += DT) lapStep(c, s, LapBlock.CAR, DT, o);
    expect(lapBacking(s)).toBe(true); // then it backs out to go round
    lapStep(c, s, LapBlock.CLEAR, DT, o);
    expect(o.throttle).toBe(-1);
    // a parked car it can't get round: in its way again each time it comes back, even once it got going
    let home = false;
    for (t = 0; t < 120 && !home; t += DT) {
      home = !lapStep(c, s, lapBacking(s) ? LapBlock.CLEAR : LapBlock.CAR, DT, o);
      if (lapBacking(s)) c.v = 2; // as if it rolled off at speed between the tries
    }
    expect(home).toBe(true);
  });

  it('stops backing out when something is behind it', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    for (let t = 0; t < 5.2; t += DT) lapStep(c, s, LapBlock.CAR, DT, o);
    expect(lapBacking(s)).toBe(true);
    c.v = -1; // already rolling back
    lapStep(c, s, LapBlock.SOMEONE, DT, o); // someone behind it now
    expect(o.throttle).toBe(0);
    expect(o.brake).toBe(true);
  });

  it('counts someone just ahead or right beside it as in its way, and not someone behind', () => {
    // heading 0 looks north, along −z
    expect(inLapWay(0, 0, 0, 0, -2)).toBe(true);
    expect(inLapWay(0, 0, 0, 0.5, 0)).toBe(true);
    expect(inLapWay(0, 0, 0, 0, 2)).toBe(false);
    expect(inLapWay(0, 0, 0, 2, -1)).toBe(false); // off to the side, ahead
    expect(inLapWay(0, 0, 0, 0, -4)).toBe(false); // too far ahead
  });
});
