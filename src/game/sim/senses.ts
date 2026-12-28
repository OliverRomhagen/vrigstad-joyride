// Shared NPC senses (#1120, docs/plans/npc-behaviour.md, "Senses"): sight, hearing and a remembered last position, as
// plain functions any kind of NPC can call. The brain (#1118) will call them once it lands; until then a module calls
// them itself (the police in the night heist, #1722). Plain data, metres, radians and seconds; nothing here allocates
// after it is built.

/** The kinds of NPC that sense, each with its own numbers in `SENSES`. */
export const SenseKind = {
  PEDESTRIAN: 'pedestrian',
  CAT: 'cat',
  YARD_DOG: 'yard-dog',
  POLICE: 'police',
} as const;
export type SenseKind = (typeof SenseKind)[keyof typeof SenseKind];

/** How one kind of NPC senses. */
export interface SenseSpec {
  /** how far it sees in full daylight (m) */
  sightM: number;
  /** half its field of view (rad), either side of where it looks */
  sightHalfAngleRad: number;
  /** within this it senses you whatever the angle and the light (m), if the line is clear */
  nearSenseM: number;
  /** a noise is heard within this times its own radius */
  hearScale: number;
  /** how long it keeps the last known position after losing you (s) */
  memoryS: number;
}

// First guesses from the plan's table, for systems-designer to own. The police's memory is today's EVADE_S.
export const SENSES: Readonly<Record<SenseKind, Readonly<SenseSpec>>> = {
  [SenseKind.PEDESTRIAN]: { sightM: 35, sightHalfAngleRad: 1.2, nearSenseM: 8, hearScale: 1, memoryS: 10 },
  [SenseKind.CAT]: { sightM: 12, sightHalfAngleRad: 1.6, nearSenseM: 5, hearScale: 1.5, memoryS: 3 },
  [SenseKind.YARD_DOG]: { sightM: 40, sightHalfAngleRad: 1.6, nearSenseM: 10, hearScale: 2, memoryS: 30 },
  [SenseKind.POLICE]: { sightM: 120, sightHalfAngleRad: 0.9, nearSenseM: 15, hearScale: 1, memoryS: 18 },
};

/** Whether nothing blocks the line from (ax, az) to (bx, bz): the physics world's ray, passed in by page code. */
export type ClearLine = (ax: number, az: number, bx: number, bz: number) => boolean;

/** How lit a spot is, clamped to 0..1: a light that isn't a number counts as dark (NaN would make every range NaN). */
export const litShare = (light: number): number => (light > 0 ? Math.min(light, 1) : 0);

/** How far a kind sees at `light` (0 dark … 1 day) (m): from `nearSenseM` in the dark to `sightM` by day. */
export const sightRangeM = (spec: Readonly<SenseSpec>, light: number): number =>
  spec.nearSenseM + (spec.sightM - spec.nearSenseM) * litShare(light);

/**
 * Whether `viewer` sees `target`. `viewer.h` is where it looks (rad, 0 is north, −z; π/2 east), as a car's heading.
 * `light` is how lit the target's spot is, 0 (dark) to 1 (day), from the light query (#1723): sight shrinks with it down to
 * `nearSenseM`, and a light that isn't a number counts as dark. It has no default, so a caller can't get day sight at
 * night by forgetting it, and `clearLine` has none either, so
 * it can't see through walls by forgetting that. The cheap checks run first, distance and then the angle, so `clearLine`
 * (the costly ray) is only cast for what passed both.
 */
export function sees(
  viewer: { x: number; z: number; h: number },
  spec: Readonly<SenseSpec>,
  target: { x: number; z: number },
  light: number,
  clearLine: ClearLine,
): boolean {
  const dx = target.x - viewer.x,
    dz = target.z - viewer.z,
    d2 = dx * dx + dz * dz,
    near = spec.nearSenseM;
  if (d2 > near * near) {
    const rangeM = sightRangeM(spec, light);
    if (d2 > rangeM * rangeM) return false;
    // in the field of view: the target's direction is within the half angle of the forward vector
    const ahead = dx * Math.sin(viewer.h) - dz * Math.cos(viewer.h);
    if (ahead < Math.sqrt(d2) * Math.cos(spec.sightHalfAngleRad)) return false;
  }
  return clearLine(viewer.x, viewer.z, target.x, target.z);
}

/**
 * One player's view, the other way round from `sees`: what they can see of the world, for an NPC that acts only while
 * nobody is looking at it (Draugr's disguise, #2443). Where their camera is, where it looks (rad, as `sees`'s `h`) and
 * half the width of what it shows (rad), across the screen: wider than the height's half on a wide screen.
 */
export interface PlayerView {
  x: number;
  z: number;
  h: number;
  halfFovRad: number;
}

/**
 * How much wider than the screen a player's view counts (rad), either side: a miss errs towards the NPC waiting, never
 * towards it changing at the screen's edge, and it covers a camera that turned a little since the last check.
 */
export const VIEW_MARGIN_RAD = 0.15;

/**
 * Whether any of `views` can see `target`: inside their view, widened by `VIEW_MARGIN_RAD`, within `rangeM`, and with
 * the line from the camera clear. Not whether it is drawn on screen, which only the renderer knows and the rules can't
 * ask (AGENTS.md, rule 2). The cheap checks first, as in `sees`, so `clearLine` is cast only for a view that passed them.
 * `targetRadiusM` is how far the target reaches out from its middle (m), such as a tree's crown: the view widens by the
 * angle it takes up, so a target whose middle is just off screen counts as seen while its edge is still on it.
 */
export function seenByAny(
  views: readonly Readonly<PlayerView>[],
  target: { x: number; z: number },
  rangeM: number,
  clearLine: ClearLine,
  targetRadiusM = 0,
): boolean {
  for (const v of views) {
    const dx = target.x - v.x,
      dz = target.z - v.z,
      d2 = dx * dx + dz * dz;
    if (d2 > rangeM * rangeM) continue;
    const d = Math.sqrt(d2),
      ahead = dx * Math.sin(v.h) - dz * Math.cos(v.h),
      // the angle the target's half width takes up, seen from the camera; all round when the camera is within it
      wideRad = d <= targetRadiusM ? Math.PI : Math.asin(targetRadiusM / d);
    if (ahead < d * Math.cos(Math.min(Math.PI, v.halfFovRad + VIEW_MARGIN_RAD + wideRad))) continue;
    if (clearLine(v.x, v.z, target.x, target.z)) return true;
  }
  return false;
}

/** What makes a noise. Each has a first-guess radius in `NOISE_RADIUS_M`. */
export const NoiseKind = {
  SPRINT: 'sprint',
  LANDING: 'landing',
  GLASS: 'glass',
  SHOT: 'shot',
  CRASH: 'crash',
  HORN: 'horn',
  SIREN: 'siren',
} as const;
export type NoiseKind = (typeof NoiseKind)[keyof typeof NoiseKind];

// How far each is heard by a kind whose hearScale is 1 (m). First guesses, for systems-designer to own.
export const NOISE_RADIUS_M: Readonly<Record<NoiseKind, number>> = {
  [NoiseKind.SPRINT]: 10,
  [NoiseKind.LANDING]: 8,
  [NoiseKind.GLASS]: 25,
  [NoiseKind.SHOT]: 60,
  [NoiseKind.CRASH]: 40,
  [NoiseKind.HORN]: 40,
  [NoiseKind.SIREN]: 80,
};

export const NOISES_MAX = 8; // raised in one step; a ninth overwrites the quietest, so a burst of footsteps can't push out a shot

/**
 * Who made a noise, so a listener can leave out its own (a police car its siren, a dog its bark). The game has no entity
 * ids yet: an NPC or a car passes a number of its own, from 1 up, unique among whoever raises noises; the player is
 * `PLAYER`. `NONE` is never a source: a listener that makes no noise passes it to hear everything.
 */
export const NoiseSource = { NONE: -1, PLAYER: 0 } as const;

/** One noise raised this step. */
export interface Noise {
  x: number;
  z: number;
  radiusM: number;
  kind: NoiseKind;
  /** who made it (`NoiseSource`) */
  sourceId: number;
}

/** The noise an NPC heard best: `marginM` is how far inside the noise's (scaled) radius it stands. */
export interface HeardNoise extends Noise {
  marginM: number;
}

export const newHeardNoise = (): HeardNoise => ({
  x: 0,
  z: 0,
  radiusM: 0,
  kind: NoiseKind.SPRINT,
  sourceId: NoiseSource.NONE,
  marginM: 0,
});

/**
 * The noises raised this step, in `NOISES_MAX` reused slots. Whoever makes a noise raises it; each NPC that
 * thinks reads the buffer, never the world; the step clears it at its end. When the event bus (#367) arrives, its
 * events feed `raise`.
 */
export class Noises {
  private readonly slots: Noise[] = Array.from({ length: NOISES_MAX }, () => ({
    x: 0,
    z: 0,
    radiusM: 0,
    kind: NoiseKind.SPRINT,
    sourceId: NoiseSource.NONE,
  }));
  // When each slot was raised, counted in raises since the last clear: the tie-break when the buffer is full.
  private readonly raisedAtBySlot: number[] = new Array(NOISES_MAX).fill(0);
  private raised = 0;
  private filled = 0;

  /** How many noises are in the buffer. */
  get count(): number {
    return this.filled;
  }

  /**
   * Raise a noise made by `sourceId` (`NoiseSource`) at (x, z), heard within `radiusM` (usually `NOISE_RADIUS_M[kind]`).
   * When the buffer is full, it
   * overwrites the quietest noise (the smallest radius, the oldest of those), or is dropped if it is quieter still.
   */
  raise(x: number, z: number, radiusM: number, kind: NoiseKind, sourceId: number): void {
    let i = this.filled;
    if (i < NOISES_MAX) this.filled++;
    else {
      i = 0;
      for (let k = 1; k < NOISES_MAX; k++) {
        const r = this.slots[k].radiusM,
          ri = this.slots[i].radiusM;
        if (r < ri || (r === ri && this.raisedAtBySlot[k] < this.raisedAtBySlot[i])) i = k;
      }
      if (radiusM < this.slots[i].radiusM) return;
    }
    const slot = this.slots[i];
    slot.x = x;
    slot.z = z;
    slot.radiusM = radiusM;
    slot.kind = kind;
    slot.sourceId = sourceId;
    this.raisedAtBySlot[i] = this.raised++;
  }

  clear(): void {
    this.raised = 0;
    this.filled = 0;
  }

  /**
   * Whether a listener at (x, z) hears any noise, each heard within its radius times `hearScale`, leaving out those made
   * by `ignoreId` (its own; `NoiseSource.NONE` to hear all). The clearest, the one it stands furthest inside the radius
   * of, is written into `out`: not the loudest, so a sprint 2 m away (8 m inside) beats a siren 75 m away (5 m inside),
   * as the near one is the surer lead. When none is heard, `out` is left as it was.
   */
  clearestHeard(x: number, z: number, hearScale: number, ignoreId: number, out: HeardNoise): boolean {
    let heard = false;
    for (let i = 0; i < this.filled; i++) {
      const n = this.slots[i];
      if (n.sourceId === ignoreId) continue;
      const reachM = n.radiusM * hearScale,
        dx = n.x - x,
        dz = n.z - z,
        d2 = dx * dx + dz * dz;
      if (d2 > reachM * reachM) continue;
      const marginM = reachM - Math.sqrt(d2);
      if (heard && marginM <= out.marginM) continue;
      heard = true;
      out.x = n.x;
      out.z = n.z;
      out.radiusM = n.radiusM;
      out.kind = n.kind;
      out.sourceId = n.sourceId;
      out.marginM = marginM;
    }
    return heard;
  }
}

/** Where an NPC last sensed you, and how long ago (s). Plain data on the NPC. */
export interface SenseMemory {
  known: boolean;
  x: number;
  z: number;
  sinceS: number;
}

export const newSenseMemory = (): SenseMemory => ({ known: false, x: 0, z: 0, sinceS: 0 });

/** Sensed you at (x, z) just now. */
export function remember(mem: SenseMemory, x: number, z: number): void {
  mem.known = true;
  mem.x = x;
  mem.z = z;
  mem.sinceS = 0;
}

/**
 * Run the memory down by `dt` (s): past the kind's `memoryS` the last known position is forgotten. Called once a step,
 * after the senses: a `remember` in the same step leaves `sinceS` at `dt`, the time since that step began.
 */
export function stepMemory(mem: SenseMemory, dt: number, spec: Readonly<SenseSpec>): void {
  if (!mem.known) return;
  mem.sinceS += dt;
  if (mem.sinceS > spec.memoryS) mem.known = false;
}
