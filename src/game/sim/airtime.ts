// Airtime for the cars on Hagabanan's lips (#117 part 3): plain data and functions, no three.js and no DOM.
// The vertical step only: the horizontal move, steering and the mesh come from the callers.

// The jump's numbers, in one object so the tunables registry (car-tunables.ts, `airtime.…`) can change them while the
// game runs; jump feel is what the playtest tunes. Each one's unit, range and meaning are in car-tunables.ts. Not in
// cars.ts's DRIVING, which would make this module and cars.ts import each other.
export const AIRTIME = {
  // #117 §6.1 sets 12, stronger than the 9.81 the rest of the game falls by (Rapier), so a car's jump is shorter and
  // snappier than a true one. The issue calls it "floatier", which 12 isn't: the playtest settles it
  CAR_G_MS2: 12,
  LAUNCH_MIN_MS: 2.5, // a lip, not a bump
  SOFT_LAND_MS: 4,
  HARD_LAND_MS: 8, // up to this a jolt (a shake and a small speed loss); faster is a crash
};

export interface Air {
  /** the car's height above the ground under it (m); 0 on the ground */
  air: number;
  /** vertical speed (m/s, up positive) */
  vy: number;
  /** seconds in the air this jump */
  airT: number;
}

/** A car on the ground, for a new car or one put back on it. */
export const AIR_ON_GROUND: Readonly<Air> = { air: 0, vy: 0, airT: 0 };

/**
 * One step of the vertical motion, updating `a` in place (it runs for every car every fixed step). `g0` and `g1` are the
 * ground under the car before and after its horizontal move (m). On the ground the car takes off if it's over a launch
 * spot (`launch`) and the ground falls away faster than gravity could follow; in the air it falls, and it lands when its
 * height reaches 0. Returns the downward speed it landed at (m/s), or 0 if it didn't land this step.
 */
export function stepAir(a: Air, g0: number, g1: number, dt: number, launch: boolean): number {
  const g = AIRTIME.CAR_G_MS2;
  if (a.air <= 0) {
    const vg = (g1 - g0) / dt; // the vertical speed the ground gives the car
    if (launch && a.vy > AIRTIME.LAUNCH_MIN_MS && a.vy - vg > g * dt) {
      // the ground drops away from under it faster than gravity: it leaves the ground at its own vertical speed
      a.air = g0 + a.vy * dt - g1;
      a.airT = dt;
    } else {
      a.air = 0;
      a.vy = vg;
      a.airT = 0;
    }
    return 0;
  }
  const vy = a.vy - g * dt;
  const air = a.air + vy * dt - (g1 - g0);
  if (air > 0) {
    a.air = air;
    a.vy = vy;
    a.airT += dt;
    return 0;
  }
  a.air = 0;
  a.vy = 0;
  a.airT = 0;
  return -vy;
}

/** How a landing is felt: nothing, a shake and a small speed loss, or a crash */
export const LandingKind = { SOFT: 'soft', JOLT: 'jolt', CRASH: 'crash' } as const;
export type LandingKind = (typeof LandingKind)[keyof typeof LandingKind];

/** How a landing at `ms` (m/s, downward) is felt. */
export function landingKind(ms: number): LandingKind {
  if (ms <= AIRTIME.SOFT_LAND_MS) return LandingKind.SOFT;
  return ms <= AIRTIME.HARD_LAND_MS ? LandingKind.JOLT : LandingKind.CRASH;
}
