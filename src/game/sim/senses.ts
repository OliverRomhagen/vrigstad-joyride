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

/**
 * Whether nothing blocks the line from (ax, ay, az) to (bx, by, bz) (m, y up): the physics world's ray, passed in by
 * page code (`physicsClearLine` in police-sight.ts).
 */
export type ClearLine = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => boolean;

/** How lit a spot is, clamped to 0..1: a light that isn't a number counts as dark (NaN would make every range NaN). */
export const litShare = (light: number): number => (light > 0 ? Math.min(light, 1) : 0);

/** How far a kind sees at `light` (0 dark … 1 day) (m): from `nearSenseM` in the dark to `sightM` by day. */
export const sightRangeM = (spec: Readonly<SenseSpec>, light: number): number =>
  spec.nearSenseM + (spec.sightM - spec.nearSenseM) * litShare(light);

/**
 * Where a viewer looks from. `y` is its eye's real height (m): the ground or floor under it plus its eye height, a roof
 * or a window included. `h` is where it looks (rad, 0 is north, −z; π/2 east), as a car's heading. The ray starts
 * `clearM` out towards the target, past the viewer's own body: a person's capsule, a police car's bonnet.
 */
export interface Eye {
  x: number;
  y: number;
  z: number;
  h: number;
  clearM: number;
}

export const newEye = (): Eye => ({ x: 0, y: 0, z: 0, h: 0, clearM: 0 });

/** How a target stands, which sets the points it is looked at in (`SIGHT_POINTS`). */
export const SightPose = { STANDING: 'standing', IN_CAR: 'in-car' } as const;
export type SightPose = (typeof SightPose)[keyof typeof SightPose];

/** What is looked at: where it stands, the height of what it stands on (m: the ground, a roof, a car's top) and how. */
export interface SightTarget {
  x: number;
  z: number;
  baseY: number;
  pose: SightPose;
}

export const newSightTarget = (): SightTarget => ({ x: 0, z: 0, baseY: 0, pose: SightPose.STANDING });

/** One point a target is looked at: its height above the target's base (m), and how much of the target it stands for. */
interface SightPoint {
  heightM: number;
  share: number;
}

/**
 * The points each pose is looked at, lowest first: a clear line to one means everything above it shows too, as nothing
 * hides a head and leaves the chest below it bare. A standing person's chest and head; someone in a car, the car's
 * cabin. First guesses, for systems-designer.
 */
const SIGHT_POINTS: Readonly<Record<SightPose, readonly SightPoint[]>> = {
  [SightPose.STANDING]: [
    { heightM: 1.1, share: 0.6 },
    { heightM: 1.6, share: 0.4 },
  ],
  [SightPose.IN_CAR]: [{ heightM: 1.2, share: 1 }],
};

/**
 * From this much of a target in view, it is plainly seen: a standing person's chest. A head alone over a hedge draws a
 * look, nothing more (docs/plans/senses.md, decided).
 */
export const PLAINLY_SEEN_SHARE = 0.6;

/**
 * How much of `target` the viewer at `eye` sees, 0 (nothing) to 1 (all of it). `light` is how lit the target's spot is,
 * 0 (dark) to 1 (day), from the light query (#1723): sight shrinks with it down to `nearSenseM`, and a light that isn't
 * a number counts as dark. It has no default, so a caller can't get day sight at night by forgetting it, and
 * `clearLine` has none either, so it can't see through walls by forgetting that. The cheap checks run first, distance
 * and then the angle, so `clearLine` (the costly ray) is only cast for what passed both, and then once for each of the
 * pose's points, lowest first, until one is clear: one ray for a target in the open, two for one behind a hedge.
 */
export function visibleShare(
  eye: Readonly<Eye>,
  spec: Readonly<SenseSpec>,
  target: Readonly<SightTarget>,
  light: number,
  clearLine: ClearLine,
): number {
  const dx = target.x - eye.x,
    dz = target.z - eye.z,
    d2 = dx * dx + dz * dz,
    near = spec.nearSenseM;
  if (d2 > near * near) {
    const rangeM = sightRangeM(spec, light);
    if (d2 > rangeM * rangeM) return 0;
    // in the field of view: the target's direction is within the half angle of the forward vector
    const ahead = dx * Math.sin(eye.h) - dz * Math.cos(eye.h);
    if (ahead < Math.sqrt(d2) * Math.cos(spec.sightHalfAngleRad)) return 0;
  }
  const d = Math.sqrt(d2);
  if (d <= eye.clearM) return 1; // nearer than the viewer's own body reaches: touching it
  const out = eye.clearM / d, // how far along the line the ray starts
    sx = eye.x + dx * out,
    sz = eye.z + dz * out,
    points = SIGHT_POINTS[target.pose];
  let share = 1;
  for (const p of points) {
    const by = target.baseY + p.heightM;
    if (clearLine(sx, eye.y + (by - eye.y) * out, sz, target.x, by, target.z)) return share;
    share -= p.share;
  }
  return 0;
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
