// The Rapier trial (#54, ?lab=rapier, docs/rapier-trial.md): one Rapier world beside the game's own collisions, which
// stay in charge. The ground and the buildings' walls are fixed shapes; the cars and the player are shapes the game
// moves, so driving and walking feel as they do; street furniture is bodies that a car knocks over. Pure: no
// three.js, no DOM. The Rapier module is passed in, so the page decides how it is loaded.
import type RAPIER from '@dimforge/rapier3d-compat';
import { type BuildingShape, forEachBuilding } from '../../world/buildings';
import type { WorldData } from '../../world/data';
import type { Heightfield } from '../../world/heightfield';
import { bodyRadius, bodyReach, type CarBody, PERSON_RADIUS_M, spineAhead, spineHalf } from './car-body';
import { PHYSICS } from './physics-tunables';

export type Rapier = typeof RAPIER;
type Body = InstanceType<Rapier['RigidBody']>;
/** the terrain's elevation grid, which its drawn mesh is built from (src/world/mesh/terrain.ts) */
type Ground = Pick<Heightfield, 'samples' | 'sampleCoord' | 'sampleHeight' | 'heightAt'>;

/** Rapier steps at this fixed time step, whatever the frame rate, catching up when a frame is long (s) */
export const PHYSICS_STEP_S = 1 / 60;
/** the most steps one frame catches up; a longer stall is dropped rather than run all at once */
const MAX_STEPS_PER_FRAME = 4;
/** the walls reach this far below the lowest corner, so nothing slips under one on a slope (m) */
const WALL_FOOT_M = 1;
/** half the height of the player's capsule's straight part: with PERSON_RADIUS_M, a person 1.8 m tall (m) */
const PLAYER_HALF_HEIGHT_M = 0.5;
/** a car or the player that moves further than this in one frame was put there, not driven: it jumps, unswept (m) */
const TELEPORT_M = 8;
// gravity, and how near and how far for the props, are in PHYSICS (physics-tunables.ts), so the console can change them
/** the knocked props are checked for respawning once every this many steps: a second */
const RESPAWN_CHECK_STEPS = 60;
/**
 * a knocked prop goes back on its stand only when no car, and no loose prop that stays down, is within this of where it
 * will stand (m)
 */
const STAND_CLEAR_M = 0.5;
/** props are found by a grid of cells this size (m) */
const PROP_CELL_M = 16;
/** cell keys are numbers: (column + offset) * stride + row + offset, for any column and row within ±offset */
const CELL_OFFSET = 1024,
  CELL_STRIDE = 2048;

/** Something that falls over: a box of its size standing on the ground at (x, z), turned rotationY about the vertical. */
export interface PropSpec {
  x: number;
  z: number;
  /** the height of the ground it stands on, as it is drawn: curbs and road lifts included (m) */
  baseY: number;
  rotationY: number;
  widthM: number;
  depthM: number;
  heightM: number;
  massKg: number;
  /**
   * More boxes on the same body, beside the main one: a lamp's arm. Each is centred (x, y, z) from the main box's middle,
   * in the prop's own frame (z its front, as the model's), half `hx` by `hy` by `hz` across, and weighs `massKg`.
   */
  parts?: readonly { x: number; y: number; z: number; hx: number; hy: number; hz: number; massKg: number }[];
  /**
   * Round, lying on its side: a cylinder `heightM` across and `widthM` long, its axis along its own x, so it rolls once
   * knocked, slowed by PHYSICS.ROLL_DAMPING_PER_S. A round bale.
   */
  round?: true;
}

/** Where a prop is: its middle and its rotation as a quaternion. */
export interface PropPose {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
}

export interface PhysicsWorldOptions {
  data: WorldData;
  heightfield: Ground;
  props: readonly PropSpec[];
}

/** Where a car or the player is to be at the end of this frame's steps, and where it was at the end of the last. */
interface Target {
  x: number;
  y: number;
  z: number;
  /** the turn about the vertical; NaN for the player, who isn't turned */
  angle: number;
  fromX: number;
  fromY: number;
  fromZ: number;
  fromAngle: number;
  /** whether it is to move this frame */
  moving: boolean;
  /** a car's capsule: its radius and half its straight part, for finding the props it is about to hit (m); 0 for the player */
  radius: number;
  spine: number;
  /** how far the middle of a car's capsule lies ahead of its origin, along its length (m): car-body.ts's spineAhead */
  ahead: number;
  /** the body it steers, so the loops over the targets need no map entries */
  body: Body;
  /** which way it moves across the ground this frame, a unit vector; 0, 0 when it stands still */
  dirX: number;
  dirZ: number;
  /** what the props it pushed have pushed back, against its move, since `takePushBack` last read it (N·s) */
  pushBackNs: number;
}

const _v = { x: 0, y: 0, z: 0 };
const _f = { x: 0, y: 0, z: 0 };
/** a prop tells of the touches it starts, which knock others loose, and of the forces in them, which slow a car */
const PROP_EVENTS = (R: Rapier) => R.ActiveEvents.COLLISION_EVENTS | R.ActiveEvents.CONTACT_FORCE_EVENTS;

/**
 * A car's speed (m/s) once the props it pushed have pushed back `pushBackNs` against its move (N·s), the car weighing
 * `carKg`: slowed toward a stop, never turned round.
 */
export function speedAfterPushBack(v: number, pushBackNs: number, carKg: number) {
  const slowed = Math.abs(v) - pushBackNs / carKg;
  return slowed <= 0 ? 0 : Math.sign(v) * slowed;
}
/** a quarter turn about z, which lays Rapier's upright cylinder along x */
const Z_TO_X = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const _q = { x: 0, y: 0, z: 0, w: 1 }; // yaw's: Rapier copies a rotation as it's given, so one serves every call

/**
 * One Rapier world for the village. `follow` moves the cars and the player to where the game put them and brings the
 * props near the cars into the world, `step` runs the simulation for a frame, and `propPose` reads where a prop has gone.
 */
export class PhysicsWorld {
  /** the props in Rapier's world, by index: the ones a car has come near */
  readonly joined: number[] = [];
  /** the props knocked loose and not yet back on their stands, by index, in the order they came loose */
  readonly loosened: number[] = [];
  private readonly R: Rapier;
  private readonly world: InstanceType<Rapier['World']>;
  private readonly heightAt: (x: number, z: number) => number;
  private readonly props: readonly PropSpec[];
  /** each prop's reach from its middle across the ground: half its footprint's diagonal (m) */
  private readonly reachByProp: Float64Array;
  /**
   * how far any corner of each prop's body, its `parts` included, is from its middle (m): what it can reach across the
   * ground whichever way it lies. A 6.5 m lamp on its side reaches over 3 m, where `reachByProp` says 0.14
   */
  private readonly bodyReachByProp: Float64Array;
  private readonly propBodies: (Body | null)[];
  /** whether each prop has been knocked loose: anchored where it stands until a car touches it */
  private readonly looseByProp: Uint8Array;
  /** 1 while `respawnFarAway` holds that the prop may go back, within one check; 0 otherwise */
  private readonly goesBackByProp: Uint8Array;
  /** the step each loose prop was knocked at */
  private readonly looseAtStepByProp: Uint32Array;
  /** where the player is, on foot or in a car: a prop in sight of it isn't put back */
  private viewerX = 0;
  private viewerZ = 0;
  /** which prop each joined prop's collider belongs to, by the collider's handle */
  private readonly propByCollider = new Map<number, number>();
  private readonly events: InstanceType<Rapier['EventQueue']>;
  private readonly ray: InstanceType<Rapier['Ray']>;
  private readonly propCells = new Map<number, number[]>();
  private readonly carBodies = new Map<CarBody, Body>();
  /** the car each car's collider belongs to, by the collider's handle */
  private readonly carByCollider = new Map<number, CarBody>();
  private readonly playerBody: Body;
  private readonly seen = new Set<CarBody>();
  private readonly targets = new Map<Body, Target>();
  private carry = 0;
  private stepCount = 0;
  private lastStepMs = 0;

  constructor(R: Rapier, { data, heightfield, props }: PhysicsWorldOptions) {
    this.R = R;
    this.heightAt = (x, z) => heightfield.heightAt(x, z);
    this.props = props;
    this.reachByProp = Float64Array.from(props, p => Math.hypot(p.widthM, p.depthM) / 2);
    this.bodyReachByProp = Float64Array.from(props, p => {
      let reach = Math.hypot(p.widthM, p.heightM, p.depthM) / 2;
      for (const part of p.parts ?? [])
        reach = Math.max(
          reach,
          Math.hypot(Math.abs(part.x) + part.hx, Math.abs(part.y) + part.hy, Math.abs(part.z) + part.hz),
        );
      return reach;
    });
    this.propBodies = props.map(() => null);
    this.looseByProp = new Uint8Array(props.length);
    this.goesBackByProp = new Uint8Array(props.length);
    this.looseAtStepByProp = new Uint32Array(props.length);
    props.forEach((p, i) => {
      const key = cellKey(Math.floor(p.x / PROP_CELL_M), Math.floor(p.z / PROP_CELL_M)),
        cell = this.propCells.get(key);
      if (cell) cell.push(i);
      else this.propCells.set(key, [i]);
    });
    this.world = new R.World({ x: 0, y: -PHYSICS.GRAVITY, z: 0 });
    this.world.timestep = PHYSICS_STEP_S;
    this.events = new R.EventQueue(true);
    this.ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    const fixed = this.world.createRigidBody(R.RigidBodyDesc.fixed());
    const ground = groundTriangles(heightfield);
    this.world.createCollider(R.ColliderDesc.trimesh(ground.vertices, ground.indices), fixed);
    const walls = wallTriangles(data, heightfield);
    if (walls.indices.length) this.world.createCollider(R.ColliderDesc.trimesh(walls.vertices, walls.indices), fixed);
    this.playerBody = this.world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -1000, 0), // out of the way until `follow` places it
    );
    this.world.createCollider(R.ColliderDesc.capsule(PLAYER_HALF_HEIGHT_M, PERSON_RADIUS_M), this.playerBody);
    this.world.step(); // ray casts read the broad phase, which a step builds: one now, so they work before the first frame
  }

  /** the time the last frame's steps took (ms) */
  get stepMs() {
    return this.lastStepMs;
  }

  /** how many steps have run since the world was built */
  get steps() {
    return this.stepCount;
  }

  /**
   * Moves the cars and the player to where the game put them this frame, and brings the props near the cars into the
   * world. The player pushes what is loose but knocks nothing loose: walking past a mailbox leaves it standing.
   */
  follow(cars: readonly CarBody[], player: { x: number; z: number } | null, viewer: { x: number; z: number }) {
    const { R, seen } = this;
    this.viewerX = viewer.x;
    this.viewerZ = viewer.z;
    seen.clear();
    for (const car of cars) {
      seen.add(car);
      let body = this.carBodies.get(car);
      // the capsule the game's own collisions give the car (car-body.ts), so the two agree on where its body is
      const r = bodyRadius(car),
        half = Math.max(0.01, spineHalf(car)),
        ahead = spineAhead(car);
      if (!body) {
        body = this.world.createRigidBody(
          R.RigidBodyDesc.kinematicPositionBased().setTranslation(car.x, this.heightAt(car.x, car.z) + r, car.z),
        );
        // a capsule lies along the body's z, and the body turns so that z points where the car does; a model whose body
        // sits off its origin has its capsule that far along z too
        const collider = this.world.createCollider(
          R.ColliderDesc.capsule(half, r)
            .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 })
            .setTranslation(0, 0, ahead),
          body,
        );
        this.carBodies.set(car, body);
        this.carByCollider.set(collider.handle, car);
      }
      // the game's heading h points the car at (sin h, -cos h); a turn of π - h about y takes z there
      const target = this.aim(body, car.x, this.heightAt(car.x, car.z) + r, car.z, Math.PI - car.h);
      target.radius = r;
      target.spine = half;
      target.ahead = ahead;
      // a parked car has joined what is near it already. Near is from the car's body, not its middle: a long car's
      // nose would otherwise be past a prop before a short join distance brought it into the world
      if (target.moving) this.joinNear(car.x, car.z, bodyReach(car));
    }
    for (const car of this.carBodies.keys()) {
      const body = this.carBodies.get(car);
      if (body && !seen.has(car)) {
        for (let k = 0; k < body.numColliders(); k++) this.carByCollider.delete(body.collider(k).handle);
        this.world.removeRigidBody(body);
        this.carBodies.delete(car);
        this.targets.delete(body);
      }
    }
    if (player) {
      const y = this.heightAt(player.x, player.z) + PERSON_RADIUS_M + PLAYER_HALF_HEIGHT_M;
      this.aim(this.playerBody, player.x, y, player.z, Number.NaN);
    } else this.aim(this.playerBody, 0, -1000, 0, Number.NaN); // in a car: out of the way
  }

  /** Runs the steps this frame's time asks for; returns how many ran. */
  step(dt: number, now: () => number = () => 0) {
    const t0 = now();
    this.carry = Math.min(this.carry + dt, PHYSICS_STEP_S * MAX_STEPS_PER_FRAME);
    const steps = Math.floor(this.carry / PHYSICS_STEP_S + 1e-9);
    this.carry -= steps * PHYSICS_STEP_S;
    if (this.world.gravity.y !== -PHYSICS.GRAVITY) {
      this.world.gravity = { x: 0, y: -PHYSICS.GRAVITY, z: 0 };
      // a change of gravity wakes nothing by itself: a prop asleep in mid-air at zero gravity would stay there
      for (const i of this.loosened) this.propBodies[i]?.wakeUp();
    }
    // Each car and the player cover this frame's move evenly over its steps: Rapier gives a kinematic body the whole
    // move in the first step it's told of, so at 30 fps a car would hit a mailbox at twice its speed, then stand still.
    for (const t of this.targets.values()) {
      const dx = t.moving ? t.x - t.fromX : 0,
        dz = t.moving ? t.z - t.fromZ : 0,
        d = Math.hypot(dx, dz);
      t.dirX = d > 0 ? dx / d : 0;
      t.dirZ = d > 0 ? dz / d : 0;
    }
    for (let k = 1; k <= steps; k++) {
      const f = k / steps;
      for (const t of this.targets.values()) {
        if (!t.moving) continue;
        const { body } = t;
        _v.x = t.fromX + (t.x - t.fromX) * f;
        _v.y = t.fromY + (t.y - t.fromY) * f;
        _v.z = t.fromZ + (t.z - t.fromZ) * f;
        body.setNextKinematicTranslation(_v);
        if (Number.isNaN(t.angle)) continue;
        const turn = Math.atan2(Math.sin(t.angle - t.fromAngle), Math.cos(t.angle - t.fromAngle)), // the short way round
          angle = t.fromAngle + turn * f;
        body.setNextKinematicRotation(yaw(angle));
        // a prop this step's move takes the car into comes loose first, so the car pushes it rather than meeting an
        // anchored box it is already inside of, which Rapier pushes out sideways: at speed, or a glancing hit, it passed through
        this.loosenAhead(_v.x, _v.z, angle, t, Math.hypot(t.x - t.fromX, t.z - t.fromZ) / steps);
      }
      this.world.step(this.events);
      this.events.drainCollisionEvents(this.loosenTouched);
      this.events.drainContactForceEvents(this.addPushBack);
      if (++this.stepCount % RESPAWN_CHECK_STEPS === 0) this.respawnFarAway();
    }
    if (steps > 0)
      for (const t of this.targets.values())
        if (t.moving) {
          t.moving = false;
          t.fromX = t.x;
          t.fromY = t.y;
          t.fromZ = t.z;
          t.fromAngle = t.angle;
        }
    this.lastStepMs = now() - t0;
    return steps;
  }

  /** How many props are awake: moving, or settling. */
  get awakeProps() {
    let n = 0;
    for (const i of this.loosened) if (this.isAwake(i)) n++;
    return n;
  }

  /**
   * How hard the props `car` pushed have pushed back against its move since this was last asked, and forgets it (N·s):
   * the impulse it handed them, along its way. Rapier moves the cars as the game says, so the game takes this off its speed.
   */
  takePushBack(car: CarBody) {
    const body = this.carBodies.get(car),
      t = body && this.targets.get(body);
    if (!t) return 0;
    const ns = t.pushBackNs;
    t.pushBackNs = 0;
    return ns;
  }

  /** Whether prop i has been knocked loose and isn't back on its stand. Until then it stands, anchored, where it is drawn. */
  isLoose(i: number) {
    return this.looseByProp[i] === 1;
  }

  /** Whether prop i is loose and awake: moving, or settling. A sleeping prop stays where it last came to rest. */
  isAwake(i: number) {
    const body = this.propBodies[i];
    return !!body && this.looseByProp[i] === 1 && !body.isSleeping(); // an anchored body never says it sleeps
  }

  /** Writes where prop i is into `out`: where Rapier has it, or where it stands if it hasn't joined. */
  propPose(i: number, out: PropPose) {
    const body = this.propBodies[i];
    if (!body) {
      const p = this.props[i],
        q = yaw(p.rotationY);
      out.x = p.x;
      out.y = p.baseY + p.heightM / 2;
      out.z = p.z;
      out.qx = q.x;
      out.qy = q.y;
      out.qz = q.z;
      out.qw = q.w;
      return out;
    }
    const t = body.translation(),
      q = body.rotation();
    out.x = t.x;
    out.y = t.y;
    out.z = t.z;
    out.qx = q.x;
    out.qy = q.y;
    out.qz = q.z;
    out.qw = q.w;
    return out;
  }

  /** The first thing along a line from (x, y, z) in direction (dx, dy, dz), up to `maxM`: how far along it is (m), or null. */
  castRay(x: number, y: number, z: number, dx: number, dy: number, dz: number, maxM: number) {
    const { ray } = this;
    ray.origin.x = x;
    ray.origin.y = y;
    ray.origin.z = z;
    ray.dir.x = dx;
    ray.dir.y = dy;
    ray.dir.z = dz;
    const hit = this.world.castRay(ray, maxM, true);
    return hit ? hit.timeOfImpact : null;
  }

  dispose() {
    this.events.free(); // the queue is Rapier's memory too, and the world doesn't own it
    this.world.free();
  }

  /**
   * Where `body` is to be at the end of this frame's steps; `angle` about the vertical, NaN to leave it unturned. One
   * that hasn't moved stays still, and one moved further than TELEPORT_M jumps there at once: swept over the steps, a
   * respawn would cross the village at thousands of m/s and launch whatever it touched. One told of for the first time
   * is put there for the same reason: the player's body waits far below the ground until then.
   */
  private aim(body: Body, x: number, y: number, z: number, angle: number) {
    let t = this.targets.get(body);
    if (!t) {
      t = {
        x,
        y,
        z,
        angle,
        fromX: x,
        fromY: y,
        fromZ: z,
        fromAngle: angle,
        moving: false,
        radius: 0,
        spine: 0,
        ahead: 0,
        body,
        dirX: 0,
        dirZ: 0,
        pushBackNs: 0,
      };
      this.targets.set(body, t);
      _v.x = x;
      _v.y = y;
      _v.z = z;
      body.setTranslation(_v, true);
      // turned as it starts: it only turns as it moves after this, so a parked car would keep a capsule along z
      if (!Number.isNaN(angle)) body.setRotation(yaw(angle), true);
      return t;
    }
    if (Math.hypot(x - t.fromX, y - t.fromY, z - t.fromZ) > TELEPORT_M) {
      _v.x = x;
      _v.y = y;
      _v.z = z;
      body.setTranslation(_v, true);
      if (!Number.isNaN(angle)) body.setRotation(yaw(angle), true);
      t.fromX = t.x = x;
      t.fromY = t.y = y;
      t.fromZ = t.z = z;
      t.fromAngle = t.angle = angle;
      t.moving = false;
      return t;
    }
    t.moving = x !== t.fromX || y !== t.fromY || z !== t.fromZ || (!Number.isNaN(angle) && angle !== t.fromAngle);
    t.x = x;
    t.y = y;
    t.z = z;
    t.angle = angle;
    return t;
  }

  /** Brings every prop within PHYSICS.PROP_JOIN_M of a car at (x, z), whose body reaches `reach` from there, into the world. */
  private joinNear(x: number, z: number, reach: number) {
    const join = PHYSICS.PROP_JOIN_M + reach,
      c0 = Math.floor((x - join) / PROP_CELL_M),
      c1 = Math.floor((x + join) / PROP_CELL_M),
      r0 = Math.floor((z - join) / PROP_CELL_M),
      r1 = Math.floor((z + join) / PROP_CELL_M);
    for (let c = c0; c <= c1; c++)
      for (let r = r0; r <= r1; r++) {
        const cell = this.propCells.get(cellKey(c, r));
        if (!cell) continue;
        for (const i of cell) {
          const p = this.props[i];
          if (!this.propBodies[i] && Math.hypot(p.x - x, p.z - z) < join) this.join(i);
        }
      }
  }

  /**
   * Knocks loose every anchored prop the car's capsule, at (x, z) turned `angle`, comes within `margin` of: the car's
   * move in one step, so the prop is loose the step before the car reaches it.
   */
  private loosenAhead(x: number, z: number, angle: number, car: Target, margin: number) {
    // the capsule's z axis, turned by `angle` about the vertical, is (sin angle, cos angle); its middle is `ahead` along it
    const ux = Math.sin(angle),
      uz = Math.cos(angle),
      reach = car.spine + car.radius + margin;
    x += ux * car.ahead;
    z += uz * car.ahead;
    const c0 = Math.floor((x - reach - 2) / PROP_CELL_M),
      c1 = Math.floor((x + reach + 2) / PROP_CELL_M),
      r0 = Math.floor((z - reach - 2) / PROP_CELL_M),
      r1 = Math.floor((z + reach + 2) / PROP_CELL_M);
    for (let c = c0; c <= c1; c++)
      for (let r = r0; r <= r1; r++) {
        const cell = this.propCells.get(cellKey(c, r));
        if (!cell) continue;
        for (const i of cell) {
          if (!this.propBodies[i] || this.looseByProp[i]) continue;
          if (this.gapToCar(i, x, z, ux, uz, car) < margin) this.setLoose(i);
        }
      }
  }

  /**
   * How far prop i's stand is from a car's capsule across the ground (m), below zero when they overlap: the capsule's
   * middle at (x, z), its length along (ux, uz).
   */
  private gapToCar(i: number, x: number, z: number, ux: number, uz: number, car: Target) {
    const p = this.props[i],
      along = Math.max(-car.spine, Math.min(car.spine, (p.x - x) * ux + (p.z - z) * uz));
    return Math.hypot(p.x - (x + ux * along), p.z - (z + uz * along)) - car.radius - this.reachByProp[i];
  }

  /**
   * Whether no car's body is within STAND_CLEAR_M of where prop i will stand: anchored inside a car's capsule it would be
   * thrown out when the car next moves.
   */
  private standIsClearOfCars(i: number) {
    for (const t of this.targets.values()) {
      if (Number.isNaN(t.angle)) continue; // the player, whose distance respawnFarAway has checked
      // where the car is to be at the end of this frame, as loosenAhead reads its capsule
      const ux = Math.sin(t.angle),
        uz = Math.cos(t.angle);
      if (this.gapToCar(i, t.x + ux * t.ahead, t.z + uz * t.ahead, ux, uz, t) < STAND_CLEAR_M) return false;
    }
    return true;
  }

  /**
   * Whether no loose prop that stays down lies within STAND_CLEAR_M of where prop i will stand: touching one, it would be
   * knocked loose again at once. One that goes back in the same check (`goesBackByProp`) is out of the way by then.
   */
  private standIsClearOfProps(i: number) {
    const p = this.props[i];
    for (const j of this.loosened) {
      const other = j === i || this.goesBackByProp[j] ? null : this.propBodies[j];
      if (!other) continue;
      const at = other.translation();
      // across the ground and up: one lying on a roof over the stand isn't in its way. The loose one by all its body may
      // reach from its middle, as it lies any way round: a fallen lamp's pole can lie across a stand 3 m from its middle.
      // That takes in stands beside it that it doesn't touch, which then wait for it for nothing
      if (
        Math.hypot(at.x - p.x, at.z - p.z) < this.reachByProp[i] + this.bodyReachByProp[j] + STAND_CLEAR_M &&
        at.y - this.bodyReachByProp[j] < p.baseY + p.heightM + STAND_CLEAR_M
      )
        return false;
    }
    return true;
  }

  /**
   * Puts prop i in the world, anchored exactly where it is drawn, as a mailbox on its post: fixed, so it neither settles
   * nor tips on a slope, until a car reaches it (`loosenAhead`) or a loose prop touches it (`loosenTouched`).
   */
  private join(i: number) {
    const { R } = this,
      p = this.props[i];
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.fixed()
        .setTranslation(p.x, p.baseY + p.heightM / 2, p.z)
        .setRotation(yaw(p.rotationY)),
    );
    const collider = this.world.createCollider(
      (p.round
        ? R.ColliderDesc.cylinder(p.widthM / 2, p.heightM / 2).setRotation(Z_TO_X) // Rapier's cylinder stands along y
        : R.ColliderDesc.cuboid(p.widthM / 2, p.heightM / 2, p.depthM / 2)
      )
        .setMass(p.massKg)
        .setActiveEvents(PROP_EVENTS(R))
        .setContactForceEventThreshold(0),
      body,
    );
    this.propByCollider.set(collider.handle, i);
    for (const part of p.parts ?? []) {
      const extra = this.world.createCollider(
        R.ColliderDesc.cuboid(part.hx, part.hy, part.hz)
          .setTranslation(part.x, part.y, part.z)
          .setMass(part.massKg)
          .setActiveEvents(PROP_EVENTS(R))
          .setContactForceEventThreshold(0),
        body,
      );
      this.propByCollider.set(extra.handle, i);
    }
    this.propBodies[i] = body;
    this.joined.push(i);
  }

  /** A touch began between two colliders: an anchored prop among them that a loose prop knocked comes loose too. */
  private readonly loosenTouched = (a: number, b: number, started: boolean) => {
    if (!started) return;
    const i = this.propByCollider.get(a),
      j = this.propByCollider.get(b);
    if (i !== undefined && j !== undefined) {
      if (this.looseByProp[i]) this.setLoose(j);
      else if (this.looseByProp[j]) this.setLoose(i);
    }
  };

  /**
   * A car and a prop pushed on each other this step: what the prop took, along the car's move, is held against the car.
   * Rapier's sign for the force depends on which collider it lists first, so the side the prop is on decides it.
   */
  private readonly addPushBack = (e: InstanceType<Rapier['TempContactForceEvent']>) => {
    const a = e.collider1(),
      b = e.collider2(),
      car = this.carByCollider.get(a) ?? this.carByCollider.get(b),
      i = this.propByCollider.get(a) ?? this.propByCollider.get(b),
      body = car && this.carBodies.get(car),
      t = body && this.targets.get(body),
      prop = i === undefined ? null : this.propBodies[i];
    if (!t || !prop || (t.dirX === 0 && t.dirZ === 0)) return;
    const f = e.totalForce(_f),
      along = Math.abs(f.x * t.dirX + f.z * t.dirZ) * PHYSICS_STEP_S,
      at = prop.translation(),
      ahead = (at.x - t.x) * t.dirX + (at.z - t.z) * t.dirZ;
    t.pushBackNs += ahead >= 0 ? along : -along; // one it backs into, or that hits it from behind, pushes it on
  };

  /**
   * Puts back on its stand, anchored, every prop knocked PHYSICS.PROP_RESPAWN_S ago that the player is far from and
   * whose stand is free of cars and of the loose props that stay down; one that isn't put back is tried again at the
   * next check. Props that lie on each other's stands go back together: waiting for each other, they never would.
   */
  private respawnFarAway() {
    const { R, loosened, goesBackByProp } = this,
      due = this.stepCount - PHYSICS.PROP_RESPAWN_S / PHYSICS_STEP_S,
      far = PHYSICS.PROP_RESPAWN_M;
    // first the ones that may go back, whatever lies on their stands
    let goingBack = 0;
    for (const i of loosened) {
      const body = this.propBodies[i];
      if (!body || this.looseAtStepByProp[i] > due) continue;
      const t = body.translation(),
        p = this.props[i];
      if (Math.hypot(t.x - this.viewerX, t.z - this.viewerZ) < far) continue;
      if (Math.hypot(p.x - this.viewerX, p.z - this.viewerZ) < far) continue; // nor where it reappears
      if (!this.standIsClearOfCars(i)) continue; // nor inside a car that is on its stand
      goesBackByProp[i] = 1;
      goingBack++;
    }
    // then not the ones with a prop that stays down on their stand; each one that stays may hold back another
    for (let held = true; held && goingBack > 0; ) {
      held = false;
      for (const i of loosened)
        if (goesBackByProp[i] && !this.standIsClearOfProps(i)) {
          goesBackByProp[i] = 0;
          goingBack--;
          held = true;
        }
    }
    if (!goingBack) return;
    for (let k = loosened.length - 1; k >= 0; k--) {
      const i = loosened[k],
        body = this.propBodies[i],
        p = this.props[i];
      if (!body || !goesBackByProp[i]) continue;
      goesBackByProp[i] = 0;
      body.setBodyType(R.RigidBodyType.Fixed, false);
      _v.x = p.x;
      _v.y = p.baseY + p.heightM / 2;
      _v.z = p.z;
      body.setTranslation(_v, false);
      body.setRotation(yaw(p.rotationY), false);
      this.looseByProp[i] = 0;
      loosened.splice(k, 1);
    }
  }

  private setLoose(i: number) {
    if (this.looseByProp[i]) return;
    this.looseByProp[i] = 1;
    this.looseAtStepByProp[i] = this.stepCount;
    this.loosened.push(i);
    const body = this.propBodies[i];
    if (!body) return;
    body.setBodyType(this.R.RigidBodyType.Dynamic, true);
    if (this.props[i].round) {
      // a car moved by the game can't be pushed back, so it hands a bale its own speed; this lets it roll a few metres, slowly
      body.setLinearDamping(PHYSICS.ROLL_DAMPING_PER_S);
      body.setAngularDamping(PHYSICS.ROLL_DAMPING_PER_S);
    }
    body.enableCcd(true); // thrown at 20 to 40 m/s, it would pass through a wall, which is one triangle thick
  }
}

const cellKey = (c: number, r: number) => (c + CELL_OFFSET) * CELL_STRIDE + r + CELL_OFFSET;

/** A turn of `angle` about the vertical, as a quaternion: the one scratch quaternion, used up by the next call. */
function yaw(angle: number) {
  _q.y = Math.sin(angle / 2);
  _q.w = Math.cos(angle / 2);
  return _q;
}

/**
 * The terrain as one triangle mesh, from the elevation grid alone, split along the same diagonal as its drawn mesh
 * (src/world/mesh/terrain.ts): about 15,000 triangles. The drawn mesh also refines the cells by the water, which would
 * take it to 230,000 triangles and Rapier's memory from 10 MB to 48 MB, so by the water Rapier's ground is the coarser one.
 */
function groundTriangles(field: Ground) {
  const n = field.samples,
    vertices = new Float32Array(n * n * 3),
    indices = new Uint32Array((n - 1) * (n - 1) * 6);
  for (let j = 0, v = 0; j < n; j++)
    for (let i = 0; i < n; i++, v += 3) {
      vertices[v] = field.sampleCoord(i);
      vertices[v + 1] = field.sampleHeight(i, j);
      vertices[v + 2] = field.sampleCoord(j);
    }
  for (let j = 0, t = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++, t += 6) {
      const k = j * n + i;
      indices.set([k, k + n, k + 1, k + 1, k + n, k + n + 1], t);
    }
  return { vertices, indices };
}

/** Every building's walls as one triangle mesh, from below its lowest corner up to its roof's edge. */
function wallTriangles(data: WorldData, heightfield: Pick<Heightfield, 'heightAt'>) {
  const vertices: number[] = [],
    indices: number[] = [];
  forEachBuilding(data, heightfield, ({ ring, yAt, base }: BuildingShape) => {
    const m = ring.length;
    for (let i = 0; i < m; i++) {
      const a = ring[i],
        d = ring[(i + 1) % m],
        k = vertices.length / 3;
      vertices.push(a.x, base - WALL_FOOT_M, a.z, d.x, base - WALL_FOOT_M, d.z, d.x, yAt(d), d.z, a.x, yAt(a), a.z);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  });
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}
