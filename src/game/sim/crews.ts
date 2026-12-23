// Crews (#704): a gang the game runs, going about as one. A crew has its members, its colour, its car and its spot, which
// it leaves all together for a slow lap or two of the village, and comes back to. What makes a crew a crew is here; what
// makes one EPA is its CrewDef (crew-epa-gang.ts), so Moheda's raggare (#14) can follow with their own cars, laps and
// pace. The modes are hand-rolled, shaped as docs/plans/npc-behaviour.md sketches a brain (a mode, the seconds in it and
// its own countdown), so its brain can take them over; a crew's day on a timer is this draft's, where the plan has gang
// members score their needs. Plain data and functions, no three.js, no DOM.
import type { CastPerson } from '#game/cast/body';
import type { Rnd } from '#world/random';
import type { CarParts } from './car-part-types';
import type { Decal } from './paint-jobs';
import { newPatrolDrive, type PatrolDrive, type PatrolRoute, stepPatrol } from './patrol';
import { type CarType, specFor } from './vehicle-spec';

/** What a crew is doing: hanging at its spot, getting into its car, out on its lap, or stood at its spot without a car. */
export const CrewMode = { HANG: 0, BOARD: 1, CRUISE: 2, STRANDED: 3 } as const;
export type CrewMode = (typeof CrewMode)[keyof typeof CrewMode];

/** A crew's car, as the garage would have made it: its type, paint, decal and parts. */
export interface CrewRide {
  readonly type: CarType;
  /** its paint (sRGB) */
  readonly color: string;
  readonly decal: Decal | null;
  readonly parts: Readonly<CarParts>;
}

/** One crew: who it is, its car, and its spot on its lap. */
export interface CrewDef {
  /** kebab-case, as the console and the test hook name it */
  readonly id: string;
  readonly name: string;
  /** the family's one colour (sRGB), on its clothes and its car */
  readonly colour: string;
  /** its members, from the cast (src/game/cast/) */
  readonly members: readonly CastPerson[];
  readonly ride: CrewRide;
  /** the closed loop of road points (m) it cruises, as a patrol drives its round */
  readonly lap: PatrolRoute;
  /** where on the lap it parks and hangs: the lap's point of this index, on a straight, as the car eases round a
   * corner and would stop off it */
  readonly spotLeg: number;
  /** how fast it cruises (m/s) */
  readonly cruiseMs: number;
  /** how long it hangs at its spot between outings, at least and at most (s) */
  readonly hangS: readonly [min: number, max: number];
  /** how many laps an outing takes */
  readonly laps: number;
}

/** Where a car or a person stands: (x, z) in m, facing `h` (rad, 0 north, as a car's heading). */
export interface Pose {
  x: number;
  z: number;
  h: number;
}

/** A crew as it goes about its day. Plain data. */
export interface CrewState {
  mode: CrewMode;
  /** seconds in this mode */
  modeS: number;
  /** the mode's own countdown (s): the hang, or the boarding */
  waitS: number;
  /** laps left on this outing, the one under way included */
  lapsLeft: number;
  drive: PatrolDrive;
  /** this hang began with the car rolling in: the members get out and walk to the arc */
  fromCar: boolean;
  /** where its car stands at the spot, as it was last parked there; the members hang behind its boot */
  spot: Pose;
}

/** the car's moving parts this reads and writes: a Car, or a test's stand-in */
type CrewCar = { x: number; z: number; h: number; vh: number; v: number };

/** how long the members take to walk to the doors before it pulls off, and from them once it's parked (s) */
export const BOARD_S = 1.5;
/** it slows for its spot as hard as this (m/s²), gentler than a patrol's brakes: it rolls in, it doesn't stop dead */
const ARRIVE_MS2 = 2.5;
/** and rolls the last of the way in at this (m/s), so it reaches the spot rather than creeping up on it */
const ROLL_IN_MS = 1;
// the members hang in an arc behind the boot, facing it: where the music will play from (#704)
/** how far behind the back bumper the arc's middle is (m) */
const HANG_BACK_M = 1.6;
/** how far apart each member stands round the arc (rad, as seen from the bumper) */
const HANG_SPREAD_RAD = 0.7;
/** a member gets in this far out from the car's side (m), at their door */
const DOOR_OUT_M = 0.45;

const rollHang = (def: CrewDef, rnd: Rnd) => def.hangS[0] + rnd() * (def.hangS[1] - def.hangS[0]);

function enter(s: CrewState, mode: CrewMode, waitS = 0) {
  s.mode = mode;
  s.modeS = 0;
  s.waitS = waitS;
}

/** A crew hanging at its spot, its first hang rolled from `rnd`, the crew's own stream. */
export const newCrew = (def: CrewDef, rnd: Rnd): CrewState => ({
  mode: CrewMode.HANG,
  modeS: 0,
  waitS: rollHang(def, rnd),
  lapsLeft: 0,
  drive: newPatrolDrive(def.spotLeg),
  fromCar: false,
  spot: { x: def.lap[def.spotLeg][0], z: def.lap[def.spotLeg][1], h: 0 },
});

/** Puts `car` at the crew's spot, standing, and keeps where that is: a new car, or the crew coming home. */
export function parkCrewCar(s: CrewState, def: CrewDef, car: CrewCar): void {
  s.drive = newPatrolDrive(def.spotLeg);
  stepPatrol(car, s.drive, def.lap, false, 0, false, 0); // the first step places it on the line at once
  car.v = 0;
  s.spot.x = car.x;
  s.spot.z = car.z;
  s.spot.h = car.h;
}

/** How far along its lap the car still has to drive to its spot (m). */
export function toSpotM(def: CrewDef, d: PatrolDrive): number {
  const r = def.lap,
    n = r.length;
  let leg = d.leg,
    m = -d.t;
  for (let g = 0; g < n; g++) {
    const a = r[leg],
      b = r[(leg + 1) % n];
    m += Math.hypot(b[0] - a[0], b[1] - a[1]);
    leg = (leg + 1) % n;
    if (leg === def.spotLeg) break;
  }
  return m;
}

/**
 * One step (`dt`, s) of a crew and its car. While it cruises, `blocked` is a car in its way, which it waits for and
 * then drives through as a patrol does; `hold` is someone on foot in its way, which it waits for as long as they stand
 * there. Rolls the next hang from `rnd`, the crew's own stream.
 */
export function stepCrew(
  s: CrewState,
  def: CrewDef,
  car: CrewCar,
  blocked: boolean,
  hold: boolean,
  dt: number,
  rnd: Rnd,
): void {
  s.modeS += dt;
  switch (s.mode) {
    case CrewMode.HANG:
      s.waitS -= dt;
      if (s.waitS <= 0) enter(s, CrewMode.BOARD, BOARD_S);
      break;
    case CrewMode.BOARD:
      s.waitS -= dt;
      if (s.waitS <= 0) {
        enter(s, CrewMode.CRUISE);
        s.lapsLeft = def.laps;
      }
      break;
    case CrewMode.CRUISE: {
      const d = s.drive,
        from = d.leg;
      let ms = hold ? 0 : def.cruiseMs;
      // on the last lap, slow so as to roll into the spot
      if (s.lapsLeft <= 1) ms = Math.min(ms, Math.max(ROLL_IN_MS, Math.sqrt(2 * ARRIVE_MS2 * toSpotM(def, d))));
      stepPatrol(car, d, def.lap, blocked, dt, false, ms);
      if (d.leg === def.spotLeg && from !== def.spotLeg && --s.lapsLeft <= 0) {
        d.t = 0;
        d.v = 0;
        car.v = 0;
        s.spot.x = car.x;
        s.spot.z = car.z;
        s.spot.h = car.h;
        enter(s, CrewMode.HANG, rollHang(def, rnd));
        s.fromCar = true;
      }
      break;
    }
  }
}

/** Its car is gone (taken or wrecked): the crew stands at its spot without it, until it is given a new one. */
export const strandCrew = (s: CrewState) => enter(s, CrewMode.STRANDED);

/** Gives a stranded crew its car back, at its spot, and it hangs there again. */
export function homeCrew(s: CrewState, def: CrewDef, car: CrewCar, rnd: Rnd): void {
  parkCrewCar(s, def, car);
  enter(s, CrewMode.HANG, rollHang(def, rnd));
  s.fromCar = false;
}

/** Whether the members are out of the car, to be drawn: all but while it cruises. */
export const membersOut = (s: CrewState) => s.mode !== CrewMode.CRUISE;

/**
 * Where member `i` of the crew stands now, written into `out`: in the arc behind the boot at the spot, facing it; on
 * the way to their door while boarding; and from it to the arc just after parking. `car` is where the car is now.
 */
export function memberAt(s: CrewState, def: CrewDef, car: Pose, i: number, out: Pose): Pose {
  const spec = specFor(def.ride.type),
    n = def.members.length,
    // the arc, behind the spot's back bumper
    fx = Math.sin(s.spot.h),
    fz = -Math.cos(s.spot.h),
    bumper = spec.lengthM / 2,
    a = s.spot.h + Math.PI + (i - (n - 1) / 2) * HANG_SPREAD_RAD,
    hx = s.spot.x - fx * bumper + Math.sin(a) * HANG_BACK_M,
    hz = s.spot.z - fz * bumper - Math.cos(a) * HANG_BACK_M;
  out.x = hx;
  out.z = hz;
  out.h = Math.atan2(s.spot.x - fx * bumper - hx, -(s.spot.z - fz * bumper - hz)); // facing the boot
  // how far towards their door: all the way at the end of boarding, and back out over the first moments of a hang
  const boarding = s.mode === CrewMode.BOARD,
    toDoor = boarding
      ? 1 - s.waitS / BOARD_S
      : s.mode === CrewMode.HANG && s.fromCar && s.modeS < BOARD_S
        ? 1 - s.modeS / BOARD_S
        : 0;
  if (toDoor <= 0) return out;
  // the doors: the driver's on the left, then the right, front seats before the back
  const side = i % 2 === 0 ? -1 : 1,
    along = i < 2 ? 0.3 : -0.6,
    cfx = Math.sin(car.h),
    cfz = -Math.cos(car.h),
    // right of a car facing (fx, fz) is (-fz, fx)
    off = side * (spec.widthM / 2 + DOOR_OUT_M),
    dx = car.x + cfx * along - cfz * off,
    dz = car.z + cfz * along + cfx * off,
    k = Math.min(1, toDoor);
  out.x = hx + (dx - hx) * k;
  out.z = hz + (dz - hz) * k;
  // facing the way they walk: to the door, or from it to the arc
  if (Math.hypot(dx - hx, dz - hz) > 0.1) out.h = Math.atan2(dx - hx, -(dz - hz)) + (boarding ? 0 : Math.PI);
  return out;
}
