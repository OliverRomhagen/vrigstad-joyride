// The player on foot: walking, wading, jumping, and where you stand when you get out of a car or start over.
// Moved from src/game/main.ts (#177); main.ts keeps the mesh, the collisions, being run over and what E does. No three.js or DOM here.
import { clampInside } from '#world/bounds';
import type { WorldBounds } from '#world/data';
import { wrap } from '#world/math';
import { ROOF_STEP_M, type RoofEdge } from '#world/roofs';
import { CarMode, drivenByGame } from './cars';
import { bodyRadius, bodyReach, type CarBody, nearestOnSpine, PERSON_RADIUS_M } from './sim/car-body';
import type { CarParts } from './sim/car-part-types';
import { roofRiseOf } from './sim/car-parts';
import { roofBoxHalfWidthM, roofBoxLengthM } from './sim/parts/roof';
import { rideOffsetM } from './sim/parts/suspension';
import type { VehicleSpec } from './sim/vehicle-spec';

export const HOME = { x: -8.9, z: 30.1 }; // Torget: you start here, and the police drop you off here
const WALK_MS = 4.6; // on foot
export const RUN_MS = 8; // running (Shift, or the touch joystick)
const WADE_MS = 1.6; // in water
export const SPRINT_WADE_MS = 2.8; // sprinting in it: water still holds you well under a walk
/** the deepest the box person wades (m): Slättsjön's shelf, its shoulders (1.42 m) still 0.22 m above the surface */
const WADE_DEEPEST_M = 1.2;

/**
 * Where a wading body's feet are drawn (m): where they are (`feetY`, the cut bed plus any height in the air), the bed
 * meeting the water's level at its edge, but never deeper under `levelY` (-Infinity where dry) than WADE_DEEPEST_M
 * scaled to the body (`sizeK`, Lillebror's 0.66). In the air above that, nothing changes; coming down, it holds you there.
 */
export function wadingFeetY(feetY: number, levelY: number, sizeK: number) {
  return Math.max(feetY, levelY - WADE_DEEPEST_M * sizeK);
}
// Swimming (#92): in water this deep at your feet you float at the surface, slower than wading, turning as a body in water
export const SWIM_MS = 1.5, // a little under wading's, with no pace
  SPRINT_SWIM_MS = 2.4; // sprinting, which tires you twice as fast (stamina.ts)
const SWIM_TURN_K = 4, // a third of TURN_K: about half a second to turn round
  SWIM_STROKE_K = Math.PI, // the stroke's phase per metre: a breaststroke every 2 m
  SWIM_START_DEPTH_M = 0.95, // belly deep on the box person, where a wader's feet are still on the bed
  SWIM_STOP_DEPTH_M = 0.8; // and back on your feet under this, so a slope between the two doesn't flicker

/**
 * Whether you swim, given whether you did (`was`), the water's depth at your feet (m; -Infinity or NaN where dry) and
 * your body's size as a share of the box person's (`sizeK`, Lillebror's 0.66), which scales both depths.
 */
export function swimmingNow(was: boolean, depthM: number, sizeK: number) {
  return depthM >= (was ? SWIM_STOP_DEPTH_M : SWIM_START_DEPTH_M) * sizeK;
}
/** crouched (Z or Option held, on your feet), you creep at this share of a walk, never a run */
const CROUCH_PACE = 0.45;
/**
 * crouched, your head, your eyes and the gun in your hand come down this far (m): 1.83 m tall to 1.23, low enough
 * behind a bale (sim/obstacles.ts, 0.9 m) that a bot's sight of your chest goes into the straw
 */
export const CROUCH_DROP_M = 0.6;
/** how high above the ground others look for you (m): `liftM`, what you stand on or jump, less your crouch */
export const seenLiftM = (liftM: number, you: Pick<PlayerState, 'crouched'>) =>
  liftM - (you.crouched ? CROUCH_DROP_M : 0);
const MOVE_MIN = 0.08; // keys or stick below this much don't move you
const TURN_K = 12; // how fast you turn to face where you walk (1/s)
const STRIDE_K = 2.1,
  IDLE_PHASE_K = 0.8; // walk cycle phase per metre; standing still keeps this share of it each frame
// Standing on cars (#451): the hop alone tops out at 0.85 m, under a bonnet; you reach a car's top by pulling yourself up
const MANTLE_M = 0.75, // in the air, a car's top this far above your feet is in reach: a roof from the ground at the hop's top, a cab from a bonnet
  CLIMB_MS = 5, // how fast you pull yourself up (m/s)
  EDGE_IN_M = 0.25, // pulling up onto a car puts your middle this far in from its side
  LAND_M = 0.05, // a top this little above your feet still takes you as you come down onto it
  TOUCH_M = 0.05; // standing this close to a car's side counts as touching it: where loop.ts's push out leaves you
export const EDGE_M = 2; // you stay this far inside the map's edge
const REACH_M = 4.4; // a car closer than this is one you can get into
const GET_OUT_MAX_MS = 3,
  GET_OUT_M = 2, // you can get out at up to this speed, and step out this far from the car's middle
  GET_OUT_STEPS = 8, // in this many steps (0.25 m each), so a thin wall between stops you
  GET_OUT_R_M = 0.5, // your radius as you do (m), the same as when you walk
  RIGHT_ROOM_M = 0.2, // the right has to give this much more room than the left, so between two walls alike you always get the left
  DRY_ROOM_M = 1; // and at least this much (m) for its dry ground to beat water on the left, so you don't end up in the car's body

type Point = { x: number; z: number };
/**
 * You on foot. `y` is metres above the ground and `vy` its speed (m/s); `floor` is how high what you stand on is (0 on the
 * ground, a car's top on a car); `h` the heading (rad, 0 is north); `phase` drives the walk cycle; `landedMs` is the
 * speed (m/s, below 0 is down) you last came down onto `floor` at, which hop() records as you land.
 */
export interface PlayerState extends Point {
  y: number;
  vy: number;
  floor: number;
  landedMs: number;
  h: number;
  speed: number;
  phase: number;
  /** ducked down (Z or Option held, on your feet, out of water): slower, and lower to see and to hit (CROUCH_DROP_M). Unset, standing */
  crouched?: boolean;
  /** afloat in deep water (swimmingNow): the body is drawn at the surface while `y` stays on the bed. Unset, not swimming */
  swimming?: boolean;
}
/** A car, as getting in and out sees it: `h` its heading, `v` its speed (m/s). */
export interface CarNearby extends Point {
  h: number;
  v: number;
  mode: CarMode;
}

/** The car you'd get into: the closest one within reach that isn't the police's or another player's. With `only`, the closest of those that pass it. */
export function carInReach<C extends CarNearby>(p: Point, cars: readonly C[], only?: (c: C) => boolean): C | null {
  let best: C | null = null,
    bd = REACH_M;
  for (const c of cars) {
    if (c.mode === CarMode.POLICE || c.mode === CarMode.REMOTE || (only && !only(c))) continue;
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}

export const tooFastToGetOut = (c: Pick<CarNearby, 'v'>) => Math.abs(c.v) > GET_OUT_MAX_MS;
/** A car the game drives, such as traffic or a crew's, moving faster than you could get out of one: too fast to pull its door open. */
export const tooFastToTake = (c: Pick<CarNearby, 'mode' | 'v'>) => drivenByGame(c.mode) && tooFastToGetOut(c);

/** Decks over water, as getting out of a car asks about them (Decks, #2602). */
export interface StepDecks {
  onDeck(x: number, z: number): boolean;
  /** as walking's: keeps `o`, just moved from (x0, z0), off a deck it can't step up onto from there */
  offDeck(o: Point, x0: number, z0: number, above: number): unknown;
}

/**
 * Puts you on the ground beside the car, facing the way it faces: on its left, or on its right when something stands in the way on the
 * left (a fence, a wall, a shut gate) and there is more room on the right, or when only the right is dry. `collide` pushes a circle out
 * of what it overlaps, as the buildings' does. With `decks`, you never step up onto one from the lake, and from a car on
 * one with water on both sides you get out behind it, or in front, clear of its body.
 */
export function stepOut(
  p: PlayerState,
  c: Pick<CarNearby, 'x' | 'z' | 'h'> & Partial<CarBody>,
  collide: (o: Point, r: number) => unknown,
  inWater: (x: number, z: number) => boolean,
  decks?: StepDecks,
) {
  p.h = c.h;
  stepAside(p, c, collide, inWater, decks);
  // a jetty is too narrow to stand beside a car on it
  if (!c.T || !decks?.onDeck(c.x, c.z) || !inWater(p.x, p.z)) return;
  const { x, z } = p,
    clearM = bodyReach(c as CarBody) + PERSON_RADIUS_M;
  for (const end of [-1, 1]) {
    walkOut(p, c, end * Math.sin(c.h), -end * Math.cos(c.h), clearM, collide);
    if (!inWater(p.x, p.z)) return;
  }
  p.x = x;
  p.z = z;
}

function stepAside(
  p: PlayerState,
  c: Pick<CarNearby, 'x' | 'z' | 'h'>,
  collide: (o: Point, r: number) => unknown,
  inWater: (x: number, z: number) => boolean,
  decks?: StepDecks,
) {
  const side = (s: 1 | -1) => walkOut(p, c, s * Math.cos(c.h), s * Math.sin(c.h), GET_OUT_M, collide, decks);
  const left = side(-1),
    { x, z } = p,
    leftWet = inWater(x, z);
  if (!leftWet && left > GET_OUT_M - RIGHT_ROOM_M) return;
  const right = side(1),
    rightWet = inWater(p.x, p.z);
  if (leftWet && !rightWet ? right >= DRY_ROOM_M : leftWet === rightWet && right > left + RIGHT_ROOM_M) return;
  p.x = x;
  p.z = z;
}

/** how far from a hull's middle you look for dry ground to step off onto (m): a long stride off its side or nose (#2786) */
export const ASHORE_REACH_M = 3.5;
const ASHORE_RINGS_M = [1.6, 2.5, ASHORE_REACH_M],
  ASHORE_TRIES = 16; // directions round the hull at each distance, starting off its left as stepOut does
const _ashore = { x: 0, z: 0 };

/**
 * The nearest dry ground beside a vehicle that floats (#2786), within ASHORE_REACH_M of its middle and clear of what
 * `collide` pushes out of, written to `out`: false, with `out` untouched, when there is none and you'd step into the lake.
 */
export function ashoreSpot(
  c: Pick<CarNearby, 'x' | 'z' | 'h'>,
  collide: (o: Point, r: number) => unknown,
  inWater: (x: number, z: number) => boolean,
  out: Point,
) {
  for (const r of ASHORE_RINGS_M)
    for (let i = 0; i < ASHORE_TRIES; i++) {
      const a = c.h - Math.PI / 2 + (i * 2 * Math.PI) / ASHORE_TRIES;
      _ashore.x = c.x + Math.sin(a) * r;
      _ashore.z = c.z - Math.cos(a) * r;
      if (inWater(_ashore.x, _ashore.z)) continue;
      collide(_ashore, GET_OUT_R_M);
      if (inWater(_ashore.x, _ashore.z)) continue; // pushed off a wall back into the lake
      out.x = _ashore.x;
      out.z = _ashore.z;
      return true;
    }
  return false;
}

// from the car's middle `far` m the way (dx, dz); returns how far from it you came
function walkOut(
  p: PlayerState,
  c: Pick<CarNearby, 'x' | 'z' | 'h'>,
  dx: number,
  dz: number,
  far: number,
  collide: (o: Point, r: number) => unknown,
  decks?: StepDecks,
) {
  const steps = Math.ceil((far / GET_OUT_M) * GET_OUT_STEPS),
    step = far / steps;
  p.x = c.x;
  p.z = c.z;
  for (let i = 0; i < steps; i++) {
    const { x, z } = p;
    p.x += dx * step;
    p.z += dz * step;
    collide(p, GET_OUT_R_M);
    decks?.offDeck(p, x, z, 0);
  }
  return Math.hypot(p.x - c.x, p.z - c.z);
}

/** While you drive or ride, you are where the car or the horse is. */
export function ride(p: PlayerState, c: Pick<CarNearby, 'x' | 'z' | 'h' | 'v'>) {
  p.x = c.x;
  p.z = c.z;
  p.h = c.h;
  p.speed = Math.abs(c.v);
}

/** Stands you on the ground at (x, z), out of any jump: you didn't land there, so no landing's speed carries over. */
export function standAt(p: PlayerState, x: number, z: number) {
  p.x = x;
  p.z = z;
  p.y = p.vy = p.floor = p.landedMs = 0;
}

/** The way the move intent `mx` / `my` (right / forward) sends you, relative to the camera's `yaw`, as a heading (rad, 0 is
 *  north); null when it's too slight to move you. */
export function wayOf(mx: number, my: number, yaw: number): number | null {
  if (Math.hypot(mx, my) <= MOVE_MIN) return null;
  const fx = Math.sin(yaw),
    fz = -Math.cos(yaw);
  return Math.atan2(fx * my - fz * mx, -(fz * my + fx * mx));
}

/** One frame on foot. `mx` / `my` is the move intent (right / forward, -1..1) relative to the camera's `yaw`; `still` while you
 *  can't move (inside a safehouse, under a title card). `bounds` is the world's [x0, z0, x1, z1] (m). */
export function walk(
  p: PlayerState,
  dt: number,
  mx: number,
  my: number,
  yaw: number,
  o: { run: boolean; wet: boolean; still: boolean; pace?: number; crouched?: boolean; swimming?: boolean },
  bounds: WorldBounds,
) {
  const mag = Math.min(1, Math.hypot(mx, my)),
    way = o.still ? null : wayOf(mx, my, yaw);
  if (way !== null) {
    const sp =
      (o.swimming
        ? o.run
          ? SPRINT_SWIM_MS
          : SWIM_MS
        : o.wet
          ? o.run
            ? SPRINT_WADE_MS
            : WADE_MS
          : o.crouched
            ? WALK_MS * CROUCH_PACE
            : (o.run ? RUN_MS : WALK_MS) * (o.pace ?? 1)) * mag; // in water or crouched, no pace hurries you
    p.x += Math.sin(way) * sp * dt;
    p.z -= Math.cos(way) * sp * dt;
    clampInside(bounds, p, EDGE_M);
    p.h += wrap(way - p.h) * Math.min(1, dt * (o.swimming ? SWIM_TURN_K : TURN_K));
    p.speed = sp;
    p.phase += sp * dt * (o.swimming ? SWIM_STROKE_K : STRIDE_K);
  } else {
    p.speed = 0;
    p.phase *= IDLE_PHASE_K;
  }
}

/**
 * How a hop goes this step: the speed you take off at (m/s), the pull down (m/s², below 0 a push up, as a hover's), and
 * whether you catch a roof's edge on the way past it (not in a slam's fall).
 */
export interface HopStep {
  jumpMs: number;
  gravityMs2: number;
  grabsEdges: boolean;
}
/**
 * The box person's hop, in the tunables registry as `character.box-person.*` (sim/character-tunables.ts): a hop about
 * 0.85 m high that lasts 0.65 s. A character with moves of their own (sim/conny.ts) gives hop() theirs, step by step.
 */
export const HOP = { jumpMs: 5.2, gravityMs2: 16, grabsEdges: true } satisfies HopStep;

/** What a character's moves read of the player's input each step on foot. A move that takes the Jump press (a burst of
 * speed) clears `jump`, so it doesn't also hop. */
export interface FootInput {
  /** a fresh Jump press */
  jump: boolean;
  /** Jump held */
  jumpHeld: boolean;
  /** running: Shift, or the touch joystick */
  run: boolean;
  /** how far the stick or keys push, 0 to 1 */
  push: number;
  /** whether you stood on your floor as the step began */
  standing: boolean;
  /** standing in water, where no pace hurries you */
  wading: boolean;
  /** the way the walk moves you this step (rad, 0 is north), which your heading turns after; null when you don't move */
  way: number | null;
}

/**
 * A character's own moves on foot (sim/conny.ts, sim/lillebror.ts), which loop.ts steps around the box person's rules:
 * `pace`, before the walk, how many times faster than they'd walk or run they move this step; `hop`, before the floor,
 * this step's hop.
 */
export interface FootMoves {
  pace?(p: PlayerState, dt: number, input: FootInput): number;
  hop(p: PlayerState, dt: number, input: FootInput): Readonly<HopStep>;
  /** whether the last hop held the body (lillebror on a wall): with other items' moves, its gravity is the one that counts */
  holdsBody?(): boolean;
  /** lets go of what holds the body: a move that doesn't yield to the hold (a slam off a wall) takes it off (sim/items.ts) */
  letGo?(): void;
}

/**
 * Jumping and falling onto `p.floor` (standOn sets it): `jump` takes off when you stand on it, and a floor above your feet
 * pulls you up to it. Exact for gravity that holds through the step, so the hop is the same at any frame rate.
 */
export function hop(p: PlayerState, dt: number, jump: boolean, how: Readonly<HopStep> = HOP) {
  if (p.y < p.floor) {
    p.y = Math.min(p.floor, p.y + CLIMB_MS * dt); // pulling yourself up onto a car
    p.vy = 0;
    return;
  }
  if (p.y === p.floor && jump) p.vy = how.jumpMs;
  if (p.y > p.floor || p.vy > 0) {
    const fromY = p.y,
      fromVy = p.vy,
      g = how.gravityMs2;
    p.y += (p.vy - (g * dt) / 2) * dt;
    p.vy -= g * dt;
    if (p.y <= p.floor) {
      // the speed you hit it at, exactly, wherever in the step that was: what the footsteps' thump is weighed by
      p.landedMs = -Math.sqrt(Math.max(0, fromVy ** 2 + 2 * g * Math.max(0, fromY - p.floor)));
      p.y = p.floor;
      p.vy = 0;
    }
  }
}

/** A car, as standing on it sees it: where its body is (sim/car-body.ts), and how high its top is. */
export type CarToStandOn = CarBody & {
  parts?: CarParts; // a roof box is more to stand on, and lowered springs drop the whole body
  T: Pick<VehicleSpec, 'lengthM' | 'widthM' | 'deckM' | 'roofM' | 'roofRearM' | 'roofFrontM' | 'flatRoof'>;
};

// m ahead of c's middle that (x, z) is, along its length
const ahead = (c: CarToStandOn, x: number, z: number) => (x - c.x) * Math.sin(c.h) - (z - c.z) * Math.cos(c.h);

/** How much higher than c's roof its roof box's lid is at (x, z) (m): 0 beside the box, and without one. */
function boxRiseAt(c: CarToStandOn, x: number, z: number) {
  const rise = roofRiseOf(c.parts),
    roof = c.T.flatRoof;
  if (!rise || !roof) return 0;
  const back = -ahead(c, x, z) - (roof.zFront + roof.zBack) / 2,
    across = (x - c.x) * Math.cos(c.h) + (z - c.z) * Math.sin(c.h);
  return Math.abs(back) <= roofBoxLengthM(roof) / 2 && Math.abs(across) <= roofBoxHalfWidthM(roof) ? rise : 0;
}

// how high c's bonnet, boot or load bed is (m), as low as its springs set it. A hydraulic hop isn't followed: only the car you sit in hops
const deckOf = (c: CarToStandOn) => c.T.deckM + rideOffsetM(c.parts);

/** How high c's top is at (x, z), in m above the ground: its roof, or the roof box on it, or its bonnet, boot or load bed. */
export function carTopAt(c: CarToStandOn, x: number, z: number) {
  const s = ahead(c, x, z);
  return s >= c.T.roofRearM && s <= c.T.roofFrontM ? c.T.roofM + rideOffsetM(c.parts) + boxRiseAt(c, x, z) : deckOf(c);
}

const _spine = { x: 0, z: 0 };
/**
 * What you stand on this frame, written to `p.floor`: the top of a car you're over and up on, or, in the air, a car whose
 * top is within reach, which you pull yourself up onto and in over, over the climb. 0 for the ground. `left` is the car you
 * last stepped off: you don't climb straight back onto it before you've landed. Walking from a bonnet into the roof of
 * `stood`, the car you stood on last frame, stops you at the windscreen; another car's cab pushes you out of its side, as
 * loop.ts does. Returns the car you stand on or climb, so the push out of cars leaves it alone. With `mayClimb` false (a
 * slam), you fall past a car's top instead of pulling yourself up onto it, as roofFloor does with a roof's eave.
 */
export function standOn<C extends CarToStandOn>(
  p: PlayerState,
  cars: readonly C[],
  dt: number,
  left: C | null = null,
  stood: C | null = null,
  mayClimb = true,
): C | null {
  const airborne = p.y !== p.floor || p.vy > 0; // jumping, falling, or already pulling yourself up
  let on: C | null = null,
    floor = 0;
  for (const c of cars) {
    const L = c.T.lengthM;
    if (Math.abs(p.x - c.x) > L || Math.abs(p.z - c.z) > L) continue;
    nearestOnSpine(c, p.x, p.z, _spine);
    const dx = p.x - _spine.x,
      dz = p.z - _spine.z,
      d = Math.hypot(dx, dz),
      r = bodyRadius(c);
    if (d >= r + PERSON_RADIUS_M + TOUCH_M) continue; // not touching it
    let top = carTopAt(c, p.x, p.z),
      under = top - boxRiseAt(c, p.x, p.z); // from the roof beside a roof box you step up onto it
    if (c === stood && d <= r && p.y < under - LAND_M && p.y >= deckOf(c) - LAND_M && !airborne) {
      // on its bonnet or boot, walking into the roof: the windscreen stops you, and you stay on the deck
      const s = ahead(c, p.x, p.z),
        edge = s - c.T.roofRearM < c.T.roofFrontM - s ? c.T.roofRearM - 0.01 : c.T.roofFrontM + 0.01,
        back = edge - s;
      p.x += Math.sin(c.h) * back;
      p.z -= Math.cos(c.h) * back;
      top = under = deckOf(c);
    }
    const standing = d <= r && p.y >= under - LAND_M,
      climbing = mayClimb && airborne && c !== left && top > p.y && top - p.y <= MANTLE_M;
    if ((!standing && !climbing) || top <= floor) continue;
    if (climbing && d > r - EDGE_IN_M && d > 1e-6) {
      // in over its side, where your feet can be: a step at a time, so you get there as hop() gets you up to its top
      const k = Math.min(1, (CLIMB_MS * dt) / (top - p.y)),
        to = d + (r - EDGE_IN_M - d) * k;
      p.x = _spine.x + (dx / d) * to;
      p.z = _spine.z + (dz / d) * to;
    }
    on = c;
    floor = top;
  }
  p.floor = floor;
  return on;
}

/**
 * The roofs as standing on them sees them (world/roofs.ts), with heights in m above the ground under the point asked about,
 * as `p.y` is.
 */
export interface RoofsToStandOn {
  /** how high the roof over (x, z) stands above the ground there (m); -Infinity where no roof is */
  aboveGround(x: number, z: number): number;
  /** the roof edge nearest (x, z) within `reach` (m), from outside its building, written to `out`; its `y` above the ground at (x, z) */
  edgeNear(x: number, z: number, reach: number, out: RoofEdge): RoofEdge | null;
}

// Standing on roofs (#1526): a roof is a floor like a car's top, reached by pulling yourself up by its edge
/** how far loop.ts pushes you out of a wall (m): on foot you are this round to the buildings */
export const WALL_R_M = 0.5;
/** a wall this near your middle is one you touch (m): where the push out leaves you, and a little */
export const WALL_TOUCH_M = WALL_R_M + TOUCH_M;
/** up on a roof this high (m) or higher, nothing below reaches you, nor you it: not E, not the police. A lower one, a shed's, is a hop and a pull up, for an officer too */
export const OUT_OF_REACH_M = 2.5;
const ROOF_IN_M = 0.4, // pulling yourself up onto a roof puts your middle this far in over its edge
  ROOF_IN_MIN_M = 0.05; // or, where the roof is narrower than that (by a sharp corner), as little as this; a sliver narrower still is no edge to pull up by
const _edge: RoofEdge = { x: 0, z: 0, nx: 0, nz: 0, y: 0, d: 0 };

/**
 * How high the roof you stand on, or pull yourself up onto, is above the ground (m); 0 with none, so `p.floor` takes the
 * higher of it and a car's top. Over a roof up to ROOF_STEP_M above your feet, it's your floor: `standing` (whether you
 * stood on your floor at the start of the step, before standOn) walks you up and down its pitch with it, within
 * ROOF_STEP_M either way, and in the air a pitch rising into you puts you on it at once, keeping a rise and landing a
 * fall, as when you jump forward up a pitch. A roof further
 * below you, as when you walk off a high roof onto a lower neighbour's, is a floor you fall onto. In the air beside a wall
 * whose roof's edge is above your feet and within reach, you pull yourself up by it, unless `mayClimb` is false: loop.ts
 * makes it false from leaving a roof until you land, so you don't catch the edge you left by, nor any other edge on the
 * way down. Below the edge you hang on the wall while hop() pulls you up, and on the step that
 * gets your feet up to it you're put in over it.
 */
export function roofFloor(p: PlayerState, roofs: RoofsToStandOn, dt: number, standing: boolean, mayClimb: boolean) {
  const roof = roofs.aboveGround(p.x, p.z);
  if (roof > 0 && p.y >= roof - ROOF_STEP_M) {
    if (standing && p.y <= roof + ROOF_STEP_M)
      p.y = roof; // walking up or down its pitch; from higher, you fall onto it
    else if (p.y < roof) {
      // in the air, a pitch rising into you, as running fast over an eave: stepped onto, as when walking, keeping any rise
      p.y = roof;
      if (p.vy < 0) p.landedMs = p.vy; // a landing: the footsteps' thump is weighed by it
      p.vy = Math.max(0, p.vy);
    }
    return roof;
  }
  if (standing || !mayClimb || roof > 0) return 0; // under a roof (inside a safehouse is a place of its own, not this)
  const edge = roofs.edgeNear(p.x, p.z, WALL_TOUCH_M, _edge);
  if (!edge || edge.y <= p.y - LAND_M || edge.y - p.y > MANTLE_M) return 0;
  let inM = ROOF_IN_M; // in over the edge only as far as the roof reaches, or the next step finds none and you fall
  while (!(roofs.aboveGround(edge.x + edge.nx * inM, edge.z + edge.nz * inM) > 0)) {
    inM /= 2;
    if (inM < ROOF_IN_MIN_M) return 0;
  }
  if (edge.y - p.y <= CLIMB_MS * dt) {
    p.x = edge.x + edge.nx * inM;
    p.z = edge.z + edge.nz * inM;
  }
  return edge.y;
}

/** The car you're on and where it was last frame, so it can carry you as it drives and turns (#451). One object, rewritten each frame. */
export interface CarHold<C extends CarBody> {
  car: C | null;
  x: number;
  z: number;
  h: number;
}

/** Remembers where `car` is now (null: on no car), for `carry` next frame. */
export function holdCar<C extends CarBody>(hold: CarHold<C>, car: C | null) {
  hold.car = car;
  if (!car) return;
  hold.x = car.x;
  hold.z = car.z;
  hold.h = car.h;
}

/**
 * Moves you with the car you were on since `holdCar`: along with it, and round as it turned, whether you stand on it, hop
 * on it or climb up onto it. Not when something else has put you far from it since (a respawn, Gripen!, the console).
 */
export function carry<C extends CarBody>(p: PlayerState, hold: CarHold<C>) {
  const c = hold.car;
  if (!c) return;
  const ox = p.x - hold.x,
    oz = p.z - hold.z;
  if (Math.hypot(ox, oz) > c.T.lengthM) return;
  const dh = c.h - hold.h,
    cs = Math.cos(dh),
    sn = Math.sin(dh);
  p.x = c.x + ox * cs - oz * sn;
  p.z = c.z + ox * sn + oz * cs;
  p.h += dh;
}
