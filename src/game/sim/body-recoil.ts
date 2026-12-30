// A heavy gun's push on the body that fires it (#2296), by how big the body is: it rocks back on its heels and is shoved
// a step back, a small body further than a grown-up, a big one less. It never floors you or holds you: you walk and fire
// through it. Plain data and functions.
import { steadinessOf } from './recoil';

export const BODY_RECOIL = {
  /** a shot pushing less, all its pellets together (N·s), moves nobody: peas, pistols and the Minigun */
  FROM_NS: 100,
  ROCK_SHOVE_M_PER_NS: 0.0005,
  ROCK_SHOVE_MAX_M: 0.35, // a small body's stagger: a step back, not a slide
  ROCK_RAD_PER_NS: 0.0007, // the lean back onto the heels
  ROCK_MAX_RAD: 0.35, // 20°: back on the heels, never over
  ROCK_S: 0.45,
} as const;

/** What a shot does to the body: a lean back on the heels and a shove back along the ground. */
export interface BodyKick {
  shoveM: number;
  leanRad: number;
}

/** What a shot that pushes `pushNs` (N·s) does to a body of `sizeK` (times a grown-up's): null when nothing. */
export function bodyRecoil(pushNs: number, sizeK: number): BodyKick | null {
  if (pushNs < BODY_RECOIL.FROM_NS) return null;
  const felt = pushNs * steadinessOf(sizeK);
  return {
    shoveM: Math.min(BODY_RECOIL.ROCK_SHOVE_MAX_M, felt * BODY_RECOIL.ROCK_SHOVE_M_PER_NS),
    leanRad: Math.min(BODY_RECOIL.ROCK_MAX_RAD, felt * BODY_RECOIL.ROCK_RAD_PER_NS),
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
