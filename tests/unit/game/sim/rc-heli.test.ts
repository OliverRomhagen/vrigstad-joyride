import { describe, expect, it } from 'vitest';
import { HeliEvent, type HeliStick, heliTopMs, newHeli, RC_HELI, type RcHeli, stepHeli } from '#game/sim/rc-heli';
import type { PlaneWorld } from '#game/sim/rc-plane';

const DT = 1 / 60;
// flat ground at 0, no houses, no water, unless a test says otherwise
const field = (over: Partial<PlaneWorld> = {}): PlaneWorld => ({
  groundAt: () => 0,
  roofAbove: () => Number.NEGATIVE_INFINITY,
  inWater: () => false,
  ...over,
});
const stick = (over: Partial<HeliStick> = {}): HeliStick => ({ lift: 0, forward: 0, side: 0, yaw: 0, ...over });
const CENTRED = stick();
// a helicopter in the air at height y over the field, still
const aloft = (y = 10, h = 0) => {
  const c = newHeli(0, y, 0, h);
  c.onGround = false;
  return c;
};
// flies `c` with `s` for up to `secs` seconds, stopping at the first event that isn't NONE, which it returns
const fly = (c: RcHeli, s: HeliStick, secs: number, world = field()) => {
  for (let t = 0; t < secs; t += DT) {
    const e = stepHeli(c, s, world, DT);
    if (e !== HeliEvent.NONE) return e;
  }
  return HeliEvent.NONE;
};
const flat = (c: RcHeli) => Math.hypot(c.vx, c.vz);

describe('rc heli: hovering', () => {
  it('holds its spot and height with the sticks centred', () => {
    const c = aloft();
    expect(fly(c, CENTRED, 10)).toBe(HeliEvent.NONE);
    expect(c.y).toBeCloseTo(10, 6);
    expect(Math.hypot(c.x, c.z)).toBeLessThan(1e-9);
  });

  it('climbs on the collective and sinks below it', () => {
    const c = aloft();
    fly(c, stick({ lift: 1 }), 2);
    expect(c.y).toBeGreaterThan(14.5);
    const y = c.y;
    fly(c, stick({ lift: -1 }), 2);
    expect(c.y).toBeLessThan(y - 2);
  });

  it('stays under the ceiling however long it climbs', () => {
    const c = aloft();
    fly(c, stick({ lift: 1 }), 120);
    expect(c.y).toBeLessThanOrEqual(RC_HELI.CEILING_M);
    expect(c.y).toBeGreaterThan(RC_HELI.CEILING_M * 0.9);
  });
});

describe('rc heli: moving', () => {
  it('flies forward with the nose down, and stops by itself with the stick let go', () => {
    const c = aloft();
    fly(c, stick({ forward: 1 }), 4);
    expect(c.pitch).toBeLessThan(-0.3); // nose down
    expect(c.z).toBeLessThan(-15); // heading 0 is north, −z
    expect(flat(c)).toBeGreaterThan(8);
    expect(flat(c)).toBeLessThan(12); // the drag holds it at about 11 m/s
    fly(c, CENTRED, 6);
    expect(flat(c)).toBeLessThan(0.3);
    expect(c.y).toBeCloseTo(10, 6); // and kept its height the whole way
  });

  it('drifts sideways on the side stick, to its right', () => {
    const c = aloft(10, Math.PI / 2); // facing east, so its right is south, +z
    fly(c, stick({ side: 1 }), 2);
    expect(c.roll).toBeGreaterThan(0.3);
    expect(c.z).toBeGreaterThan(2);
    expect(Math.abs(c.x)).toBeLessThan(1e-6);
  });

  it('levels out at the top speed its tilt and drag give, and no faster on a diagonal stick', () => {
    const straight = aloft(),
      diagonal = aloft();
    fly(straight, stick({ forward: 1 }), 20);
    fly(diagonal, stick({ forward: 1, side: 1 }), 20);
    expect(flat(straight)).toBeCloseTo(heliTopMs(RC_HELI), 1);
    expect(heliTopMs(RC_HELI)).toBeCloseTo(11.3, 1);
    expect(Math.hypot(diagonal.pitch, diagonal.roll)).toBeLessThanOrEqual(RC_HELI.TILT_MAX_RAD + 1e-9);
    expect(flat(diagonal)).toBeLessThan(flat(straight) * 1.01);
  });

  it('turns on the spot on the yaw stick', () => {
    const c = aloft();
    fly(c, stick({ yaw: 1 }), 0.5);
    expect(c.h).toBeCloseTo(RC_HELI.YAW_RAD_S * 0.5, 1);
    expect(Math.hypot(c.x, c.z)).toBeLessThan(1e-9);
  });
});

describe('rc heli: the ground', () => {
  it('sits still on its skids until the collective lifts it, then lands gently sinking slowly and level', () => {
    const c = newHeli(0, 0, 0, 0);
    expect(fly(c, CENTRED, 1)).toBe(HeliEvent.NONE);
    expect(c.y).toBe(0);
    expect(fly(c, stick({ lift: 1 }), 1)).toBe(HeliEvent.TOOK_OFF);
    fly(c, stick({ lift: 1 }), 1);
    expect(c.y).toBeGreaterThan(2);
    expect(fly(c, stick({ lift: -0.5 }), 10)).toBe(HeliEvent.LANDED);
    expect(c.onGround).toBe(true);
    expect(c.broken).toBe(false);
    expect(fly(c, CENTRED, 1)).toBe(HeliEvent.NONE);
    expect(c.y).toBe(0);
  });

  it('lands at full stick down without breaking: down is a key held to the ground', () => {
    const c = aloft(30);
    expect(fly(c, stick({ lift: -1 }), 20)).toBe(HeliEvent.LANDED);
    expect(c.broken).toBe(false);
  });

  it('crashes into the ground sinking fast', () => {
    const c = aloft(1);
    c.vy = -1.5 * RC_HELI.CRASH_SINK_MS; // dropped, as off a roof's edge with the collective cut
    expect(fly(c, stick({ lift: -1 }), 20)).toBe(HeliEvent.CRASHED);
    expect(c.broken).toBe(true);
    expect(fly(c, stick({ lift: 1 }), 1)).toBe(HeliEvent.NONE); // broken, it stays down
    expect(c.y).toBe(0);
  });

  it('crashes into the ground tilted, coming down while flying forward', () => {
    const c = aloft(1);
    expect(fly(c, stick({ lift: -0.4, forward: 1 }), 10)).toBe(HeliEvent.CRASHED);
  });

  it('crashes into a house, and falls to the foot of its wall', () => {
    const c = aloft(2);
    const world = field({ roofAbove: x => (x > 5 ? 4 : Number.NEGATIVE_INFINITY) });
    c.h = Math.PI / 2; // east, towards the house
    expect(fly(c, stick({ forward: 1 }), 10, world)).toBe(HeliEvent.CRASHED);
    expect(c.y).toBe(0);
  });

  // a house east of x 5 whose roof is 4 m over the ground
  const house = field({ roofAbove: x => (x > 5 ? 4 : Number.NEGATIVE_INFINITY) });

  it('lands on a roof coming down onto it, rests there, and takes off from it again', () => {
    const c = newHeli(10, 8, 0, 0);
    c.onGround = false;
    expect(fly(c, stick({ lift: -1 }), 20, house)).toBe(HeliEvent.LANDED);
    expect(c.y).toBe(4);
    expect(c.broken).toBe(false);
    expect(fly(c, CENTRED, 1, house)).toBe(HeliEvent.NONE);
    expect(c.y).toBe(4); // on the roof, not dropped to the ground under it
    expect(fly(c, stick({ lift: 1 }), 1, house)).toBe(HeliEvent.TOOK_OFF);
    fly(c, stick({ lift: 1 }), 1, house);
    expect(c.y).toBeGreaterThan(6);
  });

  it('flies in over a roof from beside the house, and lands on it', () => {
    const c = aloft(6, Math.PI / 2); // over the ground west of the house, above its roof, facing it
    expect(fly(c, stick({ forward: 1 }), 2.5, house)).toBe(HeliEvent.NONE);
    expect(fly(c, CENTRED, 5, house)).toBe(HeliEvent.NONE); // let go, it brakes to a spot over the roof
    expect(c.x).toBeGreaterThan(7);
    expect(fly(c, stick({ lift: -1 }), 20, house)).toBe(HeliEvent.LANDED);
    expect(c.y).toBe(4);
  });

  it('crashes onto a roof coming down too fast, and lies on the roof', () => {
    const c = newHeli(10, 5, 0, 0);
    c.onGround = false;
    c.vy = -1.5 * RC_HELI.CRASH_SINK_MS;
    expect(fly(c, stick({ lift: -1 }), 5, house)).toBe(HeliEvent.CRASHED);
    expect(c.y).toBe(4);
  });

  it('splashes into the water, however gently it comes down', () => {
    const c = aloft(2);
    expect(fly(c, stick({ lift: -0.3 }), 20, field({ inWater: () => true }))).toBe(HeliEvent.SPLASHED);
    expect(c.broken).toBe(true);
  });
});
