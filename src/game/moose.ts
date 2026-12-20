// Moose (älg) around Vrigstad (#33): a handful stream in near the lake and along the roads as the player moves, graze,
// amble a little, and keep out of water, buildings and the carriageway. Plain data and rules, no three.js or DOM:
// render/moose-mesh.ts draws them. All rolls come from the herd's own seeded stream, as the cats' and the yard dog's do.
import { insideBounds } from '#world/bounds';
import type { WorldBounds } from '#world/data';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import type { NearestRoad } from '#world/roads';
import type { BoxPart } from './box-part';
import { bodyRadius, type CarBody, nearestOnSpine } from './sim/car-body';

type Point = { x: number; z: number };

/** What a moose is doing. */
export const MooseState = {
  GRAZE: 'graze', // standing still, head down, between walks
  WALK: 'walk', // ambling to a new spot
  FLEE: 'flee', // bolting from a car that hit it
} as const;
export type MooseState = (typeof MooseState)[keyof typeof MooseState];

/** A moose as plain data: where it is, which way it faces (rad, as the cats' h), and what it is doing. */
export interface Moose extends Point {
  h: number;
  state: MooseState;
  /** seconds left in this state */
  t: number;
  /** how fast it moves this step (m/s); 0 grazing */
  speed: number;
  /** target heading (rad) */
  want: number;
  /** leg cycle for the renderer (rad) */
  phase: number;
  /** s until it can register another car hit */
  hitCool: number;
  /** per-moose scale, rolled on spawn */
  size: number;
}

/** What the herd reads from the rest of the game. The getters are read when used, so main.ts can declare those later. */
export interface MooseDeps {
  inWater(x: number, z: number): boolean;
  nearestRoad(x: number, z: number, out?: NearestRoad): NearestRoad;
  collide(o: Point, r: number): boolean; // pushes o out of solids, the buildings included; true when it hit one
  bounds: WorldBounds;
  coarse: boolean; // touch screen: fewer moose
  cars: readonly CarBody[];
  readonly player: Point;
  readonly inCar: boolean;
  readonly pcar: CarBody | null;
  hit(m: Moose, car: CarBody): void; // a car drove into moose m; main.ts owns the consequences
}

export const MOOSE_MAX = 4,
  MOOSE_MAX_COARSE = 2; // live moose around the player, and fewer on a touch screen
const MOOSE_NEAR = 80; // outer edge of the spawn ring around the player (m)
export const MOOSE_FAR = 140; // despawn radius around the player (m)
const SPAWN_NEAR_SHARE = 0.5; // candidates are tried from this share of MOOSE_NEAR out to it
const SPAWN_TICK_S = 0.5,
  SPAWN_PER_TICK = 2,
  SPAWN_TRIES = 10; // spawn check interval (s), how many it tries each check, and candidates per try
export const MOOSE_R_M = 0.8; // half as wide as a moose collides (m)
export const WALK_MS = 1.2; // ambling (m/s)
export const FLEE_MS = 7; // bolting from a car (m/s)
const GRAZE_S = 4,
  GRAZE_SPREAD_S = 6, // grazing lasts this long and up to this much more (s)
  WALK_S = 3,
  WALK_SPREAD_S = 4; // walking lasts this long and up to this much more (s)
export const FLEE_S = 4; // how long a hit moose bolts for (s)
export const HIT_COOL_S = 1.5; // how long one moose waits before it can be hit again (s)
export const MOOSE_HIT_KEEP = 0.55; // share of a car's speed kept after it hits a moose: a hard, brake-like slowdown
export const SHORE_BAND_M = 18; // how near water counts as lakeside (m)
const SHORE_PROBES = 8,
  SHORE_STEP_M = 3; // directions probed for water, and the step along each (m)
export const ROAD_BAND_M = 12, // how near a road counts as roadside (m)
  ROAD_KEEP_M = 2.5; // how far off the carriageway edge to stay (m)
const BOUNDS_MARGIN_M = 10; // spawns stay at least this far inside the world's bounds (m)
const TURN_RAD_S = 4; // how fast a moose turns (rad/s)
const SLIDE_TURNS = [0, 0.6, -0.6, 1.2, -1.2] as const; // with something in the way, try the step turned this far (rad)
const PHASE_RAD_PER_M = 1.6; // leg cycle per metre walked (rad)
const MOOSE_SIZE_MIN = 0.9,
  MOOSE_SIZE_SPREAD = 0.25; // each moose is 0.9–1.15 times its parts' size, rolled on spawn

const _near: NearestRoad = { d: 1e9, ri: -1 },
  _probe = { x: 0, z: 0 },
  _onCar = { x: 0, z: 0 };

/** The moose around the player: streams them in and out, and ambles them about. */
export class MooseHerd {
  /** the live moose, in spawn order */
  readonly moose: Moose[] = [];
  private readonly g: MooseDeps;
  private readonly max: number; // count around the player
  private readonly rnd = makeRnd(33); // its own stream (AGENTS.md, rule 5): never the shared rnd()
  private spawnT = 0; // s until the next spawn check

  constructor(g: MooseDeps) {
    this.g = g;
    this.max = g.coarse ? MOOSE_MAX_COARSE : MOOSE_MAX;
  }

  /** Despawns far moose, spawns near ones, and moves every moose; T is where the player (or their car) is. */
  update(T: Point, dt: number) {
    const { moose } = this;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = SPAWN_TICK_S;
      for (let i = moose.length - 1; i >= 0; i--)
        if (Math.hypot(moose[i].x - T.x, moose[i].z - T.z) > MOOSE_FAR) moose.splice(i, 1);
      for (let i = 0; i < SPAWN_PER_TICK && moose.length < this.max; i++) this.spawn(T);
    }
    for (const m of moose) this.updateMoose(m, dt);
  }

  private updateMoose(m: Moose, dt: number) {
    m.hitCool = Math.max(0, m.hitCool - dt);
    m.t -= dt;
    if (m.state === MooseState.GRAZE) {
      m.speed = 0;
      if (m.t <= 0) {
        m.state = MooseState.WALK;
        m.t = WALK_S + this.rnd() * WALK_SPREAD_S;
        m.want = this.rnd() * Math.PI * 2;
      }
    } else if (m.t <= 0) {
      m.state = MooseState.GRAZE;
      m.t = GRAZE_S + this.rnd() * GRAZE_SPREAD_S;
      m.speed = 0;
    } else this.walk(m, m.state === MooseState.FLEE ? FLEE_MS : WALK_MS, dt);
    this.hitCars(m);
  }

  // a car's body overlapping the moose: pushed clear, and once per cooldown it bolts away from the car and is reported
  private hitCars(m: Moose) {
    const { g } = this;
    for (const c of g.cars) {
      if (Math.abs(m.x - c.x) > c.T.lengthM || Math.abs(m.z - c.z) > c.T.lengthM) continue;
      nearestOnSpine(c, m.x, m.z, _onCar);
      const ex = m.x - _onCar.x,
        ez = m.z - _onCar.z,
        d = Math.hypot(ex, ez),
        apart = bodyRadius(c) + MOOSE_R_M;
      if (d >= apart) continue;
      // the contact normal, away from the car; straight behind it if the moose is at the very middle
      const nx = d > 0.01 ? ex / d : -Math.sin(c.h),
        nz = d > 0.01 ? ez / d : Math.cos(c.h),
        clear = d > 0.01 ? apart - d : apart;
      m.x += nx * clear;
      m.z += nz * clear;
      if (m.hitCool > 0) continue;
      m.hitCool = HIT_COOL_S;
      m.want = m.h = Math.atan2(nx, -nz); // bolts away from the car
      m.state = MooseState.FLEE;
      m.t = FLEE_S;
      g.hit(m, c);
      break;
    }
  }

  // a step at `speed` towards where it wants to go, keeping off water, solids and the carriageway
  private walk(m: Moose, speed: number, dt: number) {
    const step = speed * dt,
      ox = m.x,
      oz = m.z;
    m.h = wrap(m.h + wrap(m.want - m.h) * Math.min(1, dt * TURN_RAD_S));
    for (const turn of SLIDE_TURNS) {
      const a = m.h + turn,
        s = step * Math.cos(turn),
        nx = ox + Math.sin(a) * s,
        nz = oz - Math.cos(a) * s;
      if (!this.canStand(nx, nz)) continue;
      m.x = nx;
      m.z = nz;
      break;
    }
    const moved = Math.hypot(m.x - ox, m.z - oz);
    if (moved > step * 0.2) {
      m.h = wrap(m.h + wrap(Math.atan2(m.x - ox, -(m.z - oz)) - m.h) * Math.min(1, dt * TURN_RAD_S));
      m.phase += moved * PHASE_RAD_PER_M;
    } else if (!moved) m.want = wrap(m.want + (this.rnd() < 0.5 ? 1 : -1) * Math.PI * 0.5); // blocked: turn away
    m.speed = moved / dt;
  }

  // dry, inside the bounds, clear of solids and off the carriageway: where a moose may stand
  private canStand(x: number, z: number) {
    const g = this.g;
    if (!insideBounds(g.bounds, x, z, 2) || g.inWater(x, z)) return false;
    const near = g.nearestRoad(x, z, _near);
    if (near.ri >= 0 && near.d <= ROAD_KEEP_M) return false;
    _probe.x = x;
    _probe.z = z;
    return !g.collide(_probe, MOOSE_R_M);
  }

  // a spot for a moose: dry, open, in bounds, off the carriageway, and lakeside or roadside
  private habitat(x: number, z: number) {
    const g = this.g;
    if (!insideBounds(g.bounds, x, z, BOUNDS_MARGIN_M) || g.inWater(x, z)) return false;
    const near = g.nearestRoad(x, z, _near);
    if (near.ri >= 0 && near.d <= ROAD_KEEP_M) return false;
    _probe.x = x;
    _probe.z = z;
    if (g.collide(_probe, MOOSE_R_M)) return false;
    if (near.ri >= 0 && near.d <= ROAD_BAND_M) return true; // roadside
    return this.nearWater(x, z); // lakeside
  }

  // dry land with water within SHORE_BAND_M, probed in a few directions
  private nearWater(x: number, z: number) {
    const { inWater } = this.g;
    for (let i = 0; i < SHORE_PROBES; i++) {
      const a = (i / SHORE_PROBES) * Math.PI * 2,
        sx = Math.sin(a),
        sz = -Math.cos(a);
      for (let d = SHORE_STEP_M; d <= SHORE_BAND_M; d += SHORE_STEP_M) if (inWater(x + sx * d, z + sz * d)) return true;
    }
    return false;
  }

  private spawn(T: Point) {
    const rnd = this.rnd;
    for (let i = 0; i < SPAWN_TRIES; i++) {
      const a = rnd() * Math.PI * 2,
        d = MOOSE_NEAR * (SPAWN_NEAR_SHARE + (1 - SPAWN_NEAR_SHARE) * rnd()),
        x = T.x + Math.sin(a) * d,
        z = T.z - Math.cos(a) * d;
      if (!this.habitat(x, z)) continue;
      const h = rnd() * Math.PI * 2,
        size = MOOSE_SIZE_MIN + rnd() * MOOSE_SIZE_SPREAD;
      this.moose.push({
        x,
        z,
        h,
        want: h,
        state: MooseState.GRAZE,
        t: GRAZE_S + rnd() * GRAZE_SPREAD_S,
        speed: 0,
        phase: 0,
        hitCool: 0,
        size,
      });
      return;
    }
  }
}

/**
 * A moose's body as boxes, nose towards -z and feet at y = 0, as the cats' and the dog's parts are: tall shoulders, long
 * legs, a bell under the throat, and a bull's palmate antlers.
 */
export function mooseParts(): BoxPart[] {
  const coat = '#4a3a2c', // dark brown coat
    dark = '#2f241c', // darker neck, muzzle and tail
    leg = '#3a2d22', // long legs
    antler = '#8c7a63', // pale antlers
    hoof = '#1a1512'; // hooves, nose and eyes
  return [
    [0.62, 0.72, 1.5, 0, 1.25, 0.05, coat], // body
    [0.58, 0.3, 0.62, 0, 1.68, -0.34, coat], // tall shoulder hump
    [0.54, 0.58, 0.5, 0, 1.3, 0.64, coat], // rump
    [0.16, 0.32, 0.16, 0, 1.0, -0.5, dark], // bell under the throat
    [0.34, 0.36, 0.42, 0, 1.64, -0.66, coat], // neck
    [0.28, 0.28, 0.46, 0, 1.78, -0.96, coat], // head
    [0.18, 0.18, 0.22, 0, 1.72, -1.22, dark], // muzzle
    [0.04, 0.05, 0.05, 0, 1.71, -1.34, hoof], // nose
    [0.02, 0.04, 0.05, -0.15, 1.84, -1.05, hoof], // eyes
    [0.02, 0.04, 0.05, 0.15, 1.84, -1.05, hoof],
    [0.06, 0.16, 0.09, -0.19, 1.9, -0.82, dark], // ears
    [0.06, 0.16, 0.09, 0.19, 1.9, -0.82, dark],
    [0.05, 0.2, 0.05, -0.13, 2.0, -0.84, antler], // antler stems
    [0.05, 0.2, 0.05, 0.13, 2.0, -0.84, antler],
    [0.28, 0.05, 0.34, -0.34, 2.13, -0.86, antler], // palmate antlers
    [0.28, 0.05, 0.34, 0.34, 2.13, -0.86, antler],
    [0.1, 0.05, 0.12, -0.5, 2.13, -0.98, antler], // tines
    [0.1, 0.05, 0.12, 0.5, 2.13, -0.98, antler],
    [0.1, 0.05, 0.12, -0.46, 2.13, -0.68, antler],
    [0.1, 0.05, 0.12, 0.46, 2.13, -0.68, antler],
    [0.12, 0.84, 0.12, -0.2, 0.5, -0.42, leg], // front legs
    [0.12, 0.84, 0.12, 0.2, 0.5, -0.42, leg],
    [0.14, 0.84, 0.15, -0.21, 0.5, 0.5, leg], // hind legs
    [0.14, 0.84, 0.15, 0.21, 0.5, 0.5, leg],
    [0.14, 0.08, 0.17, -0.2, 0.04, -0.43, hoof], // hooves
    [0.14, 0.08, 0.17, 0.2, 0.04, -0.43, hoof],
    [0.16, 0.08, 0.18, -0.21, 0.04, 0.5, hoof],
    [0.16, 0.08, 0.18, 0.21, 0.04, 0.5, hoof],
    [0.1, 0.16, 0.08, 0, 1.38, 0.92, dark], // tail
  ];
}
