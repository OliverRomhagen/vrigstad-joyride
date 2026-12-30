// A heavy gun's push on the body that fires it (#2296), by how big the body is: a small one backflips (knockdown.ts),
// a grown-up rocks on their heels. Plain data and functions.
import { steadinessOf } from './recoil';

export const BODY_RECOIL = {
  /** a shot pushing less, all its pellets together (N·s), moves nobody: peas, pistols and the Minigun */
  FROM_NS: 100,
  /** a push that feels this big to the body (N·s, more to a small one) throws it into a backflip, onto its feet */
  TUMBLE_FROM_NS: 250,
  TUMBLE_M_PER_NS: 0.0025, // how far a flip takes you back, for each N·s felt
  FLIP_S: 0.8, // the whole flip, about as long as the gun takes to be ready again
  ROCK_SHOVE_M_PER_NS: 0.0005,
  ROCK_RAD_PER_NS: 0.0007, // the lean back onto the heels
  ROCK_S: 0.45,
} as const;

/** What a shot does to the body: over onto its back, or a lean back, and either way a way back along the ground. */
export interface BodyKick {
  tumble: boolean;
  shoveM: number;
  leanRad: number;
}

/** What a shot that pushes `pushNs` (N·s) does to a body of `sizeK` (times a grown-up's): null when nothing. */
export function bodyRecoil(pushNs: number, sizeK: number): BodyKick | null {
  if (pushNs < BODY_RECOIL.FROM_NS) return null;
  const felt = pushNs * steadinessOf(sizeK),
    tumble = felt >= BODY_RECOIL.TUMBLE_FROM_NS;
  return {
    tumble,
    shoveM: felt * (tumble ? BODY_RECOIL.TUMBLE_M_PER_NS : BODY_RECOIL.ROCK_SHOVE_M_PER_NS),
    leanRad: tumble ? 0 : felt * BODY_RECOIL.ROCK_RAD_PER_NS,
  };
}

/** A body rocking back on its heels: how far at most (rad), and how long since it started (s). */
export interface Rock {
  rad: number;
  t: number;
}

export const newRock = (): Rock => ({ rad: 0, t: Infinity });

export function rockBody(r: Rock, rad: number) {
  r.rad = rad;
  r.t = 0;
}

export function stepRock(r: Rock, dt: number) {
  r.t += dt;
}

/** How far back the body leans now (rad): back and upright again over ROCK_S. */
export const rockLean = (r: Readonly<Rock>, t = r.t) =>
  t < BODY_RECOIL.ROCK_S ? r.rad * Math.sin((Math.PI * t) / BODY_RECOIL.ROCK_S) : 0;
