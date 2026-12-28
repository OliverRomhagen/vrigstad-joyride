// Melee (lab melee, #2185): a swing is a short reach in front of you that pushes whoever it finds there, the same push
// a car's knock or a pang shot gives (#342). Its first users are the bare-handed shove and kick (#616) and the shovel
// (#341). The numbers come from the melee sandbox (docs/plans/npc-drafts/melee/melee-sim.ts), where they were tried.

/** What a swing is: what your hands do with nothing in them, or what the item you hold does. */
export const MeleeMove = { SHOVE: 'shove', KICK: 'kick', SHOVEL: 'shovel' } as const;
export type MeleeMove = (typeof MeleeMove)[keyof typeof MeleeMove];

export interface MeleeMoveSpec {
  /** how long the swing takes, from the start to when you can swing again (s) */
  readonly swingS: number;
  /** how far into it the hit lands (a share of swingS): the wind-up before, the follow-through after */
  readonly hitAt: number;
  /** how far in front of you it reaches (m, from your middle to theirs) */
  readonly reachM: number;
  /** how wide (rad, the whole arc, centred on where you face) */
  readonly arcRad: number;
  /** the push it gives whoever it hits (m/s); under the ragdoll's HIT_MIN_MS, only a stagger */
  readonly pushMs: number;
  /**
   * the health it takes off a fighter it lands on, the arena's Halmgubbar (HP, of their 100 at Normal): its own number,
   * not its push's, which is a throw's speed and would floor one at a blow
   */
  readonly hp: number;
}

export const MELEE_MOVES: Readonly<Record<MeleeMove, MeleeMoveSpec>> = {
  // a jab of both hands: a flinch and a step back; a second in a row knocks them over (SHOVE_AGAIN_S)
  [MeleeMove.SHOVE]: { swingS: 0.3, hitAt: 0.45, reachM: 1.3, arcRad: (110 * Math.PI) / 180, pushMs: 3.2, hp: 8 },
  // reaches a little further and knocks them over
  [MeleeMove.KICK]: { swingS: 0.45, hitAt: 0.5, reachM: 1.5, arcRad: (90 * Math.PI) / 180, pushMs: 7.5, hp: 20 },
  // the sandbox's club: the longest reach, and a throw; three blows down a Halmgubbe at Normal
  [MeleeMove.SHOVEL]: { swingS: 0.5, hitAt: 0.5, reachM: 2.1, arcRad: (120 * Math.PI) / 180, pushMs: 10, hp: 35 },
};

/** a second shove on the same person within this long (s) knocks them over */
export const SHOVE_AGAIN_S = 1.5;
/** the push of a second shove (m/s): just over the ragdoll's HIT_MIN_MS, so they go over without flying */
export const SHOVE_OVER_MS = 4.6;

/**
 * how far above or below your feet theirs may be (m) for a swing to reach them (#2250): a hop's top (about 0.85 m)
 * still lands, a car's roof (about 1.4 m), a house's or a high jump doesn't
 */
export const MELEE_REACH_UP_M = 1;

/** What a swing needs from the world to tell whom you could touch (#2250). */
export interface SwingReach<P> {
  /** your feet's height (m, the terrain's heights) */
  readonly y: number;
  /** theirs */
  feetY(p: P): number;
  /** whether something you'd walk into stands between (ax, az) and (bx, bz): a wall, a fence, a tree */
  blocked(ax: number, az: number, bx: number, bz: number): boolean;
}

/**
 * Of `people`, the one a swing from (x, z) facing `h` (rad, a heading: it faces (sin h, −cos h)) finds: the nearest
 * still standing within reach and inside the arc, and, given `reach`, within MELEE_REACH_UP_M of your height with
 * nothing in the way. Null when no one is.
 */
export function swingTarget<P extends { readonly x: number; readonly z: number; readonly down?: boolean }>(
  people: readonly P[],
  x: number,
  z: number,
  h: number,
  move: MeleeMoveSpec,
  reach?: SwingReach<P>,
): P | null {
  const fx = Math.sin(h),
    fz = -Math.cos(h),
    cosHalf = Math.cos(move.arcRad / 2);
  let best: P | null = null,
    bestD = move.reachM;
  for (const p of people) {
    if (p.down) continue;
    const dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz);
    if (d > bestD) continue;
    // right on top of you counts as in front
    if (d > 1e-6 && (dx * fx + dz * fz) / d < cosHalf) continue;
    if (reach && (Math.abs(reach.feetY(p) - reach.y) > MELEE_REACH_UP_M || reach.blocked(x, z, p.x, p.z))) continue;
    best = p;
    bestD = d;
  }
  return best;
}

/** the probes' radius (m): they stand at most twice this apart, so whatever crosses the line touches one */
const PROBE_R_M = 0.05;
const _probe = { x: 0, z: 0 };

/**
 * Whether `collide` (BuildingIndex.collide's shape: true when the circle touches something) finds anything on the line
 * from (ax, az) to (bx, bz), short of its two ends, where the two people stand. It asks the same collision the player
 * walks against, so a swing is stopped by what would stop you: houses, solids such as a yard's fence, and barriers.
 */
export function walledOff(
  collide: (o: { x: number; z: number }, r: number) => boolean,
  ax: number,
  az: number,
  bx: number,
  bz: number,
) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (2 * PROBE_R_M));
  for (let i = 1; i < n; i++) {
    _probe.x = ax + ((bx - ax) * i) / n;
    _probe.z = az + ((bz - az) * i) / n;
    if (collide(_probe, PROBE_R_M)) return true;
  }
  return false;
}
