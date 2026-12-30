// Knocked over (#2136): you on foot thrown flat on your back by a blow, the bass wave's first, sliding back along it,
// lying a moment and getting up again. While you are down you can't walk or jump. It turns you to face where the blow
// came from, so you fall away from it, which the pose (render/player-pose.ts) draws as a lean back. Anything that
// floors the player calls knockDown, a police tackle later as much as a bomb. Your own heavy gun throws a small body
// into a backflip instead (sim/body-recoil.ts): the same clock and slide, but over in one turn and back on your feet.
// Plain data and functions.

export const KNOCKDOWN = {
  /** going over (s), the slide with it, easing out */
  FALL_S: 0.35,
  /** lying flat (s) */
  DOWN_S: 1.4,
  /** getting up again (s) */
  RISE_S: 0.45,
} as const;

/** How long since you were knocked over (`t`, s; Infinity when you aren't), and the slide the fall takes you (m). */
export interface Knockdown {
  t: number;
  slideX: number;
  slideZ: number;
  /** a backflip of this long (s) instead of a fall: over backwards in one turn and down on your feet, never lying */
  flipS?: number;
  /** you floored yourself, with your own gun's push: no blow, so the arena's bots keep shooting */
  isOwn?: boolean;
}

export const newKnockdown = (): Knockdown => ({ t: Infinity, slideX: 0, slideZ: 0 });

/** Whether you are down, or getting up: you can't move yet. */
const totalOf = (k: Readonly<Knockdown>) => k.flipS ?? KNOCKDOWN.FALL_S + KNOCKDOWN.DOWN_S + KNOCKDOWN.RISE_S;

export const isDown = (k: Readonly<Knockdown>) => k.t < totalOf(k);

const easeOut = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 2;

/**
 * Knocks you over, thrown (dx, dz) (m) along the ground: you turn to face where it came from and slide that far as you
 * fall. Knocked again while down, you go over again from the start. `flipS` and `isOwn` are as on `Knockdown`.
 */
export function knockDown(
  k: Knockdown,
  p: { h: number },
  dx: number,
  dz: number,
  { flipS, isOwn = false }: Pick<Knockdown, 'flipS' | 'isOwn'> = {},
) {
  k.t = 0;
  k.flipS = flipS;
  k.isOwn = isOwn;
  k.slideX = dx;
  k.slideZ = dz;
  if (dx || dz) p.h = Math.atan2(-dx, dz); // facing back along the push, heading 0 north
}

/** Gets you up at once: getting into a car, a title card. */
export function standUp(k: Knockdown) {
  k.t = Infinity;
}

/** One step down: moves `p` by this step's share of the slide (the caller keeps it out of walls after) and the clock on. */
export function stepKnockdown(k: Knockdown, p: { x: number; z: number }, dt: number) {
  if (!isDown(k)) return;
  const slideS = k.flipS ?? KNOCKDOWN.FALL_S, // a flip slides you back all the way through it
    share = easeOut((k.t + dt) / slideS) - easeOut(k.t / slideS);
  p.x += k.slideX * share;
  p.z += k.slideZ * share;
  k.t += dt;
  if (!isDown(k)) k.t = Infinity; // over: a clock left a hair past the end reads, drawn a moment behind, as still getting up
}

/**
 * How far over you are, 0 standing to 1 flat: going over fast, lying, getting up. At `t` s since you went over, by
 * default now; a frame drawn between two steps asks for a moment before the last step's. Always 0 in a flip.
 */
export function downShare(k: Readonly<Knockdown>, t = k.t): number {
  const { FALL_S, DOWN_S, RISE_S } = KNOCKDOWN;
  if (k.flipS !== undefined || !(t < totalOf(k))) return 0;
  if (t < FALL_S) return easeOut(t / FALL_S);
  if (t < FALL_S + DOWN_S) return 1;
  const u = (t - FALL_S - DOWN_S) / RISE_S;
  return 1 - u * u * (3 - 2 * u);
}

/** How far through a backflip you are (0 to 1) at `t` s, by default now, as downShare; null when you aren't in one. */
export function flipShare(k: Readonly<Knockdown>, t = k.t): number | null {
  return k.flipS !== undefined && t < k.flipS ? Math.max(0, t) / k.flipS : null;
}
