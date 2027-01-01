import { describe, expect, it } from 'vitest';
import {
  liftShare,
  newPlane,
  PlaneEvent,
  type PlaneStick,
  type PlaneWorld,
  RC_PLANE,
  type RcPlane,
  stepPlane,
  stickToward,
  throwPlane,
} from '#game/sim/rc-plane';

const DT = 1 / 60;
// flat ground at 0, no houses, no water, unless a test says otherwise
const field = (over: Partial<PlaneWorld> = {}): PlaneWorld => ({
  groundAt: () => 0,
  roofAbove: () => Number.NEGATIVE_INFINITY,
  inWater: () => false,
  ...over,
});
const thrown = () => {
  const p = newPlane(0, 0, 0, 0);
  throwPlane(p, 0, 0, 0, 0);
  return p;
};
// flies `p` with `stick` for up to `s` seconds, stopping at the first event that isn't NONE, which it returns
const fly = (p: RcPlane, stick: PlaneStick, s: number, world = field()) => {
  for (let t = 0; t < s; t += DT) {
    const e = stepPlane(p, stick, world, DT);
    if (e !== PlaneEvent.NONE) return e;
  }
  return PlaneEvent.NONE;
};
const LEVEL: PlaneStick = { bank: 0, climb: 0, throttle: 1 };

describe('rc plane: flying', () => {
  it('flies on by itself after the throw, at full throttle with the stick let go', () => {
    const p = thrown();
    expect(fly(p, LEVEL, 10)).toBe(PlaneEvent.NONE);
    expect(p.y).toBeGreaterThan(1); // still in the air
    expect(p.v).toBeGreaterThan(RC_PLANE.STALL_MS);
    expect(p.z).toBeLessThan(-100); // heading 0 is north, −z
  });

  it('banks and turns towards the stick', () => {
    const p = thrown();
    fly(p, { bank: 1, climb: 0, throttle: 1 }, 1);
    expect(p.roll).toBeGreaterThan(0.5);
    expect(p.h).toBeGreaterThan(0.3); // to the right: towards east
  });

  it('climbs on the stick, and the climb costs speed', () => {
    const p = thrown();
    fly(p, LEVEL, 3);
    const y = p.y,
      v = p.v;
    fly(p, { bank: 0, climb: 1, throttle: 1 }, 0.4);
    fly(p, LEVEL, 0.6);
    expect(p.y).toBeGreaterThan(y);
    expect(p.v).toBeLessThan(v);
  });

  it('stalls when pulled up without the motor: the nose drops whatever the stick says', () => {
    const p = thrown();
    p.y = 60;
    let highest = p.pitch,
      slowest = p.v,
      deepestDrop = 0; // the most the nose fell from its highest, with the stick back the whole time
    for (let t = 0; t < 4; t += DT) {
      stepPlane(p, { bank: 0, climb: 1, throttle: 0 }, field(), DT);
      highest = Math.max(highest, p.pitch);
      slowest = Math.min(slowest, p.v);
      deepestDrop = Math.max(deepestDrop, highest - p.pitch);
    }
    expect(slowest).toBeLessThan(RC_PLANE.STALL_MS);
    expect(deepestDrop).toBeGreaterThan(0.5);
  });

  it('works out how much the wing lifts from the airspeed', () => {
    expect(liftShare(RC_PLANE.STALL_MS)).toBeCloseTo(1);
    expect(liftShare(RC_PLANE.STALL_MS * RC_PLANE.STALL_SOFT)).toBe(0);
    expect(liftShare(RC_PLANE.STALL_MS * 0.8)).toBeCloseTo(0.5);
  });

  it('climbs to near its ceiling at full throttle, where its pull fades out', () => {
    const p = thrown();
    let top = 0;
    for (let t = 0; t < 90; t += DT) {
      stepPlane(p, { bank: 0, climb: 0.3, throttle: 1 }, field(), DT);
      top = Math.max(top, p.y);
    }
    expect(top).toBeGreaterThan(RC_PLANE.CEILING_M * 0.85);
    expect(top).toBeLessThanOrEqual(RC_PLANE.CEILING_M);
  });

  it('runs out of pull at the ceiling, so it cannot climb out of sight', () => {
    const p = thrown();
    p.y = RC_PLANE.CEILING_M + 5;
    fly(p, { bank: 0, climb: 0.3, throttle: 1 }, 20);
    expect(p.y).toBeLessThan(RC_PLANE.CEILING_M + 30);
  });
});

describe('rc plane: the rudder', () => {
  it('swings the nose flat on Q/E, slower than a banked turn, with the wings level', () => {
    const ruddered = thrown(),
      banked = thrown(),
      h = ruddered.h;
    fly(ruddered, { ...LEVEL, rudder: 1 }, 2);
    fly(banked, { ...LEVEL, bank: 1 }, 2);
    expect(ruddered.h - h).toBeGreaterThan(1);
    expect(ruddered.h - h).toBeLessThan(banked.h - h);
    expect(Math.abs(ruddered.roll)).toBeLessThan(1e-6);
  });
});

describe('rc plane: coming down', () => {
  it('glides down with the motor off and the stick let go, and lands on its wheels', () => {
    const p = thrown();
    p.y = 20;
    expect(fly(p, { bank: 0, climb: 0, throttle: 0 }, 30)).toBe(PlaneEvent.LANDED);
    expect(p.onGround).toBe(true);
    expect(p.broken).toBe(false);
    expect(p.y).toBeCloseTo(RC_PLANE.GEAR_M);
  });

  it('rolls to a stop once landed, and takes off again on the motor and the stick', () => {
    const p = thrown();
    p.y = 10;
    fly(p, { bank: 0, climb: 0, throttle: 0 }, 30);
    fly(p, { bank: 0, climb: 0, throttle: 0 }, 10);
    expect(p.v).toBe(0);
    expect(fly(p, { bank: 0, climb: 1, throttle: 1 }, 10)).toBe(PlaneEvent.TOOK_OFF);
  });

  it('crashes flown into the ground nose first', () => {
    const p = thrown();
    p.y = 15;
    expect(fly(p, { bank: 0, climb: -1, throttle: 1 }, 10)).toBe(PlaneEvent.CRASHED);
    expect(p.broken).toBe(true);
  });

  it('crashes into a house', () => {
    const p = thrown(); // flies north at 1.7 m, into a 6 m house 40 m on
    const world = field({ roofAbove: (_x, z) => (z < -40 && z > -50 ? 6 : Number.NEGATIVE_INFINITY) });
    expect(fly(p, LEVEL, 10, world)).toBe(PlaneEvent.CRASHED);
    expect(p.z).toBeLessThan(-39);
  });

  it('splashes down in the lake', () => {
    const p = thrown();
    p.y = 10;
    expect(fly(p, { bank: 0, climb: 0, throttle: 0 }, 30, field({ inWater: () => true }))).toBe(PlaneEvent.SPLASHED);
  });

  it('stays where it broke', () => {
    const p = thrown();
    p.y = 15;
    fly(p, { bank: 0, climb: -1, throttle: 1 }, 10);
    const { x, y, z } = p;
    expect(fly(p, LEVEL, 1)).toBe(PlaneEvent.NONE);
    expect([p.x, p.y, p.z]).toEqual([x, y, z]);
  });
});

describe('rc plane: the mouse aim', () => {
  const stick = (): PlaneStick => ({ bank: 0, climb: 0, throttle: 0 });

  it('banks towards the aim, the short way round, and levels its wings once it points there', () => {
    const p = thrown(); // heading north
    expect(stickToward(p, 0.3, p.pitch, 1, 20, stick()).bank).toBeGreaterThan(0); // aim to the right
    expect(stickToward(p, -0.3, p.pitch, 1, 20, stick()).bank).toBeLessThan(0);
    expect(stickToward(p, -3, p.pitch, 1, 20, stick()).bank).toBe(-1); // behind on the left: a full bank left
    expect(stickToward(p, 0, p.pitch, 1, 20, stick()).bank).toBe(0);
  });

  it('pitches to the aim and passes the throttle through', () => {
    const p = thrown();
    const s = stickToward(p, 0, p.pitch + 0.5, 1, 20, stick());
    expect(s.climb).toBe(1);
    expect(s.throttle).toBe(1);
    expect(stickToward(p, 0, p.pitch - 0.1, 1, 20, stick()).climb).toBeLessThan(0);
  });

  it('glides with the motor off however high it aims, and flares near the ground', () => {
    const p = thrown();
    expect(stickToward(p, 0, 0.4, 0, 20, stick()).climb).toBeLessThan(0); // nose down to the glide's
    p.pitch = -0.4;
    expect(stickToward(p, 0, -0.4, 1, 20, stick()).climb).toBe(0); // high up, a dive is held
    expect(stickToward(p, 0, -0.4, 1, 1, stick()).climb).toBeGreaterThan(0); // a metre up, it pulls up
  });

  it('lands without breaking from a dive aimed at the ground', () => {
    const p = thrown();
    p.y = 15;
    const s = stick();
    let e: PlaneEvent = PlaneEvent.NONE;
    for (let t = 0; t < 20 && e === PlaneEvent.NONE; t += DT)
      e = stepPlane(p, stickToward(p, 0, -0.3, 1, p.y, s), field(), DT);
    expect(e).toBe(PlaneEvent.LANDED);
  });

  it('flies onto the aim and holds it', () => {
    const p = thrown();
    const s = stick();
    for (let t = 0; t < 6; t += DT) stepPlane(p, stickToward(p, Math.PI / 2, 0, 1, p.y, s), field(), DT);
    expect(p.broken).toBe(false);
    expect(p.h).toBeCloseTo(Math.PI / 2, 1);
    expect(Math.abs(p.pitch)).toBeLessThan(0.05);
  });
});
