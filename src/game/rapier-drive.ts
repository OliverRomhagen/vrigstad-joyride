// Lab experiment rapier-drive (?lab=rapier-drive): the player's car driven by Rapier's ray-cast vehicle (wheels, suspension,
// tyre friction) instead of drive() in cars.ts. A draft to get the feel, not a finished model. It has its own Rapier world,
// not the trial's (rapier-lab.ts), whose cars only watch. The ground is the terrain's triangles and each building a convex
// hull of its footprint (wrong for a concave one). Only the car's position, heading and speed go back to the game, so the
// mesh keeps sitting on the ground as before. Traffic, police and crashes stay on the old model.
// Pure: no three.js, no DOM. Rapier comes in as an argument, loaded by main.ts as the trial's is.
import type * as RAPIER from '@dimforge/rapier3d-compat';
import type { Car } from './cars';
import { STEERING } from './sim/handling';
import type { Rapier } from './sim/physics-world';

const STEP_S = 1 / 60; // Rapier's fixed step; the frame's dt is spent in whole steps
const MASS_KG = 1200; // shortcut: one mass for every car type, tune by feel
const WHEEL_RADIUS_M = 0.33;
const SUSPENSION_M = 0.3; // rest length of each wheel's spring
const CONNECT_Y_M = -0.1; // where the springs meet the body, below its centre
// Rapier's brake input is not a force in newtons: 150 gives about 18 m/s² (the existing model's BRAKE_MS2 is 21). Measured, not derived.
const BRAKE = 150;
const HANDBRAKE_FRONT = 0.3; // share of BRAKE on the front wheels while Space is held
const HANDBRAKE_GRIP = 0.3; // rear sideways grip while Space is held (1 is normal)
const REVERSE_N = MASS_KG * 2.5; // shortcut: reverse is a flat push, not the engine's curve
const WHEEL_FRICTION = 1000; // shortcut: Rapier's friction slip, a first guess; the feel will say
const FRONT = [0, 1] as const; // wheel indices, as WHEEL in cars.ts
const REAR = [2, 3] as const;

export interface RapierDeps {
  heightAt(x: number, z: number): number;
  /** half the playable square's side (m): the terrain runs from −half to half on both axes */
  half: number;
  /** height samples along each side of the terrain grid */
  samples: number;
  /** the buildings in data order: outline `p` as [x, z, x, z…] and wall height `h` above the highest ground under it */
  buildings: { p: number[]; h: number }[];
}

// The chassis's local forward is +z (Rapier's vehicle drives that way), so a car at heading h has the rotation about y by
// π − h. Heading (h, as the game has it: 0 faces −z, x east, z south) is then read from the xz part of local +z rotated
// by q, which tilts with the car on a slope; the formula is worked out by hand from the quaternion.
const headingOf = (q: { x: number; y: number; z: number; w: number }) =>
  Math.atan2(2 * (q.w * q.y + q.z * q.x), 2 * (q.x * q.x + q.y * q.y) - 1);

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
  step(c: Car, thr: number, steer: number, brake: boolean, dt: number) {
    if (c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > 0.5) this.place(c);
    const ctl = this.controller;
    const body = this.body;
    if (!ctl || !body) return;
    const fwd = this.forwardSpeed(c);
    const s = -(steer * STEERING.MAX_LOCK_RAD) / (1 + (fwd / STEERING.LOCK_FADE_MS) ** 2); // the same lock fade as yawRate(): at speed the front wheels turn less
    for (const i of FRONT) ctl.setWheelSteering(i, s);
    const engine = thr > 0 ? thr * MASS_KG * c.T.acc * Math.max(0, 1 - fwd / c.T.max) : thr * REVERSE_N;
    for (const i of REAR) ctl.setWheelEngineForce(i, engine);
    // Space is a handbrake, the only brake there is: the front brakes lightly and the rear not at all, and the rear
    // loses sideways grip, so the back breaks loose under steer (shortcut: Rapier's tyres make the slide, not the drift
    // rules in cars.ts; the values are measured in the handbrake test)
    for (const i of FRONT) ctl.setWheelBrake(i, brake ? BRAKE * HANDBRAKE_FRONT : 0);
    for (const i of REAR) {
      ctl.setWheelBrake(i, 0);
      ctl.setWheelSideFrictionStiffness(i, brake ? HANDBRAKE_GRIP : 1);
    }
    this.acc += dt;
    while (this.acc >= STEP_S) {
      ctl.updateVehicle(STEP_S);
      this.world.step();
      this.acc -= STEP_S;
    }
    const t = body.translation(),
      h = headingOf(body.rotation());
    c.x = this.lastX = t.x;
    c.z = this.lastZ = t.z;
    c.h = c.vh = h;
    c.v = this.forwardSpeed(c);
    c.slip = 0;
    c.thr = thr;
    c.st = steer;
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
      if (this.controller) this.world.removeVehicleController(this.controller);
      if (this.body) this.world.removeRigidBody(this.body); // removes the body's colliders with it
      this.body = this.world.createRigidBody(this.R.RigidBodyDesc.dynamic().setCanSleep(false));
      this.world.createCollider(
        this.R.ColliderDesc.cuboid(c.T.widthM / 2, 0.3, c.T.lengthM / 2).setMass(MASS_KG),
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
      ctl.setWheelFrictionSlip(i, WHEEL_FRICTION);
      ctl.setWheelSuspensionCompression(i, 10); // damped: with the default, a stop rebounded the car about 1 m/s backwards
      ctl.setWheelSuspensionRelaxation(i, 10);
      ctl.setWheelSuspensionStiffness(i, 24);
      ctl.setWheelMaxSuspensionTravel(i, 0.3);
      ctl.setWheelSideFrictionStiffness(i, 1);
    }
  }

  // The terrain as two triangles per grid cell. shortcut: a heightfield collider would be cheaper, but this Rapier build
  // panics in its constructor (any input), so a trimesh of the same samples stands in for it.
  private terrainDesc() {
    const { heightAt, half, samples: n } = this.deps,
      step = (2 * half) / (n - 1),
      vertices = new Float32Array(n * n * 3),
      indices = new Uint32Array((n - 1) * (n - 1) * 6);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = -half + j * step,
          z = -half + i * step;
        vertices.set([x, heightAt(x, z), z], (i * n + j) * 3);
      }
    let t = 0;
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < n - 1; j++) {
        const a = i * n + j,
          b = a + 1,
          c = a + n,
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
