// Shared NPC senses (#1120, docs/plans/npc-behaviour.md, "Senses"): sight, hearing and a remembered last position, as
// plain functions any kind of NPC can call. The brain (#1118) will call them once it lands; until then a module calls
// them itself (the police in the night heist, #1722). Plain data, metres, radians and seconds; nothing here allocates
// after it is built.

import { EVADE_S } from './evade';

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
  /** its eyes over what it stands on (m): a person's, a cat's, a police car's driver's over its wheels */
  eyeHeightM: number;
  /** its line of sight starts this far out, past its own body (m): a person's capsule, a police car's bonnet */
  clearM: number;
}

// First guesses from the plan's table, for systems-designer to own. The police keep where they last saw you for as long
// as it takes to lose them (EVADE_S).
export const SENSES: Readonly<Record<SenseKind, Readonly<SenseSpec>>> = {
  [SenseKind.PEDESTRIAN]: {
    sightM: 35,
    sightHalfAngleRad: 1.2,
    nearSenseM: 8,
    hearScale: 1,
    memoryS: 10,
    eyeHeightM: 1.6,
    clearM: 0.4, // past PERSON_RADIUS_M's capsule (car-body.ts)
  },
  [SenseKind.CAT]: {
    sightM: 12,
    sightHalfAngleRad: 1.6,
    nearSenseM: 5,
    hearScale: 1.5,
    memoryS: 3,
    eyeHeightM: 0.25,
    clearM: 0.2,
  },
  [SenseKind.YARD_DOG]: {
    sightM: 40,
    sightHalfAngleRad: 1.6,
    nearSenseM: 10,
    hearScale: 2,
    memoryS: 30,
    eyeHeightM: 0.5,
    clearM: 0.4,
  },
  [SenseKind.POLICE]: {
    sightM: 120,
    sightHalfAngleRad: 0.9,
    nearSenseM: 15,
    hearScale: 1,
    memoryS: EVADE_S,
    eyeHeightM: 1.3,
    clearM: 3, // half an xc70's length, rounded up
  },
};

/**
 * Whether nothing blocks the line from (ax, ay, az) to (bx, by, bz) (m, y up): the physics world's ray, passed in by
 * page code (`physicsClearLine` in police-sight.ts). A line of no length asks only whether the target can be seen at all
 * (no ray: clear), which a stand-in such as the heist's inside-a-safehouse can still refuse.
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

/** Writes into `out` the eye of a `spec` kind at (x, z), facing `h`, standing on what is `baseY` high (m). */
export function fillEye(out: Eye, spec: Readonly<SenseSpec>, x: number, z: number, h: number, baseY: number): Eye {
  out.x = x;
  out.y = baseY + spec.eyeHeightM;
  out.z = z;
  out.h = h;
  out.clearM = spec.clearM;
  return out;
}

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
  if (d <= eye.clearM) {
    // nearer than the viewer's own body reaches, touching it: no ray to cast, but a hidden target stays hidden. So a
    // wall between a viewer and someone this near hides nothing (a police car's 3 m, a person's 0.4 m): a ray from the
    // eye would start inside the viewer's own body or car, which the cast meets first
    const by = target.baseY + SIGHT_POINTS[target.pose][0]!.heightM;
    return clearLine(target.x, by, target.z, target.x, by, target.z) ? 1 : 0;
  }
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

/**
 * One player's view, the other way round from `visibleShare`: what they can see of the world, for an NPC that acts
 * only while nobody is looking at it (Draugr's disguise, #2443). Where their camera is (`y` its real height, m, up on a
 * roof too), where it looks (rad, as an `Eye`'s `h`) and half the width of what it shows (rad), across the screen:
 * wider than the height's half on a wide screen.
 */
export interface PlayerView {
  x: number;
  y: number;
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
 * The line from a camera starts this far out towards the target (m): a third-person camera doesn't pull in for walls,
 * so it can stand inside a hedge, a wall or a parked car while it draws the view out through it, and a line cast from
 * inside one is blocked at once. Missing a blocker this near a camera errs towards seen, the NPC waiting.
 */
export const VIEW_START_M = 3;

/**
 * Whether any of `views` can see `target`: inside their view, widened by `VIEW_MARGIN_RAD`, within `rangeM`, and with
 * the line from the camera to (target.x, target.y, target.z) clear (`y` the line's end, m, as an `Eye`'s). Not whether
 * it is drawn on screen, which only the renderer knows and the rules can't ask (AGENTS.md, rule 2). The cheap checks
 * first, as in `visibleShare`, so `clearLine` is cast only for a view that passed them. The line starts `VIEW_START_M`
 * out from the camera; a target nearer than that counts as seen.
 * `targetRadiusM` is how far the target reaches out from its middle (m), such as a tree's crown: the view widens by the
 * angle it takes up, so a target whose middle is just off screen counts as seen while its edge is still on it.
 */
export function seenByAny(
  views: readonly Readonly<PlayerView>[],
  target: { x: number; y: number; z: number },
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
    const dy = target.y - v.y,
      len = Math.hypot(dx, dy, dz);
    if (len <= VIEW_START_M) return true;
    const out = VIEW_START_M / len;
    if (clearLine(v.x + dx * out, v.y + dy * out, v.z + dz * out, target.x, target.y, target.z)) return true;
  }
  return false;
}

/** What makes a noise. Each has a first-guess radius in `NOISE_RADIUS_M`. */
export const NoiseKind = {
  SPRINT: 'sprint',
  LANDING: 'landing',
  GLASS: 'glass',
  SHOT: 'shot',
  QUIET_SHOT: 'quiet-shot',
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
  [NoiseKind.QUIET_SHOT]: 15, // a suppressed gun's: a quarter of a shot's
  [NoiseKind.CRASH]: 40,
  [NoiseKind.HORN]: 40,
  [NoiseKind.SIREN]: 80,
};

/** how many noises are kept at once; past that, a new one overwrites the quietest, so a burst of footsteps can't push out a shot */
export const NOISES_MAX = 32;
/**
 * how long a noise lasts (s): the longest an NPC goes between thoughts (2 Hz, far from the player), so one that thinks
 * less often than every step still hears what was raised between its thoughts
 */
export const NOISE_HOLD_S = 0.5;
/**
 * a noise raised by the same source, of the same kind, this near a live one is that noise going on (m): a held horn,
 * a minigun's burst, a run of sprint steps. It moves and lasts on, and is news again once a hold (NOISE_HOLD_S), not
 * at every raise: a listener hears it anew once per hold
 */
const NOISE_SAME_M = 6;
/** each house between a noise and a listener cuts how far it is heard to this share … */
const MUFFLE_PER_HOUSE = 0.5;
/** … but never below this share of the open reach: sound bends round a corner, so two houses or ten muffle alike */
export const MUFFLE_FLOOR = 0.3;
// houses past this many muffle no more (MUFFLE_PER_HOUSE^2 = 0.25 is under the floor), so the count stops there
const MUFFLE_HOUSES_MAX = 2;
/**
 * how many house counts (`Muffle`) all listeners together make in one step (docs/plans/senses.md, "Cost"): past it, a
 * noise is counted as behind every house that muffles (MUFFLE_HOUSES_MAX), so a crowd of listeners can't stall a step.
 * Erring that way only costs a listener a noise now and then; heard as in the open, a police car that judges a noise
 * once would hear you through the house you hid behind. Far over what the
 * police and the debug view ask for today
 */
export const MUFFLE_TESTS_MAX = 64;

/**
 * Who made a noise, so a listener can leave out its own (a police car its siren, a dog its bark). The game has no entity
 * ids yet: an NPC or a car passes a number of its own, from 1 up, unique among whoever raises noises; the player is
 * `PLAYER`. `NONE` is never a source: a listener that makes no noise passes it to hear everything.
 */
export const NoiseSource = { NONE: -1, PLAYER: 0 } as const;

/** One noise, live for `NOISE_HOLD_S` after it was last raised. */
export interface Noise {
  x: number;
  z: number;
  radiusM: number;
  kind: NoiseKind;
  /** who made it (`NoiseSource`) */
  sourceId: number;
  /** a number no earlier noise has, from 1 up: a listener that heard up to it hears only later ones as new */
  serial: number;
  /** the buffer's time when it was last raised (s) */
  raisedAtS: number;
  /** the buffer's time when it got its serial (s): one that goes on gets a new one every `NOISE_HOLD_S` */
  serialAtS: number;
}

/** The noise an NPC heard best: `marginM` is how far inside the noise's (scaled, muffled) reach it stands. */
export interface HeardNoise extends Noise {
  marginM: number;
  /** how many houses stood between, up to two (`MUFFLE_PER_HOUSE`) */
  houses: number;
}

const newNoise = (): Noise => ({
  x: 0,
  z: 0,
  radiusM: 0,
  kind: NoiseKind.SPRINT,
  sourceId: NoiseSource.NONE,
  serial: 0,
  raisedAtS: 0,
  serialAtS: 0,
});

export const newHeardNoise = (): HeardNoise => ({ ...newNoise(), marginM: 0, houses: 0 });

/** What muffles sound: how many houses stand between two spots (BuildingIndex.crossings). */
export type Muffle = (ax: number, az: number, bx: number, bz: number, max: number) => number;

/**
 * The noises of the last `NOISE_HOLD_S`, in `NOISES_MAX` reused slots. Whoever makes a noise raises it, and keeps
 * raising it while it goes on; each NPC that thinks reads the buffer, never the world; `step` lets old ones go. With
 * `muffle`, a house between a noise and a listener cuts how far it carries. When the event bus (#367) arrives, its
 * events feed `raise`.
 */
export class Noises {
  private readonly slots: Noise[] = Array.from({ length: NOISES_MAX }, newNoise);
  private filled = 0;
  private nowS = 0;
  private lastSerial = 0;
  private mufflesLeft = MUFFLE_TESTS_MAX;

  constructor(private readonly muffle: Muffle | null = null) {}

  /** How many noises are live. */
  get count(): number {
    return this.filled;
  }

  /** The newest noise's serial, 0 before any: a listener that read the buffer has heard up to it. */
  get newestSerial(): number {
    return this.lastSerial;
  }

  /** The live noise at `i`, 0 … count − 1, in no set order: for drawing them (the debug view). */
  // called through SenseDebugDeps' Pick<Noises, …> (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  at(i: number): Readonly<Noise> {
    return this.slots[i]!;
  }

  /** The buffer's time (s), for how old a noise is. */
  // called through SenseDebugDeps' Pick<Noises, …> (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  get timeS(): number {
    return this.nowS;
  }

  /**
   * Raise a noise made by `sourceId` (`NoiseSource`) at (x, z), heard within `radiusM` (usually `NOISE_RADIUS_M[kind]`).
   * The same source's live noise of the same kind within `NOISE_SAME_M` goes on instead: it moves here, takes the
   * larger radius and lasts on, under its old serial until it has gone on `NOISE_HOLD_S`, then under a new one. When
   * the buffer is full, a new noise overwrites the quietest (the smallest radius, the oldest of those), or is dropped
   * if it is quieter still.
   */
  raise(x: number, z: number, radiusM: number, kind: NoiseKind, sourceId: number): void {
    for (let k = 0; k < this.filled; k++) {
      const n = this.slots[k]!;
      if (n.kind !== kind || n.sourceId !== sourceId) continue;
      const dx = n.x - x,
        dz = n.z - z;
      if (dx * dx + dz * dz > NOISE_SAME_M * NOISE_SAME_M) continue;
      n.x = x;
      n.z = z;
      n.radiusM = Math.max(n.radiusM, radiusM);
      n.raisedAtS = this.nowS;
      // a run or a horn held down is news again every hold: a listener that came into earshot since hears it, as one
      // that marked everything up to the newest serial as heard would not
      if (this.nowS - n.serialAtS >= NOISE_HOLD_S) {
        n.serial = ++this.lastSerial;
        n.serialAtS = this.nowS;
      }
      return;
    }
    let i = this.filled;
    if (i < NOISES_MAX) this.filled++;
    else {
      i = 0;
      for (let k = 1; k < NOISES_MAX; k++) {
        const a = this.slots[k]!,
          b = this.slots[i]!;
        if (a.radiusM < b.radiusM || (a.radiusM === b.radiusM && a.serial < b.serial)) i = k;
      }
      if (radiusM < this.slots[i]!.radiusM) return;
    }
    const slot = this.slots[i]!;
    slot.x = x;
    slot.z = z;
    slot.radiusM = radiusM;
    slot.kind = kind;
    slot.sourceId = sourceId;
    slot.serial = ++this.lastSerial;
    slot.raisedAtS = slot.serialAtS = this.nowS;
  }

  /** Moves the buffer's time on by `dt` (s), once a step, and lets go of noises older than `NOISE_HOLD_S`. */
  step(dt: number): void {
    this.nowS += dt;
    this.mufflesLeft = MUFFLE_TESTS_MAX;
    for (let i = 0; i < this.filled; ) {
      if (this.nowS - this.slots[i]!.raisedAtS <= NOISE_HOLD_S) {
        i++;
        continue;
      }
      // swap the last live one into its slot, keeping the objects
      const last = --this.filled,
        gone = this.slots[i]!;
      this.slots[i] = this.slots[last]!;
      this.slots[last] = gone;
    }
  }

  /** Lets go of every noise at once, as after a jump across the village. */
  clear(): void {
    this.filled = 0;
  }

  /**
   * Whether a listener at (x, z) hears a live noise newer than serial `after` (0 for all of them; `newestSerial` from
   * the last read for only what is new since), each heard within its radius times `hearScale`, cut by each house
   * between (`MUFFLE_PER_HOUSE`, never below `MUFFLE_FLOOR`), leaving out those made by `ignoreId` (its own;
   * `NoiseSource.NONE` to hear all). The clearest, the one it stands furthest inside the reach of, is written into
   * `out`: not the loudest, so a sprint 2 m away (8 m inside) beats a siren 75 m away (5 m inside), as the near one is
   * the surer lead. When none is heard, `out` is left as it was. Houses are counted only for a noise within its open
   * reach, so the cost stays with the noises near enough to matter, and at most `MUFFLE_TESTS_MAX` times a step.
   */
  clearestHeard(x: number, z: number, hearScale: number, ignoreId: number, out: HeardNoise, after = 0): boolean {
    let heard = false;
    for (let i = 0; i < this.filled; i++) {
      const n = this.slots[i]!;
      if (n.sourceId === ignoreId || n.serial <= after) continue;
      const openM = n.radiusM * hearScale,
        dx = n.x - x,
        dz = n.z - z,
        d2 = dx * dx + dz * dz;
      if (d2 > openM * openM) continue;
      const d = Math.sqrt(d2),
        houses = !this.muffle
          ? 0
          : this.mufflesLeft-- > 0
            ? this.muffle(x, z, n.x, n.z, MUFFLE_HOUSES_MAX)
            : MUFFLE_HOUSES_MAX,
        marginM = muffledReachM(openM, houses) - d;
      if (marginM < 0 || (heard && marginM <= out.marginM)) continue;
      heard = true;
      out.x = n.x;
      out.z = n.z;
      out.radiusM = n.radiusM;
      out.kind = n.kind;
      out.sourceId = n.sourceId;
      out.serial = n.serial;
      out.raisedAtS = n.raisedAtS;
      out.serialAtS = n.serialAtS;
      out.marginM = marginM;
      out.houses = houses;
    }
    return heard;
  }
}

/** How far a noise heard within `openM` in the open carries past `houses` houses (m). */
export const muffledReachM = (openM: number, houses: number): number =>
  openM * Math.max(MUFFLE_FLOOR, MUFFLE_PER_HOUSE ** houses);

/** How an NPC came to know where you are. */
export const Sensed = { SIGHT: 'sight', HEARING: 'hearing' } as const;
export type Sensed = (typeof Sensed)[keyof typeof Sensed];

/** Where an NPC last sensed you, how (seen or only heard) and how long ago (s). Plain data on the NPC. */
export interface SenseMemory {
  known: boolean;
  x: number;
  z: number;
  via: Sensed;
  sinceS: number;
}

export const newSenseMemory = (): SenseMemory => ({ known: false, x: 0, z: 0, via: Sensed.SIGHT, sinceS: 0 });

/** Sensed you at (x, z) just now, by `via`. */
export function remember(mem: SenseMemory, x: number, z: number, via: Sensed): void {
  mem.known = true;
  mem.x = x;
  mem.z = z;
  mem.via = via;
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
