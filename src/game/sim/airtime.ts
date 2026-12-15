// Airtime for the cars on Hagabanan's lips (#117 part 3): plain data and functions, no three.js and no DOM.
// The vertical step only: the horizontal move, steering and the mesh come from the callers.

/** Gravity for the cars (m/s²): a bit floatier than 9.8, for game feel (#117 §6.1) */
export const CAR_G_MS2 = 12;
/** A lip has to throw the car up at least this fast (m/s), so a bump doesn't launch it */
const LAUNCH_MIN_MS = 2.5;
/** A landing this fast (m/s) is soft: nothing happens */
const SOFT_LAND_MS = 4;
/** Up to this fast it's a jolt (shake and a small speed loss); faster is a crash */
const HARD_LAND_MS = 8;

export interface Air {
  /** the car's height above the ground under it (m); 0 on the ground */
  air: number;
  /** vertical speed (m/s, up positive) */
  vy: number;
  /** seconds in the air this jump */
  airT: number;
}

export const AIR_ON_GROUND: Air = { air: 0, vy: 0, airT: 0 };

export interface AirStep extends Air {
  /** the downward speed the car landed at (m/s), or 0 if it didn't land this step */
  landedMs: number;
}

/**
 * One step of the vertical motion. `g0` and `g1` are the ground under the car before and after its horizontal move (m).
 * On the ground the car takes off if it's over a launch spot (`launch`) and the ground falls away faster than gravity
 * could follow; in the air it falls, and it lands when its height reaches 0.
 */
export function stepAir(a: Air, g0: number, g1: number, dt: number, launch: boolean): AirStep {
  if (a.air <= 0) {
    const vg = (g1 - g0) / dt; // the vertical speed the ground gives the car
    if (launch && a.vy > LAUNCH_MIN_MS && a.vy - vg > CAR_G_MS2 * dt) {
      // the ground drops away from under it faster than gravity: it leaves the ground at its own vertical speed
      return { air: g0 + a.vy * dt - g1, vy: a.vy, airT: dt, landedMs: 0 };
    }
    return { air: 0, vy: vg, airT: 0, landedMs: 0 };
  }
  const vy = a.vy - CAR_G_MS2 * dt;
  const air = a.air + vy * dt - (g1 - g0);
  if (air > 0) return { air, vy, airT: a.airT + dt, landedMs: 0 };
  return { air: 0, vy: 0, airT: 0, landedMs: -vy };
}

/** How a landing is felt: nothing, a shake and a small speed loss, or a crash */
export const LandingKind = { SOFT: 'soft', JOLT: 'jolt', CRASH: 'crash' } as const;
export type LandingKind = (typeof LandingKind)[keyof typeof LandingKind];

/** How a landing at `ms` (m/s, downward) is felt. */
export function landingKind(ms: number): LandingKind {
  if (ms <= SOFT_LAND_MS) return LandingKind.SOFT;
  return ms <= HARD_LAND_MS ? LandingKind.JOLT : LandingKind.CRASH;
}
