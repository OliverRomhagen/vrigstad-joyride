// Moose (älg) around Vrigstad (#33): a handful stream in near the lake and along the roads as the player moves, graze,
// amble a little, and keep out of water, buildings, Skroten's yard and the carriageway. Plain data and rules, no three.js or DOM:
// render/moose-mesh.ts draws them. All rolls come from the herd's own seeded stream, as the cats' and the yard dog's do.

import { SLIDE_TURNS, slideProbe } from '#game/sim/slide-step';
import { insideBounds } from '#world/bounds';
import type { WorldBounds } from '#world/data';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';
import type { NearestRoad } from '#world/roads';
import { MOOSE_HALF_LENGTH_M } from './cast/moose';
import { bodyRadius, bodyReach, type CarBody, nearestBetweenSpines } from './sim/car-body';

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
  /** where it is bolting to after a car shoved it where it can't stand; unset otherwise */
  escape?: MooseEscape;
}

/** A shoved moose's way out: the spot it heads for, and how it is getting on. */
export interface MooseEscape extends Point {
  /** a spot is chosen: x and z hold it */
  set: boolean;
  /** the probe directions it found blocked, one bit each, so it looks the other ways */
  blocked: number;
  /** the probe direction of the spot it heads for */
  dir: number;
  /** distance to the spot at the last step (m), to see that it gets nearer */
  left: number;
  /** s until it looks again, with no spot in reach */
  wait: number;
}

/** What the herd reads from the rest of the game. */
export interface MooseDeps {
  inWater(x: number, z: number): boolean;
  nearestRoad(x: number, z: number, out?: NearestRoad): NearestRoad;
  collide(o: Point, r: number): boolean; // pushes o out of solids, the buildings included; true when it hit one
  nearHouse(x: number, z: number): boolean; // in the village (buildings only, not trees or fences): no moose spawn there
  nearYard(x: number, z: number, withinM: number): boolean; // in Skroten's yard, or this close to its fence: no moose go there
  bounds: WorldBounds;
  coarse: boolean; // touch screen: fewer moose
  cars: readonly CarBody[];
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
export const MOOSE_R_M = 0.8; // half as wide as a moose collides (m); its length is the drawn bull's, nose to tail
export const WALK_MS = 1.2; // ambling (m/s)
export const FLEE_MS = 7; // bolting from a car (m/s)
const GRAZE_S = 4,
  GRAZE_SPREAD_S = 6, // grazing lasts this long and up to this much more (s)
  WALK_S = 3,
  WALK_SPREAD_S = 4; // walking lasts this long and up to this much more (s)
export const FLEE_S = 4; // how long a hit moose bolts for (s)
export const HIT_COOL_S = 1.5; // how long one moose waits before it can be hit again (s)
/** The share of a car's speed it keeps after it hits a moose (0–1): a hard, brake-like slowdown. */
export const MOOSE_HIT_KEEP = 0.55;
export const SHORE_BAND_M = 18; // how near water counts as lakeside (m)
const SHORE_PROBES = 8,
  SHORE_STEP_M = 3; // directions probed for water, and the step along each (m)
export const ROAD_BAND_M = 12, // how near a road counts as roadside (m)
  ROAD_KEEP_M = 2.5; // how far off the carriageway edge to stay (m)
export const YARD_KEEP_M = 2, // how far off Skroten's fence to stay, so its nose stays out of the open gate too (m)
  YARD_SPAWN_KEEP_M = 20; // and how far off it to spawn (m)
const BOUNDS_MARGIN_M = 10; // spawns stay at least this far inside the world's bounds (m)
const TURN_RAD_S = 4; // how fast a moose turns (rad/s)
const PHASE_RAD_PER_M = 1.6; // leg cycle per metre walked (rad)
const ESCAPE_PROBES = 12,
  ESCAPE_STEP_M = 1,
  ESCAPE_REACH_M = 16; // a moose a car shoved where it can't stand looks this many ways, this far apart and out to this far (m), past the far side of a road or the end of a short bridge
const ESCAPE_WAIT_S = 0.5; // with no spot in reach, it looks again after this long (s)
const ESCAPE_GAIN = 0.25; // a step that brings it less than this share of a step nearer is blocked: it looks another way
const MOOSE_SIZE_MIN = 0.9,
  MOOSE_SIZE_SPREAD = 0.25; // each moose is 0.9–1.15 times its parts' size, rolled on spawn

const _near: NearestRoad = { d: 1e9, ri: -1 },
  _probe = { x: 0, z: 0 },
  _step = { x: 0, z: 0 }, // where a walking moose's step lands, apart from _probe, which canStand moves
  _onCar = { x: 0, z: 0 },
  _onMoose = { x: 0, z: 0 },
  // the moose being checked, as a body like a car's: a capsule along its heading, as long as the drawn bull
  _mooseSpec = { lengthM: 0, widthM: 2 * MOOSE_R_M },
  _mooseBody: CarBody = { x: 0, z: 0, h: 0, T: _mooseSpec };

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
    // only a car's shove puts a moose where it can't stand (walk never steps there): every step from the road or the
    // water would fail canStand too, so it bolts out to the nearest spot it can stand on first, grazing or not, before
    // the traffic hits it again
    if (!this.canStand(m.x, m.z)) this.escape(m, FLEE_MS, dt);
    else if (m.escape) m.escape = undefined;
    else if (m.state === MooseState.GRAZE) {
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

  // a car's body overlapping the moose's, nose to tail: pushed clear, and once per cooldown it bolts away from the car
  // and is reported
  private hitCars(m: Moose) {
    const { g } = this,
      half = MOOSE_HALF_LENGTH_M * m.size;
    _mooseBody.x = m.x;
    _mooseBody.z = m.z;
    _mooseBody.h = m.h;
    _mooseSpec.lengthM = 2 * half;
    for (const c of g.cars) {
      const reach = bodyReach(c) + bodyRadius(c) + half + MOOSE_R_M;
      if (Math.abs(m.x - c.x) > reach || Math.abs(m.z - c.z) > reach) continue;
      nearestBetweenSpines(c, _mooseBody, _onCar, _onMoose);
      const ex = _onMoose.x - _onCar.x,
        ez = _onMoose.z - _onCar.z,
        d = Math.hypot(ex, ez),
        apart = bodyRadius(c) + MOOSE_R_M;
      if (d >= apart) continue;
      // the contact normal, away from the car; straight behind it if the moose is at the very middle
      const nx = d > 0.01 ? ex / d : -Math.sin(c.h),
        nz = d > 0.01 ? ez / d : Math.cos(c.h),
        clear = d > 0.01 ? apart - d : apart;
      m.x += nx * clear;
      m.z += nz * clear;
      _mooseBody.x = m.x; // the next car meets it where this one left it
      _mooseBody.z = m.z;
      if (m.hitCool > 0) continue;
      m.hitCool = HIT_COOL_S;
      m.want = m.h = Math.atan2(nx, -nz); // bolts away from the car
      // turned to bolt, its rump can swing back into the car: pushed clear once more, the same way, at its new heading
      _mooseBody.h = m.h;
      nearestBetweenSpines(c, _mooseBody, _onCar, _onMoose);
      const bx = _onMoose.x - _onCar.x,
        bz = _onMoose.z - _onCar.z,
        bd = Math.hypot(bx, bz);
      if (bd < apart) {
        const bn = bd > 0.01 ? (apart - bd) / bd : 0;
        m.x += bd > 0.01 ? bx * bn : nx * apart;
        m.z += bd > 0.01 ? bz * bn : nz * apart;
      }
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
      slideProbe(_step, ox, oz, m.h, turn, step);
      if (!this.canStand(_step.x, _step.z)) continue;
      m.x = _step.x;
      m.z = _step.z;
      break;
    }
    const moved = Math.hypot(m.x - ox, m.z - oz);
    if (moved > step * 0.2) {
      m.h = wrap(m.h + wrap(Math.atan2(m.x - ox, -(m.z - oz)) - m.h) * Math.min(1, dt * TURN_RAD_S));
      m.phase += moved * PHASE_RAD_PER_M;
    } else if (!moved) m.want = wrap(m.want + (this.rnd() < 0.5 ? 1 : -1) * Math.PI * 0.5); // blocked: turn away
    m.speed = moved / dt;
  }

  // a step at `speed` straight towards the nearest spot it can stand on, through the water or across the carriageway it
  // was shoved onto; solids still push it out. A step that gets it no nearer (a railing, a parked car in the way) rules
  // that way out and sends it to the nearest spot another way; with none in reach it stays put and, a moment later,
  // looks every way again, until it despawns
  private escape(m: Moose, speed: number, dt: number) {
    m.escape ??= { x: 0, z: 0, set: false, blocked: 0, dir: 0, left: Infinity, wait: 0 };
    const e = m.escape,
      step = speed * dt;
    m.speed = 0;
    if (!e.set) {
      e.wait -= dt;
      if (e.wait > 0) return;
      e.dir = this.nearestStand(m.x, m.z, e.blocked, e);
      if (e.dir < 0) {
        e.blocked = 0;
        e.wait = ESCAPE_WAIT_S;
        return;
      }
      e.set = true;
      e.left = Infinity;
    }
    const ox = m.x,
      oz = m.z,
      dx = e.x - ox,
      dz = e.z - oz,
      d = Math.hypot(dx, dz);
    if (d > e.left - step * ESCAPE_GAIN) {
      e.set = false; // blocked since the last step: another way
      e.blocked |= 1 << e.dir;
      return;
    }
    e.left = d;
    const s = Math.min(step, d);
    m.want = Math.atan2(dx, -dz);
    m.h = wrap(m.h + wrap(m.want - m.h) * Math.min(1, dt * TURN_RAD_S));
    _probe.x = ox + (dx / d) * s;
    _probe.z = oz + (dz / d) * s;
    this.g.collide(_probe, MOOSE_R_M);
    m.x = _probe.x;
    m.z = _probe.z;
    const moved = Math.hypot(m.x - ox, m.z - oz);
    m.phase += moved * PHASE_RAD_PER_M;
    m.speed = moved / dt;
  }

  // the nearest spot within ESCAPE_REACH_M of (x, z) where a moose may stand, in a probe direction not set in `blocked`,
  // into out; returns that direction, or -1 when there is none
  private nearestStand(x: number, z: number, blocked: number, out: Point) {
    for (let d = ESCAPE_STEP_M; d <= ESCAPE_REACH_M; d += ESCAPE_STEP_M)
      for (let i = 0; i < ESCAPE_PROBES; i++) {
        if (blocked & (1 << i)) continue;
        const a = (i / ESCAPE_PROBES) * Math.PI * 2,
          px = x + Math.sin(a) * d,
          pz = z - Math.cos(a) * d;
        if (!this.canStand(px, pz)) continue;
        out.x = px;
        out.z = pz;
        return i;
      }
    return -1;
  }

  // dry, inside the bounds, out of Skroten, clear of solids and off the carriageway: where a moose may stand
  private canStand(x: number, z: number) {
    const g = this.g;
    if (!insideBounds(g.bounds, x, z, 2) || g.inWater(x, z) || g.nearYard(x, z, YARD_KEEP_M)) return false;
    const near = g.nearestRoad(x, z, _near);
    if (near.ri >= 0 && near.d <= ROAD_KEEP_M) return false;
    _probe.x = x;
    _probe.z = z;
    return !g.collide(_probe, MOOSE_R_M);
  }

  // a spot for a moose: dry, open, in bounds, off the carriageway, away from houses, and lakeside or roadside
  private habitat(x: number, z: number) {
    const g = this.g;
    if (!insideBounds(g.bounds, x, z, BOUNDS_MARGIN_M) || g.inWater(x, z)) return false;
    if (g.nearYard(x, z, YARD_SPAWN_KEEP_M)) return false;
    if (g.nearHouse(x, z)) return false; // in the village: moose turn up outside it, not on Torget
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
