import { describe, expect, it } from 'vitest';
import {
  BOATING,
  type Hull,
  hullShoreDistance,
  isAground,
  type ShoreDistance,
  stepOnWater,
} from '#game/sim/water-drive';

const DT = 1 / 60;
const TOP_MS = 20;
const ACC_MS2 = 8;
const open: ShoreDistance = () => Number.POSITIVE_INFINITY;
// a lake whose shore runs north-south along x = 0, the water to the west (x < 0)
const westOfShore: ShoreDistance = x => -x;

const hull = (h = 0, v = 0): Hull => ({ x: -100, z: 0, h, vh: h, v, slip: 0, yr: 0 });

// the same shore, but the bank's distance is known only 12 m up it, as the lakes' is
const knownBank: ShoreDistance = x => (x > 12 ? Number.POSITIVE_INFINITY : -x);

/** Steps `c` for `s` seconds with the same inputs. */
function ride(c: Hull, s: number, thr: number, steer: number, brake = false, shore = open) {
  for (let t = 0; t < s; t += DT) stepOnWater(c, thr, steer, brake, DT, TOP_MS, ACC_MS2, shore);
}

describe('stepOnWater', () => {
  it('reaches 50 km/h in about 2 s and levels off at its top speed', () => {
    const c = hull();
    ride(c, 2.1, 1, 0);
    expect(c.v).toBeCloseTo(13.9, 0); // v = top·tanh(t·√(acc/top²·acc)): 0.4 /s
    ride(c, 20, 1, 0);
    expect(c.v).toBeGreaterThan(TOP_MS * 0.99);
    expect(c.v).toBeLessThanOrEqual(TOP_MS);
  });

  it('runs north at heading 0, along -z', () => {
    const c = hull();
    ride(c, 1, 1, 0);
    expect(c.z).toBeLessThan(-1);
    expect(c.x).toBeCloseTo(-100, 6);
  });

  it('coasts from top speed to a stop in under 5 s and some 36 m, and stays stopped', () => {
    const c = hull(0, TOP_MS);
    ride(c, 4.8, 0, 0);
    expect(c.v).toBe(0);
    expect(-c.z).toBeGreaterThan(30);
    expect(-c.z).toBeLessThan(42);
  });

  it('brakes harder than it coasts', () => {
    const coasting = hull(0, TOP_MS),
      braking = hull(0, TOP_MS);
    ride(coasting, 1, 0, 0);
    ride(braking, 1, 0, 0, true);
    expect(braking.v).toBeLessThan(coasting.v);
  });

  it('backs off slowly in reverse, never past its reverse top speed', () => {
    const c = hull();
    ride(c, 5, -1, 0);
    expect(c.v).toBeCloseTo(-BOATING.REVERSE_TOP_MS, 6);
    expect(c.z).toBeGreaterThan(0);
  });

  it('turns hardly at all off the throttle, and the stern slides out under it', () => {
    const idle = hull(0, 10),
      pushing = hull(0, 10);
    ride(idle, 0.3, 0, 1);
    ride(pushing, 0.3, 1, 1);
    expect(pushing.h).toBeGreaterThan(idle.h * 2);
    expect(pushing.slip).toBeGreaterThan(0.1);
    expect(Math.abs(pushing.slip)).toBeLessThanOrEqual(BOATING.MAX_SLIP_RAD);
  });

  it('keeps its heading at rest off the throttle, whatever the steering (no thrust, no way on)', () => {
    const c = hull();
    ride(c, 1, 0, 1);
    expect(c.h).toBe(0);
  });

  it('turns tighter at walking pace than at top speed', () => {
    const slow = hull(0, 3),
      fast = hull(0, TOP_MS);
    stepOnWater(slow, 1, 1, false, DT, TOP_MS, ACC_MS2, open);
    stepOnWater(fast, 1, 1, false, DT, TOP_MS, ACC_MS2, open);
    expect(slow.yr).toBeGreaterThan(fast.yr);
  });

  it('run at the shore flat out, it rides up onto the bank, grinds to a stop there and is stranded', () => {
    const c = hull(Math.PI / 2, TOP_MS); // east, at the shore
    c.x = -10;
    ride(c, 3, 1, 0, false, westOfShore);
    expect(c.v).toBe(0);
    expect(isAground(c, westOfShore)).toBe(true);
    expect(c.x).toBeGreaterThan(7); // some 10 m up the bank: 20 m/s at 20 m/s²
    expect(c.x).toBeLessThan(11);
    const x = c.x,
      h = c.h;
    ride(c, 3, 1, 1, false, westOfShore); // its jet sucks air: no throttle, steering or reverse moves it
    ride(c, 3, -1, -1, false, westOfShore);
    expect(c.x).toBe(x);
    expect(c.h).toBe(h);
  });

  it('stops on the last ground it knows, if the bank runs out of reach first', () => {
    const c = hull(Math.PI / 2, TOP_MS * 2);
    c.x = -10;
    ride(c, 4, 1, 0, false, knownBank);
    expect(c.v).toBe(0);
    expect(c.x).toBeLessThanOrEqual(12);
    expect(isAground(c, knownBank)).toBe(true);
  });

  it('nudged in gently, the shore holds it off, afloat', () => {
    const c = hull(Math.PI / 2, BOATING.BEACH_MS * 0.8);
    c.x = -3;
    ride(c, 2, 0, 0, false, westOfShore);
    expect(c.x).toBeLessThanOrEqual(-BOATING.SHORE_MARGIN_M + 1e-6);
    expect(isAground(c, westOfShore)).toBe(false);
    ride(c, 2, -1, 0, false, westOfShore); // and backs off it
    expect(c.x).toBeLessThan(-BOATING.SHORE_MARGIN_M - 1);
  });

  it('slides on along the shore when it grazes it', () => {
    const c = hull(Math.PI / 18, TOP_MS); // 10° into the shore along x = 0: 3.5 m/s into it, under the speed that beaches
    c.x = -1.21; // a step from the shore's margin
    const z0 = c.z;
    stepOnWater(c, 0, 0, false, DT, TOP_MS, ACC_MS2, westOfShore);
    expect(isAground(c, westOfShore)).toBe(false);
    expect(c.v).toBeGreaterThan(TOP_MS * 0.7); // it keeps most of its speed, along the shore
    ride(c, 0.5, 0, 0, false, westOfShore);
    expect(c.z).toBeLessThan(z0 - 3);
    expect(c.x).toBeLessThanOrEqual(-BOATING.SHORE_MARGIN_M + 1e-6);
  });
});

describe('hullShoreDistance', () => {
  // the lake's shore distance is Infinity away from every shore, in the lake and on land alike
  const lakes = (shoreM: number, lake: number) => ({ lakeShoreDistance: () => shoreM, lakeAt: () => lake });
  const aground = (shoreM: number, lake: number) =>
    isAground({ x: 0, z: 0 }, (x, z) => hullShoreDistance(lakes(shoreM, lake), x, z));

  it('leaves a hull far out on a lake afloat', () => {
    expect(aground(Number.POSITIVE_INFINITY, 0)).toBe(false);
  });

  it('has a hull far inland aground', () => {
    expect(aground(Number.POSITIVE_INFINITY, -1)).toBe(true);
  });

  it('keeps the distance to a shore in reach', () => {
    expect(hullShoreDistance(lakes(5, 0), 0, 0)).toBe(5);
    expect(hullShoreDistance(lakes(-5, -1), 0, 0)).toBe(-5);
  });
});
