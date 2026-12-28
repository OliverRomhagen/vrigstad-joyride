// What a police car perceives of you (#1124, docs/plans/npc-behaviour.md, ticket 7): instead of always knowing where you
// are, it sees you only where you're lit (the light query, #1723, or its own headlights at night), grows suspicious
// while it does, goes to look where it last saw or heard you, and gives up. Plain data and functions, built on the
// shared senses (senses.ts); the chase (police.ts) and the night heist's patrols (#1722) step it.
//
// Every number here is a first guess, for systems-designer to own.

import type { CarBody } from './car-body';
import { newSegmentHit, type PersonBody, type PhysicsWorld, type SegmentHit } from './physics-world';
import { recognitionK } from './raggar';
import type { SightRays } from './sense-debug';
import {
  type ClearLine,
  type Eye,
  fillEye,
  litShare,
  NoiseSource,
  type Noises,
  newHeardNoise,
  newSenseMemory,
  remember,
  SENSES,
  Sensed,
  SenseKind,
  type SenseMemory,
  type SightTarget,
  sightRangeM,
  stepMemory,
  visibleShare,
} from './senses';

/** What a police car is doing about you. */
export const PoliceMode = {
  /** hasn't noticed you */
  PATROL: 'patrol',
  /** has seen enough of you to watch where you are */
  SUSPICIOUS: 'suspicious',
  /** lost you, or heard something: goes to look at its last known position */
  SEARCH: 'search',
  /** sure it's you: the caller adds a star, and it stays alert */
  ALERT: 'alert',
} as const;
export type PoliceMode = (typeof PoliceMode)[keyof typeof PoliceMode];

// At night the car's own beam lights whoever stands in it, whatever the light query says
/**
 * darkness (lightLevel's, 0 day … 1 full dark) from which it is night: the headlights count as lighting you, and the
 * night heist (#1722) is on
 */
export const NIGHT_DARK = 0.5;
/** how far ahead the beam lights you (m) */
const HEADLIGHT_RANGE_M = 40;
/** half the beam's width, either side of straight ahead (rad) */
const HEADLIGHT_HALF_ANGLE_RAD = 0.3;
/**
 * how lit the beam leaves you (lightAt's, 0 … 1): with the fill's nearness taken over the beam's own reach, a player
 * moving in it gets a star in about 4 s at 30 m and 1.5 s at 8–15 m, the "?" showing first. Safe from 0.4 to 0.8; a
 * first guess, for systems-designer
 */
const HEADLIGHT_LIGHT = 0.6;

/** suspicion gained per second seen in full light, right in front of it; less with the light and the distance (1/s) */
const SUSPICION_FILL_PER_S = 1;
/** a moving player fills suspicion this many times faster than one standing still */
const MOVING_FILL = 1.5;
/** faster than this, the player counts as moving (m/s) */
const MOVING_MS = 0.5;
/** after losing you, suspicion holds this long (s) … */
export const SUSPICION_HOLD_S = 2;
/** … then drains this fast (1/s) */
export const SUSPICION_DRAIN_PER_S = 0.2;
/** from this much suspicion it watches you: SUSPICIOUS */
export const SUSPICIOUS_AT = 0.4;
/** a heard noise adds this much suspicion … */
export const NOISE_SUSPICION = 0.5;
/** … but hearing alone never brings it past this: only being seen gets you a star */
export const HEARD_SUSPICION_MAX = 0.9;
/** how long it searches the last known position before going back to its rounds (s) */
export const SEARCH_S = 12;

/** One police car's perception of you. Plain data, kept per car. */
export interface PoliceEyes {
  mode: PoliceMode;
  /** 0 … 1: at 1 it is sure, and ALERT */
  suspicion: number;
  /** where it last saw you, or the noise it goes to look at */
  mem: SenseMemory;
  /** time left searching (s), in SEARCH */
  searchS: number;
  /** time since it last saw or heard you (s), for the hold before suspicion drains */
  lostS: number;
  /** whether it sees you this step, any of you */
  noticed: boolean;
  /** how much of you it sees this step, 0 … 1 (`visibleShare`): a head over a hedge fills suspicion slower */
  seenShare: number;
  /**
   * the newest noise it has heard of (`Noises.newestSerial` as it last listened): it hears only later ones as new, so
   * a noise going on (a held horn, a run of sprint steps) counts once per `NOISE_HOLD_S`, when `Noises.raise` gives it
   * a new serial, not once a step
   */
  heardUpTo: number;
}

export const newPoliceEyes = (): PoliceEyes => ({
  mode: PoliceMode.PATROL,
  suspicion: 0,
  mem: newSenseMemory(),
  searchS: 0,
  lostS: SUSPICION_HOLD_S,
  noticed: false,
  seenShare: 0,
  heardUpTo: 0,
});

/** What render and the HUD may read of a car's eyes: the "?" fills with `suspicion`, and turns "!" in ALERT. */
export type PoliceMarker = Readonly<Pick<PoliceEyes, 'mode' | 'suspicion'>>;

/** Tells the car where you are, sure it's you: a star was added, and the radio says where. */
export function alertPoliceEyes(eyes: PoliceEyes, x: number, z: number): void {
  eyes.mode = PoliceMode.ALERT;
  eyes.suspicion = 1;
  remember(eyes.mem, x, z, Sensed.SIGHT);
}

/** Whether (x, z) stands in the beam of a car at (car.x, car.z) facing `car.h` (0 north, −z; π/2 east). */
export function inHeadlights(car: { x: number; z: number; h: number }, x: number, z: number): boolean {
  const dx = x - car.x,
    dz = z - car.z,
    d2 = dx * dx + dz * dz;
  if (d2 > HEADLIGHT_RANGE_M * HEADLIGHT_RANGE_M) return false;
  const ahead = dx * Math.sin(car.h) - dz * Math.cos(car.h);
  return ahead >= Math.sqrt(d2) * Math.cos(HEADLIGHT_HALF_ANGLE_RAD);
}

/**
 * Whether the beam of the car at (car.x, car.z) facing `car.h` lights (x, z), which stands in light `playerLight`
 * (lightAt's, 0 … 1) at darkness `dark` (lightLevel's): only at night, and only where nothing lights you more.
 */
const litByBeam = (car: { x: number; z: number; h: number }, x: number, z: number, playerLight: number, dark: number) =>
  playerLight < HEADLIGHT_LIGHT && dark >= NIGHT_DARK && inHeadlights(car, x, z);

/** How lit (x, z) is to the police car `car`, as `stepPoliceEyes` takes it: `playerLight`, or its beam's at night. */
export const policeLightAt = (
  car: { x: number; z: number; h: number },
  x: number,
  z: number,
  playerLight: number,
  dark: number,
) => (litByBeam(car, x, z, playerLight, dark) ? HEADLIGHT_LIGHT : playerLight);

const POLICE = SENSES[SenseKind.POLICE];
const _heard = newHeardNoise(); // stepPoliceEyes runs every step: the noise it hears is written here

/**
 * One step (`dt`, s) of a police car's perception, from its driver's `eye` (`fillPoliceEye`). `player` stands in light
 * `playerLight` (lightAt's, 0 … 1) and moves at `playerSpeed` (m/s); `dark` is lightLevel's, for the headlights. `noises` are the step's noises, if any are raised;
 * `clearLine` the line-of-sight ray, as in `visibleShare`. `raggar` is the Raggarpoäng of the car you drive (0 on foot): a loud
 * car is recognised quicker, so suspicion fills faster (raggar.ts); sight range and the evade rules are as before.
 */
export function stepPoliceEyes(
  eyes: PoliceEyes,
  eye: Readonly<Eye>,
  player: Readonly<SightTarget>,
  playerSpeed: number,
  playerLight: number,
  dark: number,
  dt: number,
  noises: Pick<Noises, 'clearestHeard' | 'newestSerial'> | null,
  clearLine: ClearLine,
  raggar = 0,
): void {
  const car = eye,
    beam = litByBeam(car, player.x, player.z, playerLight, dark),
    light = beam ? HEADLIGHT_LIGHT : playerLight;
  eyes.seenShare = visibleShare(eye, POLICE, player, light, clearLine);
  eyes.noticed = eyes.seenShare > 0;
  if (eyes.noticed) {
    eyes.lostS = 0;
    // the less lit and the further off, the slower it fills: zero at the edge of what it sees in this light, or of
    // the beam's reach for one it lights
    const d = Math.hypot(player.x - car.x, player.z - car.z),
      near = Math.max(0, 1 - d / (beam ? HEADLIGHT_RANGE_M : sightRangeM(POLICE, light))),
      move = playerSpeed > MOVING_MS ? MOVING_FILL : 1;
    eyes.suspicion = Math.min(
      1,
      eyes.suspicion +
        SUSPICION_FILL_PER_S * eyes.seenShare * litShare(light) * near * move * recognitionK(raggar) * dt,
    );
  } else {
    eyes.lostS += dt;
    if (eyes.lostS > SUSPICION_HOLD_S) eyes.suspicion = Math.max(0, eyes.suspicion - SUSPICION_DRAIN_PER_S * dt);
  }

  // the police raise no noise of their own yet (no siren in the buffer), so none is left out
  const heardNew =
    noises?.clearestHeard(car.x, car.z, POLICE.hearScale, NoiseSource.NONE, _heard, eyes.heardUpTo) === true;
  if (noises) eyes.heardUpTo = noises.newestSerial;

  if (eyes.mode === PoliceMode.ALERT) {
    // it stays alert; it follows you while it sees you, and a noise while it doesn't
    if (eyes.noticed) remember(eyes.mem, player.x, player.z, Sensed.SIGHT);
    else if (heardNew) remember(eyes.mem, _heard.x, _heard.z, Sensed.HEARING);
  } else if (eyes.suspicion >= 1) alertPoliceEyes(eyes, player.x, player.z);
  else if (eyes.noticed && eyes.suspicion >= SUSPICIOUS_AT) {
    eyes.mode = PoliceMode.SUSPICIOUS;
    remember(eyes.mem, player.x, player.z, Sensed.SIGHT);
  } else if (heardNew && !eyes.noticed) {
    // it goes to look where the noise was, not where you are
    eyes.suspicion = Math.max(eyes.suspicion, Math.min(HEARD_SUSPICION_MAX, eyes.suspicion + NOISE_SUSPICION));
    remember(eyes.mem, _heard.x, _heard.z, Sensed.HEARING);
    eyes.lostS = 0; // what it heard holds as what it saw does
    eyes.mode = PoliceMode.SEARCH;
    eyes.searchS = SEARCH_S;
  } else if (eyes.mode === PoliceMode.SUSPICIOUS) {
    // lost you: it goes to look where it last saw you
    eyes.mode = PoliceMode.SEARCH;
    eyes.searchS = SEARCH_S;
  } else if (eyes.mode === PoliceMode.SEARCH) {
    eyes.searchS -= dt;
    if (eyes.searchS <= 0) {
      eyes.mode = PoliceMode.PATROL;
      eyes.mem.known = false;
    }
  }
  stepMemory(eyes.mem, dt, POLICE);
}

/** Writes the eye of the driver of police car `car` into `out`: `groundY` is the road or terrain under it (m). */
export const fillPoliceEye = (out: Eye, car: { x: number; z: number; h: number; air?: number }, groundY: number): Eye =>
  fillEye(out, POLICE, car.x, car.z, car.h, groundY + (car.air ?? 0));

/** the see-through props (`physicsClearLine`'s `seeThrough`) one line of sight looks past before it counts as blocked */
const SEE_THROUGH_MAX = 4;
/**
 * how far past a see-through prop's face the line starts again (m). A panel is 0.1 m thick, more along a line that meets
 * it at a slant, so a cast can start inside it and meet it again: that counts as the same prop, and only
 * SEE_THROUGH_CASTS_MAX casts are made in all, for a line that runs along inside a fence
 */
const SEE_THROUGH_STEP_M = 0.05,
  SEE_THROUGH_CASTS_MAX = 16;

/**
 * What hides the line from (ax, ay, az) to (bx, by, bz) in the physics world (castSegment, past `skip` and any car or
 * person `hittable` says no to), written to `out`; false when nothing does. It looks past the props `seeThrough` names,
 * by index, as through a picket or chain-link fence's gaps, and up to SEE_THROUGH_MAX different ones.
 */
function castPastSeeThrough(
  world: Pick<PhysicsWorld, 'castSegment'>,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  skip: CarBody | null,
  seeThrough: (prop: number) => boolean,
  out: SegmentHit,
  hittable?: (thing: CarBody | PersonBody) => boolean,
): boolean {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    k = SEE_THROUGH_STEP_M / (Math.hypot(dx, dy, dz) || 1);
  let x = ax,
    y = ay,
    z = az,
    last = -1,
    passed = 0;
  for (let n = 0; n < SEE_THROUGH_CASTS_MAX; n++) {
    if (!world.castSegment(x, y, z, bx, by, bz, skip, out, hittable)) return false;
    if (out.prop < 0 || !seeThrough(out.prop)) return true;
    if (out.prop !== last && ++passed > SEE_THROUGH_MAX) return true;
    last = out.prop;
    x = out.x + dx * k;
    y = out.y + dy * k;
    z = out.z + dz * k;
    if ((bx - x) * dx + (by - y) * dy + (bz - z) * dz <= 0) return false; // stepped past the end
  }
  return true; // still inside a fence after every cast it may make
}

/**
 * A line-of-sight test through the physics world, for `visibleShare`: a house, a roof, a hedge, a board fence, a parked
 * car, a person or a hill hides you (PhysicsWorld.sightBlocked for what only sight meets). `physics` is read on each
 * cast, so the test works once the physics world has loaded, and counts the line as clear until then. `lookedAt` is the
 * car the line looks at, if any (the one you drive): it is what is seen, not cover. While `rays` gives a log
 * (`?debug=senses`), each cast is written to it with where it was stopped. `seeThrough` says which props, by index, the
 * line looks past, as it does through a picket or chain-link fence's gaps (RapierLabState.seeThrough). `viewer`, when
 * given, is the person who looks: the line passes through their own body.
 */
export function physicsClearLine(
  physics: () => Pick<PhysicsWorld, 'castSegment' | 'sightBlocked'> | null,
  lookedAt: () => CarBody | null,
  rays: () => Pick<SightRays, 'record'> | null = () => null,
  seeThrough: (prop: number) => boolean = () => false,
  viewer?: () => PersonBody | null,
): ClearLine {
  const hit = newSegmentHit(),
    notViewer = viewer ? (thing: CarBody | PersonBody) => thing !== viewer() : undefined;
  return (ax, ay, az, bx, by, bz) => {
    const world = physics();
    if (!world) return true;
    const clear =
      !castPastSeeThrough(world, ax, ay, az, bx, by, bz, lookedAt(), seeThrough, hit, notViewer) &&
      !world.sightBlocked(ax, ay, az, bx, by, bz, hit);
    const log = rays();
    if (log) {
      if (clear) log.record(ax, ay, az, bx, by, bz, true, bx, by, bz);
      else log.record(ax, ay, az, bx, by, bz, false, hit.x, hit.y, hit.z);
    }
    return clear;
  };
}
