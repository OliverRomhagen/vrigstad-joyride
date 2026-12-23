// Lab experiment rapier-drive (?lab=rapier-drive): the player's car driven by Rapier's ray-cast vehicle (wheels, suspension,
// tyre friction) instead of drive() in cars.ts. A draft to get the feel, not a finished model. Its chassis is a dynamic
// body in the shared Rapier world (PhysicsWorld, built by rapier-lab.ts), on that world's ground, concave house walls and
// props (mailboxes, bins, fence panels), so it can knock them over; the shared world is the one stepper (rapier-run.ts).
// step() only drives the vehicle controller before that step, and reads back the previous step's pose with a one-step lag
// (the mesh is drawn from the live body via poseOf). The world comes in as a DriveHost: production hands it the shared
// PhysicsWorld, tests a bare world. Traffic, police and crashes stay on the old model.
// Pure: no three.js, no DOM. Rapier comes in as an argument: the module the shared world loaded (loadRapier in rapier-lab.ts).
import type * as RAPIER from '@dimforge/rapier3d-compat';
import { STEP_S } from '#game/sim/fixed-step';
import { STEERING } from '#game/sim/handling';
import { CHASSIS_GROUPS, type Rapier } from '#game/sim/physics-world';
import { MEASURED_AT_KG, RAPIER_DRIVE } from '#game/sim/rapier-drive-tunables';
import { accelOf, topSpeedOf } from '#game/sim/upgrades';
import { clampInside } from '#world/bounds';
import type { WorldBounds } from '#world/data';
import { type Car, DRIVING, TURBO_AT, TURBO_S } from './cars';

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
  /** the world's [x0, z0, x1, z1] (m): the world is not square since it grew east */
  bounds: WorldBounds;
}

/** What RapierDrive needs of the shared world: its Rapier world, and leaving the driven car to its own body. */
export interface DriveHost {
  /** the shared Rapier world the chassis body and vehicle controller live in */
  readonly world: RAPIER.World;
  /**
   * mark this car as simulated by `body`, its chassis in this world, so the shared world won't make it a kinematic body
   * and lets the chassis knock props loose; null releases it
   */
  setDynamicDriven(car: Car | null, body?: RAPIER.RigidBody | null): void;
}

// The chassis's local forward is +z (Rapier's vehicle drives that way), so a car at heading h has the rotation about y by
// π − h. Heading (h, as the game has it: 0 faces −z, x east, z south) is then read from the xz part of local +z rotated
// by q, which tilts with the car on a slope; the formula is worked out by hand from the quaternion.
const headingOf = (q: { x: number; y: number; z: number; w: number }) =>
  Math.atan2(2 * (q.w * q.y + q.z * q.x), 2 * (q.x * q.x + q.y * q.y) - 1);

// a solid box's principal moments of inertia about its centre (kg·m²), for its full width, height and length (m)
const boxInertia = (m: number, w: number, h: number, l: number) => ({
  x: (m * (h * h + l * l)) / 12,
  y: (m * (w * w + l * l)) / 12,
  z: (m * (w * w + h * h)) / 12,
});
// an angle wrapped into (−π, π]
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// the brake on each wheel: what a brake stops is the mass
const brakeInput = () => (RAPIER_DRIVE.BRAKE_PER_1200_KG * RAPIER_DRIVE.MASS_KG) / MEASURED_AT_KG;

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
  private readonly host: DriveHost;
  private readonly deps: RapierDeps;
  private body: RAPIER.RigidBody | null = null;
  private controller: RAPIER.DynamicRayCastVehicleController | null = null;
  private bound: Car | null = null; // the car the body was made for
  private lastX = 0; // where the body left the car last step: a car moved by anything else gets its body put back
  private lastZ = 0;
  // the drift state, as drive() keeps it on the Car: the side of a slide (0 when not sliding), its charge, the turbo's time left, the rear's recovery
  private drift = 0;
  private charge = 0;
  private boost = 0;
  private loose = 0;
  private builtGen = -1; // the registry's generation the body was made with: a mass or chassis change makes it again
  private drove = false; // step() drove the car in this step, so hold() leaves it be
  private brakeSpent = false; // the brake was used up by a slide that ended at low speed, with Space still held
  private readonly pull = { ax: 0, az: 0 }; // a line pulling the player's car (m/s², along the ground): Entrahaken's tow
  private readonly shove = { x: 0, z: 0 }; // a shove to the player's car's speed in its next step (m/s): a bass blast's

  constructor(R: Rapier, host: DriveHost, deps: RapierDeps) {
    this.R = R;
    this.host = host;
    this.deps = deps;
  }

  /** The player's car this step: drives it with the intents, and writes back where Rapier put it last step. */
  step(c: Car, thr: number, steer: number, brake: boolean, dt: number) {
    // step() runs before the shared world steps, so the body holds the previous step's result: read it back now. A car
    // the game moved since (or another car) keeps where the game put it, and place() puts the body there.
    if (this.body && c === this.bound && Math.hypot(c.x - this.lastX, c.z - this.lastZ) <= 0.5) {
      const body = this.body;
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
      if (this.controller) this.host.world.removeVehicleController(this.controller);
      this.controller = null;
      this.host.world.removeRigidBody(old);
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
    for (let i = 0; i < 4; i++) ctl.setWheelBrake(i, braking ? brakeInput() : 0);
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
    if (this.shove.x !== 0 || this.shove.z !== 0) {
      body.applyImpulse({ x: RAPIER_DRIVE.MASS_KG * this.shove.x, y: 0, z: RAPIER_DRIVE.MASS_KG * this.shove.z }, true);
      this.shove.x = this.shove.z = 0;
    }
    if (isPulled)
      body.applyImpulse(
        { x: RAPIER_DRIVE.MASS_KG * pull.ax * STEP_S, y: 0, z: RAPIER_DRIVE.MASS_KG * pull.az * STEP_S },
        true,
      );
    ctl.updateVehicle(STEP_S, undefined, CHASSIS_GROUPS); // the shared world steps next (rapier-run.ts), so this is the one vehicle update per step
    this.drove = true;
  }

  /**
   * Once every step, before the shared world steps: the car the body was made for, left standing (on foot, in the garage,
   * in another car), keeps its springs and brakes, so it rests on its wheels instead of sinking onto its box and sliding
   * down a slope on it. Does nothing in a step where step() drove it.
   */
  hold() {
    if (this.drove) {
      this.drove = false;
      return;
    }
    const ctl = this.controller;
    if (!ctl || !this.body) return;
    for (let i = 0; i < 4; i++) {
      ctl.setWheelEngineForce(i, 0);
      ctl.setWheelBrake(i, brakeInput());
    }
    ctl.updateVehicle(STEP_S, undefined, CHASSIS_GROUPS);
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
    if (c !== this.bound || !this.body) return;
    if (this.controller) this.host.world.removeVehicleController(this.controller);
    this.host.world.removeRigidBody(this.body);
    this.controller = null;
    this.body = null;
    this.bound = null;
    this.host.setDynamicDriven(null);
  }

  /**
   * The body's position and orientation, for the car it was made for, while that car is where the body left it: its model
   * shows the body's pose: `position` is where the model's origin goes (on the ground under the body's centre, tilted with
   * it). Null when the body isn't this car's.
   */
  poseOf(c: Car) {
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

  // Speed along the car's heading: forward is (sin h, −cos h) in the game's xz.
  private forwardSpeed(c: Car) {
    const lv = (this.body as RAPIER.RigidBody).linvel();
    return lv.x * Math.sin(c.h) - lv.z * Math.cos(c.h);
  }

  // Makes the body for c, or puts the one there is back where c is, with c's speed and heading.
  private place(c: Car) {
    const { heightAt } = this.deps;
    const world = this.host.world;
    if (c !== this.bound) {
      this.drift = this.charge = this.boost = this.loose = 0; // a new car starts with no slide
      if (this.controller) world.removeVehicleController(this.controller);
      this.controller = null;
      // the car left is the shared world's to follow as a kinematic body again (setDynamicDriven), not ours
      if (this.body) world.removeRigidBody(this.body);
      this.body = world.createRigidBody(this.R.RigidBodyDesc.dynamic().setCanSleep(false));
      this.builtGen = RAPIER_DRIVE.generation;
      world.createCollider(
        this.R.ColliderDesc.cuboid(c.T.widthM / 2, CHASSIS_HALF_H_M, c.T.lengthM / 2)
          .setTranslation(0, RAPIER_DRIVE.CHASSIS_OFFSET_Y_M, 0)
          .setMassProperties(
            RAPIER_DRIVE.MASS_KG,
            // the centre of mass apart from the box: a real car's sits low, near its floor, while the box reaches to the
            // roof so a rolled car rests on it. In the collider's frame, so below the box's centre by the offset
            { x: 0, y: RAPIER_DRIVE.CENTRE_OF_MASS_Y_M - RAPIER_DRIVE.CHASSIS_OFFSET_Y_M, z: 0 },
            boxInertia(RAPIER_DRIVE.MASS_KG, c.T.widthM, 2 * CHASSIS_HALF_H_M, c.T.lengthM),
            { x: 0, y: 0, z: 0, w: 1 },
          )
          .setCollisionGroups(CHASSIS_GROUPS),
        this.body,
      );
      this.controller = world.createVehicleController(this.body);
      this.wheels(c);
      this.bound = c;
      this.host.setDynamicDriven(c, this.body);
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
}

/** The drive for the player's car, in the shared world. R must already be initialised (main.ts loads it). */
export function makeRapierDrive(R: Rapier, host: DriveHost, deps: RapierDeps): RapierDrive {
  return new RapierDrive(R, host, deps);
}
