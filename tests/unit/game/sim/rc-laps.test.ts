import { describe, expect, it } from 'vitest';
import {
  carInLapWay,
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
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';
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
  it('closes the loop over the time trial’s gates, with two points more round Torggrillen', () => {
    const points = TORGET_TRIAL.rings.length + 2;
    expect(LAP_LOOP).toHaveLength(points + 2);
    expect(LAP_LOOP[points]).toEqual([gate(0).x, gate(0).z]);
    // every gate on it, in order
    const at = TORGET_TRIAL.rings.map(r => LAP_LOOP.findIndex(([x, z]) => x === r.x && z === r.z));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at).not.toContain(-1);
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
    const near = nearestLapSeg(gate(4).x + 3, gate(4).z, { seg: 0, offM: 0 });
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
    expect(s.heldByCar).toBe(false); // a wall, not a car: it sets off again from home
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
    expect(s.heldByCar).toBe(true); // a car held it up: it waits at home for that car to move (rc-lab.ts)
  });

  it('goes home from a car it can never get past, though it stops a metre further on every other time', () => {
    const g1 = gate(1),
      g2 = gate(2),
      len = Math.hypot(g2.x - g1.x, g2.z - g1.z),
      [dx, dz] = [(g2.x - g1.x) / len, (g2.z - g1.z) / len],
      at = (m: number) => ({ x: g1.x + dx * m, z: g1.z + dz * m, h: Math.atan2(dx, -dz) });
    expect(len).toBeGreaterThan(5);
    const c = car(at(2).x, at(2).z, at(2).h),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    s.seg = 2;
    let home = false,
      stopM = 2, // m past gate 1 that it stops for the car: 2 and 3 by turns
      rollM = -1; // m past gate 1 it has rolled back up to, or −1 while it waits or backs out
    for (let t = 0; t < 120 && !home; t += DT) {
      const waiting = rollM < 0 && !lapBacking(s);
      home = !lapStep(c, s, waiting ? LapBlock.CAR : LapBlock.CLEAR, DT, o);
      if (lapBacking(s)) {
        Object.assign(c, at(1), { v: -1 });
        if (rollM < 0) stopM = 5 - stopM; // the other spot next time
        rollM = 1;
      } else if (rollM >= 0 && rollM < stopM) {
        rollM += 2 * DT;
        Object.assign(c, at(rollM), { v: 2 });
      } else {
        rollM = -1;
        Object.assign(c, { v: 0 });
      }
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

  // drives from the start, then on with the speed held at `v` while it covers `share` of what that speed would take it
  // (0: pinned, as drive() leaves a car against a wall), for up to `secs`; whether it backed out and whether it went home
  function pinned(v: number, share: number, secs: number) {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    for (let t = 0; t < 1; t += DT) {
      lapStep(c, s, LapBlock.CLEAR, DT, o);
      drive(c, o, DT);
    }
    let backs = 0,
      wasBacking = false,
      home = false,
      t = 0;
    for (; t < secs && !home; t += DT) {
      home = !lapStep(c, s, LapBlock.CLEAR, DT, o);
      const backing = lapBacking(s);
      if (backing && !wasBacking) backs++;
      wasBacking = backing;
      c.v = backing ? -v : v;
      c.h = wrap(c.h + o.steer * 0.55 * Math.abs(v) * DT * Math.sign(c.v));
      c.x += Math.sin(c.h) * c.v * share * DT;
      c.z -= Math.cos(c.h) * c.v * share * DT;
    }
    return { backs, home, t, s };
  }

  it('counts a car that keeps its speed but goes nowhere as stuck', () => {
    const r = pinned(2.65, 0, 2); // drive() against a wall or a car: v damped and topped up again, about 2.65 m/s
    expect(r.backs).toBe(1);
  });

  it('goes home when backing out never gets it past', () => {
    const r = pinned(2.65, 0, 60);
    expect(r.home).toBe(true);
    expect(r.backs).toBe(3); // three back-outs, and the fourth time it is stuck it goes home
    expect(r.t).toBeLessThan(10);
  });

  it('isn’t stuck while it moves, slowly or sliding along a wall', () => {
    expect(pinned(0.6, 1, 10).backs).toBe(0); // a slow car that keeps going
    expect(pinned(2.65, 0.5, 10).backs).toBe(0); // a wall it slides along, at half the way its speed would take it
  });

  it('doesn’t count waiting for its way to clear as stuck', () => {
    const c = start(),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    for (let t = 0; t < 1; t += DT) {
      lapStep(c, s, LapBlock.CLEAR, DT, o);
      drive(c, o, DT);
    }
    c.v = 2.65; // pinned from here on: its speed held, going nowhere
    for (let t = 0; t < 1.4; t += DT) lapStep(c, s, LapBlock.CLEAR, DT, o); // nearly stuck
    expect(lapBacking(s)).toBe(false);
    for (let t = 0; t < 1; t += DT) lapStep(c, s, LapBlock.SOMEONE, DT, o);
    for (let t = 0; t < 1.5; t += DT) {
      lapStep(c, s, LapBlock.CLEAR, DT, o);
      expect(lapBacking(s)).toBe(false); // its pause, then a whole new STUCK_S before it is stuck again
    }
  });

  it('goes home from a wall by a gate, though backing out leaves it beside the segment before', () => {
    // pinned a metre past gate k; each back-out leaves it 1.5 m before the gate and 1.5 m out on the turn's outside, more
    // than REJOIN_M off the segment it was on, so it finds the one before; from there it rolls a metre, then hits the wall
    const k = 3,
      g = gate(k),
      gIn = gate(k - 1),
      gOut = gate(k + 1),
      inL = Math.hypot(g.x - gIn.x, g.z - gIn.z),
      outL = Math.hypot(gOut.x - g.x, gOut.z - g.z),
      [ix, iz] = [(g.x - gIn.x) / inL, (g.z - gIn.z) / inL],
      [ox, oz] = [(gOut.x - g.x) / outL, (gOut.z - g.z) / outL],
      side = -iz * ox + ix * oz > 0 ? -1 : 1, // the perpendicular of the way in that points away from the way out
      wall = { x: g.x + ox, z: g.z + oz, h: Math.atan2(ox, -oz) },
      back = { x: g.x - ix * 1.5 - iz * side * 1.5, z: g.z - iz * 1.5 + ix * side * 1.5, h: Math.atan2(ix, -iz) };
    expect(nearestLapSeg(back.x, back.z, { seg: 0, offM: 0 }).seg).toBe(k);
    const c = car(wall.x, wall.z, wall.h),
      s = newLapState(),
      o: LapIntent = { throttle: 0, steer: 0, brake: false };
    s.seg = k + 1;
    let home = false,
      rollM = -1, // m rolled from where backing out left it, or −1 while pinned or backing
      rolledBefore = false; // rolled on the segment before, as the old reset counted for getting past
    for (let t = 0; t < 60 && !home; t += DT) {
      home = !lapStep(c, s, LapBlock.CLEAR, DT, o);
      if (lapBacking(s)) {
        Object.assign(c, back, { v: -1 });
        rollM = 0;
      } else if (rollM >= 0 && rollM < 1) {
        if (s.seg === k) rolledBefore = true;
        rollM += 2 * DT;
        Object.assign(c, { x: back.x + ix * rollM, z: back.z + iz * rollM, v: 2 });
      } else {
        rollM = -1;
        Object.assign(c, wall, { v: 2.65 });
      }
    }
    expect(rolledBefore).toBe(true);
    expect(home).toBe(true);
  });

  // Lillebror's car at the origin heading north (−z), and a Volvo (4.8 × 1.74 m) about it
  const toy = { x: 0, z: 0, h: 0, T: VEHICLE_SPECS.rc };
  const volvo = (x: number, z: number, h: number) => ({ x, z, h, T: VEHICLE_SPECS.volvo });

  it('waits for a car across its way whose middle is off to the side', () => {
    const across = volvo(2.2, -1.5, -Math.PI / 2); // broadside, its nose over the toy's line
    expect(inLapWay(0, 0, 0, across.x, across.z)).toBe(false); // its middle alone is out of the way
    expect(carInLapWay(toy, 0, across)).toBe(true);
  });

  it('doesn’t wait for a car parked alongside its way', () => {
    expect(carInLapWay(toy, 0, volvo(1.85, -1.5, 0))).toBe(false); // parallel, 0.5 m clear of the way
  });

  it('waits for a car at an angle whose corner reaches into its way', () => {
    // heading 45° (north-east), its tail's end 0.7 m east of the toy's line
    const angled = volvo(1.78, -2.58, Math.PI / 4);
    expect(inLapWay(0, 0, 0, angled.x, angled.z)).toBe(false);
    expect(carInLapWay(toy, 0, angled)).toBe(true);
  });

  it('waits for your car when its nose is across its way', () => {
    const yours = { x: 2, z: -1, h: -Math.PI / 2, T: VEHICLE_SPECS.saab }; // heading west, its nose over the line
    expect(inLapWay(0, 0, 0, yours.x, yours.z)).toBe(false);
    expect(carInLapWay(toy, 0, yours)).toBe(true);
  });

  it('doesn’t wait for a car touching its side, forwards or backing out', () => {
    for (const beside of [volvo(1.02, 0, 0), volvo(2.55, 0, -Math.PI / 2)]) {
      // parallel, and its nose against the toy's flank: their bodies touch, 0.15 + 0.87 m apart
      expect(carInLapWay(toy, 0, beside)).toBe(false);
      expect(carInLapWay(toy, Math.PI, beside)).toBe(false);
    }
  });

  it('ignores a car behind it, unless it is backing out towards it', () => {
    const behind = volvo(0, 2.5, Math.PI / 2);
    expect(carInLapWay(toy, 0, behind)).toBe(false);
    expect(carInLapWay(toy, Math.PI, behind)).toBe(true);
  });
});
