// Lab experiment rapier-drive (?lab=rapier-drive): the player's car driven by Rapier's ray-cast vehicle (wheels, suspension,
// tyre friction) instead of drive() in cars.ts. A draft to get the feel, not a finished model. It has its own Rapier world,
// not the shared one (PhysicsWorld, built by rapier-lab.ts), whose cars only watch; moving the car into that world comes
// before this could drive every player's car (#789). The ground is the terrain's triangles and each building a convex
// hull of its footprint (wrong for a concave one). Only the car's position, heading and speed go back to the game, so the
// mesh keeps sitting on the ground as before. Traffic, police and crashes stay on the old model.
// Pure: no three.js, no DOM. Rapier comes in as an argument: the module the shared world loaded (loadRapier in rapier-lab.ts).
import type * as RAPIER from '@dimforge/rapier3d-compat';
import { STEP_S } from '#game/sim/fixed-step';
import { STEERING } from '#game/sim/handling';
import type { Rapier } from '#game/sim/physics-world';
import { MEASURED_AT_KG, RAPIER_DRIVE } from '#game/sim/rapier-drive-tunables';
import { accelOf, topSpeedOf } from '#game/sim/upgrades';
import { clampInside } from '#world/bounds';
import type { WorldBounds } from '#world/data';
import { type Car, CarMode, DRIVING, TURBO_AT, TURBO_S } from './cars';

const WHEEL_RADIUS_M = 0.33;
const SUSPENSION_M = 0.3; // rest length of each wheel's spring
const CONNECT_Y_M = -0.1; // where the springs meet the body, below its centre
/** how far the model's origin (where it rests on the ground) is below the body's centre, when it's level (m) */
const GROUND_TO_CENTRE_M = SUSPENSION_M + WHEEL_RADIUS_M - CONNECT_Y_M;
// the chassis box runs from 0.3 m below the centre (as before: a level car's bottom stays clear of the ground) up to 0.67 m
// above it, the model's roof, so a rolled car rests on its roof instead of through the ground (the 0.3 box let it sink 0.37 m)
const CHASSIS_HALF_H_M = 0.485;
const EDGE_M = 4; // how far inside the world's edge the car is kept (m), as drive() does
const _edge = { x: 0, z: 0 };
const FRONT = [0, 1] as const; // wheel indices, as WHEEL in cars.ts
const REAR = [2, 3] as const;

export interface RapierDeps {
  heightAt(x: number, z: number): number;
  /** the world's [x0, z0, x1, z1] (m): the terrain grid runs over it, and the world is not square since it grew east */
  bounds: WorldBounds;
  /** height samples along x and along z of the terrain grid */
  nx: number;
  nz: number;
  /** the buildings in data order: outline `p` as [x, z, x, z…] and wall height `h` above the highest ground under it */
  buildings: { p: number[]; h: number }[];
}

// The chassis's local forward is +z (Rapier's vehicle drives that way), so a car at heading h has the rotation about y by
// π − h. Heading (h, as the game has it: 0 faces −z, x east, z south) is then read from the xz part of local +z rotated
// by q, which tilts with the car on a slope; the formula is worked out by hand from the quaternion.
const headingOf = (q: { x: number; y: number; z: number; w: number }) =>
  Math.atan2(2 * (q.w * q.y + q.z * q.x), 2 * (q.x * q.x + q.y * q.y) - 1);

// a parked car is a body while the player's car is within PARKED_IN_M, and stops being one beyond PARKED_OUT_M when it's level
const PARKED_IN_M = 40;
const PARKED_OUT_M = 60;
// whether a body stands level (its up axis is within about 11° of vertical)
const levelOf = (body: RAPIER.RigidBody) => {
  const q = body.rotation();
  return 1 - 2 * (q.x * q.x + q.z * q.z) > 0.98;
};
// a solid box's principal moments of inertia about its centre (kg·m²), for its full width, height and length (m)
const boxInertia = (m: number, w: number, h: number, l: number) => ({
  x: (m * (h * h + l * l)) / 12,
  y: (m * (w * w + l * l)) / 12,
  z: (m * (w * w + h * h)) / 12,
});
// an angle wrapped into (−π, π]
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What a rebuilt car keeps from its old body: where it is, how it moves, and its slide. */
interface Carried {
  t: RAPIER.Vector;
  q: RAPIER.Rotation;
  lv: RAPIER.Vector;
  av: RAPIER.Vector;
  drift: number;
  charge: number;
  boost: number;
  loose: number;
}

export class RapierDrive {
  private readonly R: Rapier;
  private readonly deps: RapierDeps;
  private readonly world: RAPIER.World;
  private body: RAPIER.RigidBody | null = null;
  private controller: RAPIER.DynamicRayCastVehicleController | null = null;
  private bound: Car | null = null; // the car the body was made for
  private lastX = 0; // where the body left the car last step: a car moved by anything else gets its body put back
  private lastZ = 0;
  private acc = 0; // time not yet spent on whole Rapier steps
  // the drift state, as drive() keeps it on the Car: the side of a slide (0 when not sliding), its charge, the turbo's time left, the rear's recovery
  private drift = 0;
  private charge = 0;
  private boost = 0;
  private loose = 0;
  private builtGen = -1; // the registry's generation the body was made with: a mass or chassis change makes it again
  private brakeSpent = false; // the brake was used up by a slide that ended at low speed, with Space still held
  private readonly pull = { ax: 0, az: 0 }; // a line pulling the player's car (m/s², along the ground): Entrahaken's tow
  private readonly shove = { x: 0, z: 0 }; // a shove to the player's car's speed in its next step (m/s): a bass blast's
  // the parked cars that are bodies in this world: a body while one is near the player's car, or while it has rolled
  private readonly parked = new Map<Car, { body: RAPIER.RigidBody; x: number; z: number }>();

  constructor(R: Rapier, deps: RapierDeps) {
    this.R = R;
    this.deps = deps;
    this.world = new R.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = STEP_S;
    this.world.createCollider(this.terrainDesc());
    for (const b of deps.buildings) {
      const hull = this.hullOf(b);
      if (hull) this.world.createCollider(hull);
    }
    this.world.step(); // nothing moves yet; the step makes the new colliders visible to ray casts (groundY)
  }

  /** The player's car this step: drives it with the intents, then writes back where Rapier put it. */
  step(c: Car, thr: number, steer: number, brake: boolean, dt: number, others: readonly Car[] = []) {
    let carried: Carried | null = null;
    if (this.body && this.builtGen !== RAPIER_DRIVE.generation) {
      // a mass or chassis change: the driven body goes, and place() makes one with the new numbers. When it is this car's
      // and still where the car is, the new one takes its pose, speed and slide, so a slider dragged mid-slide doesn't
      // set the car level and still every frame
      const old = this.body;
      if (c === this.bound && Math.hypot(c.x - this.lastX, c.z - this.lastZ) <= 0.5)
        carried = {
          t: old.translation(),
          q: old.rotation(),
          lv: old.linvel(),
          av: old.angvel(),
          drift: this.drift,
          charge: this.charge,
          boost: this.boost,
          loose: this.loose,
        };
      if (this.controller) this.world.removeVehicleController(this.controller);
      this.controller = null;
      // a car left before the change (tuned on foot) keeps its body as a parked car, roll and all, as place() does
      // when you switch cars; it keeps the mass it was made with, as the parked cars already there do
      if (c !== this.bound && this.bound) {
        this.fullHeight(old, this.bound, old.mass()); // read before fullHeight takes its colliders, which hold the mass
        this.parked.set(this.bound, { body: old, x: this.bound.x, z: this.bound.z });
      } else this.world.removeRigidBody(old);
      this.body = null;
      this.bound = null;
    }
    if (c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > 0.5) this.place(c);
    if (carried && this.body) this.takeOver(this.body, carried);
    const ctl = this.controller;
    const body = this.body;
    if (!ctl || !body) return;
    const acc = accelOf(c),
      top = topSpeedOf(c); // with Plåt-Pelle's engine tune and the EPA's limiter switch, as drive() has them
    const lv = body.linvel();
    const v = this.forwardSpeed(c);
    const slip = wrapAngle(c.h - Math.atan2(lv.x, -lv.z)); // how far the nose points off the line of travel
    // the drift rules of drive(): a brake at speed with a steer starts a slide; letting go of the brake ends it, and a
    // slide long enough charges a turbo that fires when it ends
    if (this.drift) {
      if (!brake || v < DRIVING.DRIFT_KEEP_V) {
        const boostS = this.charge > TURBO_AT[1] ? TURBO_S[1] : this.charge > TURBO_AT[0] ? TURBO_S[0] : 0;
        if (!brake && boostS > 0) this.boost = boostS;
        this.drift = 0;
        this.loose = DRIVING.RECOVER_S;
        // a slide that ran out of speed with Space still held: don't brake again until Space is let go, or the car sits
        // still and ignores the throttle
        if (brake) this.brakeSpent = true;
      }
    } else if (brake && v > DRIVING.DRIFT_MIN_V && Math.abs(steer) > 0.3) {
      this.drift = Math.sign(steer);
      this.charge = 0;
    }
    if (this.drift && Math.abs(slip) > 0.25) this.charge += dt;
    this.boost = Math.max(0, this.boost - dt);
    this.loose = Math.max(0, this.loose - dt);
    // the rear's sideways grip: little while it slides, coming back over RECOVER_S after (drive()'s DRIFT_GRIP and GRIP)
    const low = RAPIER_DRIVE.DRIFT_REAR_GRIP;
    const grip = this.drift ? low : this.loose > 0 ? low + (1 - low) * (1 - this.loose / DRIVING.RECOVER_S) ** 2 : 1;
    for (const i of REAR) ctl.setWheelSideFrictionStiffness(i, grip);
    // the brake isn't used while sliding, as in drive()
    if (!brake) this.brakeSpent = false;
    const braking = brake && !this.drift && !this.brakeSpent;
    const brakeInput = (RAPIER_DRIVE.BRAKE_PER_1200_KG * RAPIER_DRIVE.MASS_KG) / MEASURED_AT_KG; // what a brake stops is the mass
    for (let i = 0; i < 4; i++) ctl.setWheelBrake(i, braking ? brakeInput : 0);
    // the numbers the registry tunes (sim/rapier-drive-tunables.ts) are set every step, so a change applies at once
    for (let i = 0; i < 4; i++) {
      ctl.setWheelFrictionSlip(i, RAPIER_DRIVE.WHEEL_FRICTION);
      ctl.setWheelSuspensionStiffness(i, RAPIER_DRIVE.SUSPENSION_STIFFNESS);
      ctl.setWheelSuspensionCompression(i, RAPIER_DRIVE.SUSPENSION_DAMPING);
      ctl.setWheelSuspensionRelaxation(i, RAPIER_DRIVE.SUSPENSION_DAMPING);
    }
    body.setAngularDamping(RAPIER_DRIVE.ANGULAR_DAMPING);
    const s = -(steer * STEERING.MAX_LOCK_RAD) / (1 + (v / STEERING.LOCK_FADE_MS) ** 2); // the same lock fade as yawRate(): at speed the front wheels turn less
    for (const i of FRONT) ctl.setWheelSteering(i, s);
    // the accelerations of drive(), in m/s²: a slide's throttle, the engine's taper, reverse, the turbo, rolling drag
    let a = 0;
    if (this.drift) a = (thr > 0 ? acc * DRIVING.DRIFT_THR * thr : 0) - DRIVING.DRIFT_DRAG;
    else if (braking) a = 0;
    else if (thr > 0) a = acc * (1 - (0.6 * Math.max(0, v)) / top) * thr;
    else if (thr < 0) a = (v > 0.5 ? DRIVING.COUNTER_MS2 : acc * 0.6) * thr;
    else if (Math.abs(v) > 0.05) a = -Math.sign(v) * 2;
    if (this.boost > 0 && v < top * DRIVING.TURBO_TOP) a += DRIVING.TURBO_ACC;
    if (v > top) a -= RAPIER_DRIVE.OVERSPEED_BRAKE_MS2; // pulled by a line too, as drive() keeps it: a car faster than this stretches the line until it snaps
    const { pull } = this,
      isPulled = pull.ax !== 0 || pull.az !== 0;
    for (const i of REAR) ctl.setWheelEngineForce(i, (RAPIER_DRIVE.MASS_KG * a) / 2); // the two driven wheels share the push
    this.syncParked(c, others);
    this.acc += dt;
    if (this.shove.x !== 0 || this.shove.z !== 0) {
      body.applyImpulse({ x: RAPIER_DRIVE.MASS_KG * this.shove.x, y: 0, z: RAPIER_DRIVE.MASS_KG * this.shove.z }, true);
      this.shove.x = this.shove.z = 0;
    }
    while (this.acc >= STEP_S) {
      if (isPulled)
        body.applyImpulse(
          { x: RAPIER_DRIVE.MASS_KG * pull.ax * STEP_S, y: 0, z: RAPIER_DRIVE.MASS_KG * pull.az * STEP_S },
          true,
        );
      ctl.updateVehicle(STEP_S);
      this.world.step();
      this.acc -= STEP_S;
    }
    let t = body.translation();
    const h = headingOf(body.rotation());
    // as drive() keeps the car inside the world: past the terrain's edge there is no ground, and the body would fall
    _edge.x = t.x;
    _edge.z = t.z;
    clampInside(this.deps.bounds, _edge, EDGE_M);
    if (_edge.x !== t.x || _edge.z !== t.z) {
      body.setTranslation({ x: _edge.x, y: t.y, z: _edge.z }, true);
      t = body.translation();
    }
    this.writeParked();
    c.x = this.lastX = t.x;
    c.z = this.lastZ = t.z;
    c.h = h;
    c.vh = Math.atan2(body.linvel().x, -body.linvel().z);
    c.v = this.forwardSpeed(c);
    c.slip = wrapAngle(c.h - c.vh);
    c.drift = this.drift;
    c.charge = this.charge;
    c.boost = this.boost;
    c.loose = this.loose;
    c.thr = thr;
    c.st = steer;
  }

  /** Calls `placeCar` for each parked car that is a body now, for the model to be placed by. */
  forEachMoved(placeCar: (c: Car) => void) {
    for (const o of this.parked.keys()) placeCar(o);
  }

  /** Pulls the player's car this hard (m/s², along the ground) in every step from now on, until told 0, 0. */
  pullBy(ax: number, az: number) {
    this.pull.ax = ax;
    this.pull.az = az;
  }

  /** Adds (dvx, dvz) (m/s, along the ground) to the player's car's speed once, in its next step: a blast's shove. */
  shoveBy(dvx: number, dvz: number) {
    this.shove.x += dvx;
    this.shove.z += dvz;
  }

  /** The game removed this car: its body leaves the world, so it isn't an invisible obstacle. */
  remove(c: Car) {
    const e = this.parked.get(c);
    if (e) {
      this.world.removeRigidBody(e.body);
      this.parked.delete(c);
    }
    if (c === this.bound && this.body) {
      if (this.controller) this.world.removeVehicleController(this.controller);
      this.world.removeRigidBody(this.body);
      this.controller = null;
      this.body = null;
      this.bound = null;
    }
  }

  /**
   * The body's position and orientation, for the car it was made for, while that car is where the body left it: a car that
   * rolled keeps its roll when it's left, and its model shows the body's pose: `position` is where the model's origin
   * goes (on the ground under the body's centre, tilted with it). Null when the body isn't this car's.
   */
  poseOf(c: Car) {
    const e = this.parked.get(c);
    if (e) return this.originOf(e.body);
    if (!this.body || c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > 0.5) return null;
    return this.originOf(this.body);
  }

  // the model's origin is GROUND_TO_CENTRE_M below the body's centre along the body's own up axis
  private originOf(body: RAPIER.RigidBody) {
    const t = body.translation(),
      q = body.rotation(),
      g = GROUND_TO_CENTRE_M;
    return {
      position: {
        x: t.x - g * 2 * (q.x * q.y - q.w * q.z),
        y: t.y - g * (1 - 2 * (q.x * q.x + q.z * q.z)),
        z: t.z - g * 2 * (q.y * q.z + q.w * q.x),
      },
      rotation: q,
    };
  }

  // a parked or left car near the player's car becomes a body (its model is placed by the body while it's one); a level one far
  // off stops being one, and a rolled one stays one, so its roll isn't lost. A parked car the game moved is put back
  // where the game has it.
  private syncParked(c: Car, others: readonly Car[]) {
    for (const o of others) {
      if (o === c || (o.mode !== CarMode.PARKED && o.mode !== CarMode.IDLE)) continue;
      const d = Math.hypot(o.x - c.x, o.z - c.z);
      const e = this.parked.get(o);
      if (!e && d < PARKED_IN_M) this.addParked(o);
      else if (e && d > PARKED_OUT_M && levelOf(e.body)) {
        this.world.removeRigidBody(e.body);
        this.parked.delete(o);
      }
      const f = this.parked.get(o);
      if (f && Math.hypot(o.x - f.x, o.z - f.z) > 0.5) {
        f.body.setTranslation({ x: o.x, y: this.deps.heightAt(o.x, o.z) + GROUND_TO_CENTRE_M + 0.02, z: o.z }, true);
        f.body.setRotation({ x: 0, y: Math.cos(o.h / 2), z: 0, w: Math.sin(o.h / 2) }, true);
        f.x = o.x;
        f.z = o.z;
      }
    }
  }

  private addParked(o: Car) {
    const body = this.world.createRigidBody(this.R.RigidBodyDesc.dynamic());
    this.fullHeight(body, o);
    body.setTranslation({ x: o.x, y: this.deps.heightAt(o.x, o.z) + GROUND_TO_CENTRE_M + 0.02, z: o.z }, true);
    body.setRotation({ x: 0, y: Math.cos(o.h / 2), z: 0, w: Math.sin(o.h / 2) }, true);
    this.parked.set(o, { body, x: o.x, z: o.z });
  }

  // a car's whole height as its one collider (replacing the driven chassis box): from its wheels' bottom to its roof, so
  // it rests on the ground and rolls onto its roof instead of sinking
  private fullHeight(body: RAPIER.RigidBody, o: Car, massKg = RAPIER_DRIVE.MASS_KG) {
    for (let i = body.numColliders() - 1; i >= 0; i--) this.world.removeCollider(body.collider(i), false);
    this.world.createCollider(
      this.R.ColliderDesc.cuboid(o.T.widthM / 2, 0.7, o.T.lengthM / 2)
        .setTranslation(0, -0.03, 0)
        .setMass(massKg),
      body,
    );
  }

  // where the parked bodies went this step, for the cars (and so their models) to follow
  private writeParked() {
    for (const [o, e] of this.parked) {
      const t = e.body.translation();
      o.x = e.x = t.x;
      o.z = e.z = t.z;
      o.h = o.vh = headingOf(e.body.rotation());
      o.v = 0;
    }
  }

  // only the unit test reads it, to check the terrain's orientation: a ray dropped from far above
  // fallow-ignore-next-line unused-class-member
  groundY(x: number, z: number) {
    const hit = this.world.castRay(new this.R.Ray({ x, y: 1000, z }, { x: 0, y: -1, z: 0 }), 2000, true);
    return hit ? 1000 - hit.timeOfImpact : NaN;
  }

  // Speed along the car's heading: forward is (sin h, −cos h) in the game's xz.
  private forwardSpeed(c: Car) {
    const lv = (this.body as RAPIER.RigidBody).linvel();
    return lv.x * Math.sin(c.h) - lv.z * Math.cos(c.h);
  }

  // Makes the body for c, or puts the one there is back where c is, with c's speed and heading.
  private place(c: Car) {
    const { heightAt } = this.deps;
    if (c !== this.bound) {
      this.drift = this.charge = this.boost = this.loose = 0; // a new car starts with no slide
      if (this.controller) this.world.removeVehicleController(this.controller);
      this.controller = null;
      // the car left keeps its body, roll and all, as a parked car with the whole car's height
      if (this.body && this.bound) {
        this.fullHeight(this.body, this.bound);
        this.parked.set(this.bound, { body: this.body, x: this.bound.x, z: this.bound.z });
      }
      // a parked car that's driven now stops being a parked body: its driven body is made fresh
      const old = this.parked.get(c);
      if (old) {
        this.world.removeRigidBody(old.body);
        this.parked.delete(c);
      }
      this.body = this.world.createRigidBody(this.R.RigidBodyDesc.dynamic().setCanSleep(false));
      this.builtGen = RAPIER_DRIVE.generation;
      this.world.createCollider(
        this.R.ColliderDesc.cuboid(c.T.widthM / 2, CHASSIS_HALF_H_M, c.T.lengthM / 2)
          .setTranslation(0, RAPIER_DRIVE.CHASSIS_OFFSET_Y_M, 0)
          .setMassProperties(
            RAPIER_DRIVE.MASS_KG,
            // the centre of mass apart from the box: a real car's sits low, near its floor, while the box reaches to the
            // roof so a rolled car rests on it. In the collider's frame, so below the box's centre by the offset
            { x: 0, y: RAPIER_DRIVE.CENTRE_OF_MASS_Y_M - RAPIER_DRIVE.CHASSIS_OFFSET_Y_M, z: 0 },
            boxInertia(RAPIER_DRIVE.MASS_KG, c.T.widthM, 2 * CHASSIS_HALF_H_M, c.T.lengthM),
            { x: 0, y: 0, z: 0, w: 1 },
          ),
        this.body,
      );
      this.controller = this.world.createVehicleController(this.body);
      this.wheels(c);
      this.bound = c;
    }
    const body = this.body as RAPIER.RigidBody,
      y = heightAt(c.x, c.z) + SUSPENSION_M + WHEEL_RADIUS_M - CONNECT_Y_M;
    body.setTranslation({ x: c.x, y, z: c.z }, true);
    body.setRotation({ x: 0, y: Math.cos(c.h / 2), z: 0, w: Math.sin(c.h / 2) }, true); // rotation π − h about y, see headingOf
    body.setLinvel({ x: Math.sin(c.h) * c.v, y: 0, z: -Math.cos(c.h) * c.v }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.lastX = c.x;
    this.lastZ = c.z;
  }

  // The new body of a rebuilt car takes the old one's pose, velocities and slide, where place() made it level and still.
  private takeOver(body: RAPIER.RigidBody, from: Carried) {
    body.setTranslation(from.t, true);
    body.setRotation(from.q, true);
    body.setLinvel(from.lv, true);
    body.setAngvel(from.av, true);
    this.drift = from.drift;
    this.charge = from.charge;
    this.boost = from.boost;
    this.loose = from.loose;
    this.lastX = from.t.x;
    this.lastZ = from.t.z;
  }

  // Four wheels: the front pair steers, the rear pair is pushed. Local forward is +z, so left is +x (as WHEEL in cars.ts).
  private wheels(c: Car) {
    const ctl = this.controller as RAPIER.DynamicRayCastVehicleController;
    const { wheelbaseM, rearAxleM } = c.T.handling;
    const track = c.T.widthM / 2 - 0.15,
      front = wheelbaseM - rearAxleM,
      rear = -rearAxleM;
    const at = (x: number, z: number) => ({ x, y: CONNECT_Y_M, z });
    const down = { x: 0, y: -1, z: 0 },
      axle = { x: -1, y: 0, z: 0 };
    ctl.addWheel(at(track, front), down, axle, SUSPENSION_M, WHEEL_RADIUS_M); // FRONT_LEFT
    ctl.addWheel(at(-track, front), down, axle, SUSPENSION_M, WHEEL_RADIUS_M); // FRONT_RIGHT
    ctl.addWheel(at(track, rear), down, axle, SUSPENSION_M, WHEEL_RADIUS_M); // REAR_LEFT
    ctl.addWheel(at(-track, rear), down, axle, SUSPENSION_M, WHEEL_RADIUS_M); // REAR_RIGHT
    // shortcut: stiffness 24 is the value Rapier's vehicle examples use, not separately measured here (the lock fade in
    // step() is what stopped the spin). Lateral grip is at Rapier's default.
    for (let i = 0; i < 4; i++) {
      ctl.setWheelMaxSuspensionTravel(i, 0.3);
      // Rapier's spring force is stiffness × compression × mass, capped at 6000 N by default: scaled with the mass, so a
      // heavier car keeps the headroom the 1200 kg one was measured with
      ctl.setWheelMaxSuspensionForce(i, (6000 * RAPIER_DRIVE.MASS_KG) / MEASURED_AT_KG);
      ctl.setWheelSideFrictionStiffness(i, 1);
    }
  }

  // The terrain as two triangles per grid cell. shortcut: a heightfield collider would be cheaper, but this Rapier build
  // panics in its constructor (any input), so a trimesh of the same samples stands in for it.
  private terrainDesc() {
    const {
        heightAt,
        bounds: [x0, z0, x1, z1],
        nx,
        nz,
      } = this.deps,
      vertices = new Float32Array(nx * nz * 3),
      indices = new Uint32Array((nx - 1) * (nz - 1) * 6);
    for (let i = 0; i < nz; i++)
      for (let j = 0; j < nx; j++) {
        const x = x0 + (j * (x1 - x0)) / (nx - 1),
          z = z0 + (i * (z1 - z0)) / (nz - 1);
        vertices.set([x, heightAt(x, z), z], (i * nx + j) * 3);
      }
    let t = 0;
    for (let i = 0; i < nz - 1; i++)
      for (let j = 0; j < nx - 1; j++) {
        const a = i * nx + j,
          b = a + 1,
          c = a + nx,
          d = c + 1;
        indices.set([a, c, b, b, c, d], t);
        t += 6;
      }
    return this.R.ColliderDesc.trimesh(vertices, indices);
  }

  // The footprint's corners, from the ground under each up to the top of the walls, as one convex hull.
  private hullOf(b: { p: number[]; h: number }) {
    const pts: number[] = [];
    for (let i = 0; i < b.p.length; i += 2) {
      const x = b.p[i],
        z = b.p[i + 1],
        g = this.deps.heightAt(x, z);
      pts.push(x, g, z, x, g + b.h, z); // shortcut: each corner's own ground sets its base, not the lowest one under the house
    }
    return this.R.ColliderDesc.convexHull(new Float32Array(pts));
  }
}

/** The drive for the player's car, in a world of its own. R must already be initialised (main.ts loads it). */
export function makeRapierDrive(R: Rapier, deps: RapierDeps): RapierDrive {
  return new RapierDrive(R, deps);
}
