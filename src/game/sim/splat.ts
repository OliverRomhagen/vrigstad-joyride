// The splat (#1491): every weapon's character starts from the mark its shot leaves, and how the shot
// looks in the air and how hard it lands follow from that mark, so a weapon is told apart by its splat and a new one
// needs only a splat of its own. The colour and what a hit does are the loaded ammo's (./ammo.ts), not the weapon's.
// Plain data and functions: no three.js, no DOM.

/** How a weapon's blots reach what they hit. */
export const Landing = {
  BLOT: 'blot', // each pellet leaves its own blot where it lands
  RAIN: 'rain', // one shot that splits near its target into `blots` drops, which rain on (scatterInto)
} as const;
export type Landing = (typeof Landing)[keyof typeof Landing];

/** A weapon's splat: what it sets by hand. Everything else about its shot comes from these (shotOf). */
export interface SplatDef {
  radiusM: number; // one blot's radius on a surface: the bigger the blot, the heavier the hit
  blots: number; // blots per pull: a fan's pellets, or a rain's drops
  fanRad: number; // each blot leaves within this angle of the aim
  speedMs: number; // how fast it flies: its snap
  beatS: number; // the wait between pulls
  burst: number; // times a pull fires, BURST_GAP_S apart: 1 for once
  landing: Landing;
}

// a blot's push grows with the paint in it, as its radius cubed, N·s per m³: set so the Pickadoll's 0.6 m blot keeps
// the 40 N·s it was tuned to
const PUSH_NS_PER_M3 = 185;
// a hit's damage, per N·s of push: every weapon's damage was already a twentieth of its push
const DAMAGE_PER_NS = 0.05;
// a shot is drawn this share of the blot it will leave, between a pea and a moose ball: big enough to follow in flight,
// and no bigger, so the blot it leaves is the surprise. 0.12 drew the heavy guns' balls like oranges
const SHOT_SIZE_K = 0.08,
  SHOT_MAX_M = 0.09;
/** m: the smallest a shot is drawn, so the eye can follow it in flight; a smaller one (an RC toy's) is drawn this big */
export const SHOT_MIN_M = 0.035;
// a shot faster than this is drawn as a streak one step of its flight long, so it reads as one shot and not as a row of
// dots: the Pickadoll's and the Kpisten's speed and up
const STREAK_FROM_MS = 120,
  STREAK_STEP_S = 1 / 60;

/** The push one blot of `radiusM` gives, N·s. */
export const blotPushOf = (radiusM: number) => PUSH_NS_PER_M3 * radiusM ** 3;

/**
 * The push of a blot `sizeK` the size of one that pushes `pushNs`: blotPushOf's own rule, the paint in it, so the push
 * and the two can't drift apart. A twentieth of it is a car's damage too (DAMAGE_PER_NS), so damage scales the same.
 */
export const scaledPushOf = (pushNs: number, sizeK: number) => (pushNs * blotPushOf(sizeK)) / blotPushOf(1);

/** The blot radius that gives `pushNs`: for writing a weapon's splat from the push it was tuned to. */
export const blotRadiusFor = (pushNs: number) => Math.cbrt(pushNs / PUSH_NS_PER_M3);

/** What a splat makes of a weapon's shot: the fields of Weapon (./shots.ts) that come from it. */
export function shotOf(s: SplatDef) {
  const isRain = s.landing === Landing.RAIN,
    // a rain is one shot carrying all of its drops' paint until it splits
    pushNs = blotPushOf(s.radiusM) * (isRain ? s.blots : 1),
    // and is drawn as big as one blot holding all of that paint
    paintM = isRain ? s.radiusM * Math.cbrt(s.blots) : s.radiusM;
  return {
    speedMs: s.speedMs,
    coolS: s.beatS,
    pellets: isRain ? 1 : s.blots,
    burst: s.burst,
    spreadRad: s.fanRad,
    shotMassKg: pushNs / s.speedMs,
    damage: DAMAGE_PER_NS * pushNs,
    splatM: s.radiusM,
    shotM: Math.min(SHOT_MAX_M, Math.max(SHOT_MIN_M, SHOT_SIZE_K * paintM)),
    streakM: s.speedMs > STREAK_FROM_MS ? s.speedMs * STREAK_STEP_S : 0,
    scatterInto: isRain ? s.blots : 0,
  };
}
