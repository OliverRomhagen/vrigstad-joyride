// Knocked over (#2136): you on foot thrown flat on your back by a blow, the bass wave's first, sliding back along it,
// lying a moment and getting up again. While you are down you can't walk or jump. It turns you to face where the blow
// came from, so you fall away from it, which the pose (render/player-pose.ts) draws as a lean back. Anything that
// floors the player calls knockDown, a police tackle later as much as a bomb. Plain data and functions.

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
  /** how long this blow lies you flat (s), KNOCKDOWN.DOWN_S when left out */
  downS?: number;
  /** you floored yourself, with your own gun's push: no blow, so the arena's bots keep shooting */
  isOwn?: boolean;
}

export const newKnockdown = (): Knockdown => ({ t: Infinity, slideX: 0, slideZ: 0 });

/** Whether you are down, or getting up: you can't move yet. */
const totalOf = (k: Readonly<Knockdown>) => KNOCKDOWN.FALL_S + (k.downS ?? KNOCKDOWN.DOWN_S) + KNOCKDOWN.RISE_S;

export const isDown = (k: Readonly<Knockdown>) => k.t < totalOf(k);

const easeOut = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 2;

/**
 * Knocks you over, thrown (dx, dz) (m) along the ground: you turn to face where it came from and slide that far as you
 * fall. Knocked again while down, you go over again from the start. `downS` and `isOwn` are as on `Knockdown`.
 */
export function knockDown(
  k: Knockdown,
  p: { h: number },
  dx: number,
  dz: number,
  { downS, isOwn = false }: Pick<Knockdown, 'downS' | 'isOwn'> = {},
) {
  k.t = 0;
  k.downS = downS;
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
  const share = easeOut((k.t + dt) / KNOCKDOWN.FALL_S) - easeOut(k.t / KNOCKDOWN.FALL_S);
  p.x += k.slideX * share;
  p.z += k.slideZ * share;
  k.t += dt;
}

/**
 * How far over you are, 0 standing to 1 flat: going over fast, lying, getting up. At `t` s since you went over, by
 * default now; a frame drawn between two steps asks for a moment before the last step's.
 */
export function downShare(k: Readonly<Knockdown>, t = k.t): number {
  const { FALL_S, RISE_S } = KNOCKDOWN,
    DOWN_S = k.downS ?? KNOCKDOWN.DOWN_S;
  if (!(t < totalOf(k))) return 0;
  if (t < FALL_S) return easeOut(t / FALL_S);
  if (t < FALL_S + DOWN_S) return 1;
  const u = (t - FALL_S - DOWN_S) / RISE_S;
  return 1 - u * u * (3 - 2 * u);
}
