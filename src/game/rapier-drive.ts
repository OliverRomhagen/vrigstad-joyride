// The player's car, driven by Rapier's ray-cast vehicle (wheels, suspension)
// and the ported drive-v5 tyre model (sim/tyre.ts, #1997). Its chassis is a dynamic body in the shared Rapier world
// (PhysicsWorld, built by rapier-lab.ts), on that world's ground, concave house walls and props (mailboxes, bins, fence
// panels), so it can knock them over; the shared world is the one stepper (rapier-run.ts). step() runs the vehicle
// controller once for its suspension and wheel ray-casts, then applies the tyre model's per-wheel forces itself; it reads
// back the previous step's pose with a one-step lag (the mesh is drawn from the live body via poseOf). The world comes in
// as a DriveHost: production hands it the shared PhysicsWorld, tests a bare world. Traffic, police and crashes stay on
// the old model. Pure: no three.js, no DOM. Rapier comes in as an argument: the module the shared world loaded (loadRapier
// in rapier-lab.ts).
import type * as RAPIER from '@dimforge/rapier3d-compat';
import { STEP_S } from '#game/sim/fixed-step';
import { approach, STEERING } from '#game/sim/handling';
import { CHASSIS_GROUPS, type Rapier } from '#game/sim/physics-world';
import { CAR_TYRE, MEASURED_AT_KG, RAPIER_DRIVE } from '#game/sim/rapier-drive-tunables';
import { SURFACE_MU, tyreForce } from '#game/sim/tyre';
import { accelOf, steerResponseOf, topSpeedOf } from '#game/sim/upgrades';
import { clampInside } from '#world/bounds';
import type { Surface, WorldBounds } from '#world/data';
import { type Car, DRIVING } from './cars';

const WHEEL_RADIUS_M = 0.33;
const SUSPENSION_M = 0.3; // rest length of each wheel's spring
const CONNECT_Y_M = -0.1; // where the springs meet the body, below its centre
/** how far the model's origin (where it rests on the ground) is below the body's centre, when it's level (m) */
const GROUND_TO_CENTRE_M = SUSPENSION_M + WHEEL_RADIUS_M - CONNECT_Y_M;
// the chassis box runs from 0.3 m below the centre (as before: a level car's bottom stays clear of the ground) up to 0.67 m
// above it, the model's roof, so a rolled car rests on its roof instead of through the ground (the 0.3 box let it sink 0.37 m)
const CHASSIS_HALF_H_M = 0.485;
const EDGE_M = 4; // how far inside the world's edge the car is kept (m), as drive() does
const G = 9.81;
// Rapier's brake input is not newtons: 150 stopped the 1200 kg car at about 18 m/s². As a force demand through the
// tyres, 144 N per unit gives the same deceleration (150 × 144 / 1200 = 18).
const BRAKE_N_PER_UNIT = 144;
// a parked car this slow, moving and turning, is put to sleep (m/s, rad/s): above what the creep on a slope reaches
const PARKED_MS = 0.05;
const PARKED_RAD_S = 0.05;
const _edge = { x: 0, z: 0 };
// below this forward speed, or backing up, the car isn't sliding, as far as the camera is concerned (m/s)
const SLIP_FROM_MS = 1;

type Vec3 = { x: number; y: number; z: number };
type Quat = { x: number; y: number; z: number; w: number };
/** Where a car's model goes: its origin on the ground, and its turn. */
interface DrawnPose {
  position: Vec3;
  rotation: Quat;
}
/** A body's place and turn, flat, so it is copied without making objects. */
type FlatPose = { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number };
const newPose = (): FlatPose => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 });
function copyPose(out: FlatPose, t: Vec3 | FlatPose, q?: Quat) {
  out.x = t.x;
  out.y = t.y;
  out.z = t.z;
  if (q) {
    out.qx = q.x;
    out.qy = q.y;
    out.qz = q.z;
    out.qw = q.w;
  } else {
    const f = t as FlatPose;
    out.qx = f.qx;
    out.qy = f.qy;
    out.qz = f.qz;
    out.qw = f.qw;
  }
}
const _between = { t: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 } };
const _drawn: DrawnPose = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const _fwd = { x: 0, y: 0, z: 0 };
const _side = { x: 0, y: 0, z: 0 };
const _contact = { x: 0, y: 0, z: 0 };
const _normal = { x: 0, y: 0, z: 0 };
const _force = { along: 0, lateral: 0 };
const _lv = { x: 0, y: 0, z: 0 };
const _av = { x: 0, y: 0, z: 0 };
const _com = { x: 0, y: 0, z: 0 };
// the four wheels' impulses and contact points: computed from one body state, then applied together, so wheel order
// can't bias the result
const _imp = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
];
const _pts = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 0 },
];
const FRONT = [0, 1] as const; // wheel indices, as WHEEL in cars.ts; the rear pair is 2 and 3

export interface RapierDeps {
  heightAt(x: number, z: number): number;
  /** the ground's surface at (x, z), for the tyre's grip and rolling resistance */
  surfaceAt(x: number, z: number): Surface;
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
// a vector rotated by a unit quaternion, written into out
function rotate(q: RAPIER.Rotation, x: number, y: number, z: number, out: { x: number; y: number; z: number }) {
  const tx = 2 * (q.y * z - q.z * y),
    ty = 2 * (q.z * x - q.x * z),
    tz = 2 * (q.x * y - q.y * x);
  out.x = x + q.w * tx + (q.y * tz - q.z * ty);
  out.y = y + q.w * ty + (q.z * tx - q.x * tz);
  out.z = z + q.w * tz + (q.x * ty - q.y * tx);
  return out;
}
// the brake input on each wheel: what a brake stops is the mass
const brakeInput = () => (RAPIER_DRIVE.BRAKE_PER_1200_KG * RAPIER_DRIVE.MASS_KG) / MEASURED_AT_KG;

/** What a rebuilt car keeps from its old body: where it is and how it moves. */
interface Carried {
  t: RAPIER.Vector;
  q: RAPIER.Rotation;
  lv: RAPIER.Vector;
  av: RAPIER.Vector;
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
  private builtGen = -1; // the registry's generation the body was made with: a mass or chassis change makes it again
  private readonly lastPose = newPose(); // the body after the step before last, and after the last: drawnPose blends them
  private readonly nowPose = newPose();
  private fresh = true; // placed since remember() last ran: the next remember() starts both poses there
  private drove = false; // step() drove the car in this step, so hold() leaves it be
  private readonly pull = { ax: 0, az: 0 }; // a line pulling the player's car (m/s², along the ground): Entrahaken's tow
  private readonly shove = { x: 0, z: 0 }; // a shove to the player's car's speed in its next step (m/s): a bass blast's

  constructor(R: Rapier, host: DriveHost, deps: RapierDeps) {
    this.R = R;
    this.host = host;
    this.deps = deps;
  }

  /**
   * Writes where the body is into the car it was made for: called after the shared world steps (main.ts), so the car
   * the game reads and draws between steps is the body's latest pose, not one step behind it; step() calls it again
   * first, which changes nothing then. A car the game moved since (or another car) keeps where the game put it, and
   * place() puts the body there.
   */
  readBack() {
    const c = this.bound;
    if (this.body && c && Math.hypot(c.x - this.lastX, c.z - this.lastZ) <= 0.5) {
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
      // the camera turns with the slip (camera-rig.ts): slow, the velocity's direction is noise, and backing up it is half a
      // turn, so neither counts as a slide; and capped as drive() caps it
      c.slip =
        c.v < SLIP_FROM_MS
          ? 0
          : Math.max(-DRIVING.DRIFT_MAX_SLIP, Math.min(DRIVING.DRIFT_MAX_SLIP, wrapAngle(c.h - c.vh)));
      if (c.slip === 0) c.vh = c.h;
      // display-only: the drift effects (sparks, smoke) follow the slip angle; there is no drift state machine
      c.drift = Math.abs(c.slip) > 0.3 ? Math.sign(c.slip) : 0;
      c.charge = 0;
      c.boost = 0;
      c.loose = 0;
    }
  }

  /** Keeps the body's pose after this step, and the one before it, for drawnPose: called after the shared world steps. */
  remember() {
    const body = this.body;
    if (!body) return;
    copyPose(this.lastPose, this.nowPose);
    copyPose(this.nowPose, body.translation(), body.rotation());
    if (this.fresh) copyPose(this.lastPose, this.nowPose); // just placed: nothing to come from
    this.fresh = false;
  }

  /** The player's car this step: drives it with the intents, and writes back where Rapier put it last step. */
  step(c: Car, thr: number, steer: number, brake: boolean, _dt: number) {
    this.readBack();
    let carried: Carried | null = null;
    if (this.body && this.builtGen !== RAPIER_DRIVE.generation) {
      // a mass or chassis change: the driven body goes, and place() makes one with the new numbers. When it is this car's
      // and still where the car is, the new one takes its pose and speed, so a slider dragged mid-slide doesn't set the
      // car level and still every frame
      const old = this.body;
      if (c === this.bound && Math.hypot(c.x - this.lastX, c.z - this.lastZ) <= 0.5)
        carried = { t: old.translation(), q: old.rotation(), lv: old.linvel(), av: old.angvel() };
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
    // eased in as drive() eases them, by the car's own responses: a key snaps to full, and a full lock at once threw the
    // rear out
    thr = c.thr = Math.abs(thr - c.thr) < 0.02 ? thr : approach(c.thr, thr, c.T.handling.throttleResponseS, STEP_S);
    steer = c.st = approach(c.st, steer, steerResponseOf(c), STEP_S);
    body.wakeUp(); // a parked car hold() put to sleep
    const acc = accelOf(c),
      top = topSpeedOf(c); // with Plåt-Pelle's engine tune and the EPA's limiter switch, as drive() has them
    const v = this.forwardSpeed(c);
    c.brk = brake || (thr < 0 && v > 0.5); // the brake lights, and the tyre and engine sounds' braking, as drive() has them
    // the numbers the registry tunes (sim/rapier-drive-tunables.ts) are set every step, so a change applies at once
    for (let i = 0; i < 4; i++) {
      ctl.setWheelSuspensionStiffness(i, RAPIER_DRIVE.SUSPENSION_STIFFNESS);
      ctl.setWheelSuspensionCompression(i, RAPIER_DRIVE.SUSPENSION_DAMPING);
      ctl.setWheelSuspensionRelaxation(i, RAPIER_DRIVE.SUSPENSION_DAMPING);
    }
    body.setAngularDamping(RAPIER_DRIVE.ANGULAR_DAMPING);
    const s = -(steer * STEERING.MAX_LOCK_RAD) / (1 + (v / STEERING.LOCK_FADE_MS) ** 2); // the same lock fade as yawRate(): at speed the front wheels turn less
    for (const i of FRONT) ctl.setWheelSteering(i, s);
    // the controller is for suspension and wheel ray-casts only (its own friction is off, wheels()); running it first
    // populates wheelSuspensionForce, contact points and normals for this step
    ctl.updateVehicle(STEP_S, undefined, CHASSIS_GROUPS);
    if (this.shove.x !== 0 || this.shove.z !== 0) {
      body.applyImpulse({ x: RAPIER_DRIVE.MASS_KG * this.shove.x, y: 0, z: RAPIER_DRIVE.MASS_KG * this.shove.z }, true);
      this.shove.x = this.shove.z = 0;
    }
    const { pull } = this,
      isPulled = pull.ax !== 0 || pull.az !== 0;
    if (isPulled)
      body.applyImpulse(
        { x: RAPIER_DRIVE.MASS_KG * pull.ax * STEP_S, y: 0, z: RAPIER_DRIVE.MASS_KG * pull.az * STEP_S },
        true,
      );
    // the longitudinal demand of drive()'s engine formula, in newtons
    let a = 0;
    if (brake) a = 0;
    else if (thr > 0) a = acc * (1 - (0.6 * Math.max(0, v)) / top) * thr;
    else if (thr < 0) a = (v > 0.5 ? DRIVING.COUNTER_MS2 : acc * 0.6) * thr;
    else if (Math.abs(v) > 0.05) a = -Math.sign(v) * 2;
    if (v > top) a -= RAPIER_DRIVE.OVERSPEED_BRAKE_MS2; // pulled by a line too, as drive() keeps it: a car faster than this stretches the line until it snaps
    const engineN = RAPIER_DRIVE.MASS_KG * a, // all four wheels share the push: on the rear alone it tops out near half the grip, below every car's acc
      brakeN = brake ? brakeInput() * BRAKE_N_PER_UNIT : 0; // the foot brake on all four wheels
    this.tyres(ctl, body, s, engineN, brakeN);
    this.drove = true;
  }

  /**
   * Once every step, before the shared world steps: the car the body was made for, left standing (on foot, in the garage,
   * in another car), keeps its springs, and its tyres hold it braked, so it rests on its wheels instead of sinking onto
   * its box and sliding down a slope on it. Does nothing in a step where step() drove it.
   */
  hold() {
    if (this.drove) {
      this.drove = false;
      return;
    }
    const ctl = this.controller,
      body = this.body;
    if (!ctl || !body || body.isSleeping()) return;
    for (const i of FRONT) ctl.setWheelSteering(i, 0);
    ctl.updateVehicle(STEP_S, undefined, CHASSIS_GROUPS);
    this.tyres(ctl, body, 0, 0, brakeInput() * BRAKE_N_PER_UNIT);
    // the brake only takes away the speed the last step left, and each step's gravity adds some back, so on a slope a
    // parked car would creep (about 1 m a minute on 10%): once it is all but still, it sleeps, which Rapier ends when
    // something hits it, and step() when it is driven
    // along the ground only: upward, it carries the springs' push that meets the next step's gravity
    const lv = body.linvel(_lv),
      av = body.angvel(_av);
    if (Math.hypot(lv.x, lv.z) < PARKED_MS && Math.hypot(av.x, av.y, av.z) < PARKED_RAD_S) body.sleep();
  }

  // Each wheel in contact pushes the body with the tyre model's force (sim/tyre.ts), from this step's suspension load:
  // `s` is the front wheels' steer (rad), `engineN` the push and `brakeN` the brake, each shared by all four (N)
  private tyres(
    ctl: RAPIER.DynamicRayCastVehicleController,
    body: RAPIER.RigidBody,
    s: number,
    engineN: number,
    brakeN: number,
  ) {
    const n0 = (RAPIER_DRIVE.MASS_KG * G) / 4, // static load per wheel: the tyre's load-sensitivity reference
      // a quarter of the body mass per wheel (the four share it): a stability bound for the clamp below, not an exact
      // effective-mass solve. Chosen to hold the stiff tyre stable at the 1/60 step; tuned against the swerve and
      // full-lock tests (finite, upright). The true contact effective mass varies with the body's inertia and pose
      mEff = RAPIER_DRIVE.MASS_KG / 4,
      q = body.rotation(),
      // the body's state before any of this step's tyre impulses: all four wheels read the same velocities
      lv = body.linvel(_lv),
      av = body.angvel(_av),
      com = body.worldCom(_com);
    let n = 0;
    for (let i = 0; i < 4; i++) {
      if (!ctl.wheelIsInContact(i)) continue;
      const load = ctl.wheelSuspensionForce(i) ?? 0;
      if (load <= 0) continue;
      const point = ctl.wheelContactPoint(i, _contact),
        normal = ctl.wheelContactNormal(i, _normal);
      if (!point || !normal) continue;
      // the wheel's forward direction: body +z turned by its steer, flattened against the ground normal
      const angle = i < 2 ? s : 0;
      rotate(q, Math.sin(angle), 0, Math.cos(angle), _fwd);
      const flat = _fwd.x * normal.x + _fwd.y * normal.y + _fwd.z * normal.z;
      _fwd.x -= normal.x * flat;
      _fwd.y -= normal.y * flat;
      _fwd.z -= normal.z * flat;
      const fl = Math.hypot(_fwd.x, _fwd.y, _fwd.z);
      if (fl < 1e-6) continue;
      _fwd.x /= fl;
      _fwd.y /= fl;
      _fwd.z /= fl;
      // the wheel's right: forward × normal
      _side.x = _fwd.y * normal.z - _fwd.z * normal.y;
      _side.y = _fwd.z * normal.x - _fwd.x * normal.z;
      _side.z = _fwd.x * normal.y - _fwd.y * normal.x;
      const sl = Math.hypot(_side.x, _side.y, _side.z);
      if (sl < 1e-6) continue;
      _side.x /= sl;
      _side.y /= sl;
      _side.z /= sl;
      // the contact patch's velocity from the pre-impulse body state: linvel + angvel × (point − COM)
      const rx = point.x - com.x,
        ry = point.y - com.y,
        rz = point.z - com.z,
        cvx = lv.x + av.y * rz - av.z * ry,
        cvy = lv.y + av.z * rx - av.x * rz,
        cvz = lv.z + av.x * ry - av.y * rx,
        forwardV = cvx * _fwd.x + cvy * _fwd.y + cvz * _fwd.z,
        lateralV = cvx * _side.x + cvy * _side.y + cvz * _side.z,
        g = SURFACE_MU[this.deps.surfaceAt(point.x, point.z)];
      // longitudinal demand: the engine and the brake on all four, the brake opposing the wheel's rolling direction
      let demand = engineN / 4;
      if (brakeN > 0) demand -= Math.sign(forwardV) * (brakeN / 4);
      tyreForce({ load, n0, muScale: g.mu, rr: g.rr, demand, forwardV, lateralV }, CAR_TYRE, _force);
      // velocity clamp: cap a decelerating tyre impulse at the quarter-mass stability bound (mEff) along each axis, so
      // the stiff tyre can't fling the body at the 1/60 step
      let along = _force.along * STEP_S,
        lateral = _force.lateral * STEP_S;
      // the engine's own push isn't capped: from rolling back on a hill, or a standstill's drift, it would have been cut to
      // almost nothing, and full throttle went nowhere
      const engineDrives = brakeN === 0 && demand !== 0 && Math.sign(demand) === Math.sign(along);
      if (along * forwardV < 0 && !engineDrives) {
        const cap = mEff * Math.abs(forwardV);
        if (Math.abs(along) > cap) along = Math.sign(along) * cap;
      }
      if (lateral * lateralV < 0) {
        const cap = mEff * Math.abs(lateralV);
        if (Math.abs(lateral) > cap) lateral = Math.sign(lateral) * cap;
      }
      const out = _imp[n],
        at = _pts[n];
      out.x = _fwd.x * along + _side.x * lateral;
      out.y = _fwd.y * along + _side.y * lateral;
      out.z = _fwd.z * along + _side.z * lateral;
      at.x = point.x;
      at.y = point.y;
      at.z = point.z;
      n++;
    }
    for (let k = 0; k < n; k++) body.applyImpulseAtPoint(_imp[k], _pts[k], true);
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

  /**
   * As poseOf, but between the body's last two steps, `alpha` (0 to 1) of the way from the earlier: where its model is
   * drawn, so it moves as smoothly as the camera that follows the car between steps. Written into one object, reused.
   */
  drawnPose(c: Car, alpha: number) {
    if (!this.body || c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > 0.5) return null;
    const a = this.lastPose,
      b = this.nowPose,
      t = _between.t,
      q = _between.q,
      // the shorter way round: q and −q are the same turn
      side = a.qx * b.qx + a.qy * b.qy + a.qz * b.qz + a.qw * b.qw < 0 ? -1 : 1;
    t.x = a.x + (b.x - a.x) * alpha;
    t.y = a.y + (b.y - a.y) * alpha;
    t.z = a.z + (b.z - a.z) * alpha;
    // a step turns the car by little, so the straight blend of the two, made unit again, is as good as a slerp
    q.x = a.qx + (side * b.qx - a.qx) * alpha;
    q.y = a.qy + (side * b.qy - a.qy) * alpha;
    q.z = a.qz + (side * b.qz - a.qz) * alpha;
    q.w = a.qw + (side * b.qw - a.qw) * alpha;
    const n = Math.hypot(q.x, q.y, q.z, q.w);
    q.x /= n;
    q.y /= n;
    q.z /= n;
    q.w /= n;
    return this.originAt(t, q, _drawn);
  }

  // the model's origin is GROUND_TO_CENTRE_M below the body's centre along the body's own up axis
  private originOf(body: RAPIER.RigidBody) {
    return this.originAt(body.translation(), body.rotation(), {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
  }

  private originAt(t: Vec3, q: Quat, out: DrawnPose) {
    const g = GROUND_TO_CENTRE_M;
    out.position.x = t.x - g * 2 * (q.x * q.y - q.w * q.z);
    out.position.y = t.y - g * (1 - 2 * (q.x * q.x + q.z * q.z));
    out.position.z = t.z - g * 2 * (q.y * q.z + q.w * q.x);
    out.rotation.x = q.x;
    out.rotation.y = q.y;
    out.rotation.z = q.z;
    out.rotation.w = q.w;
    return out;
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
    this.fresh = true;
    this.lastZ = c.z;
  }

  // The new body of a rebuilt car takes the old one's pose and velocities, where place() made it level and still.
  private takeOver(body: RAPIER.RigidBody, from: Carried) {
    body.setTranslation(from.t, true);
    body.setRotation(from.q, true);
    body.setLinvel(from.lv, true);
    body.setAngvel(from.av, true);
    this.lastX = from.t.x;
    this.lastZ = from.t.z;
    this.fresh = false; // the blend goes on from the old body's poses, so a tune change doesn't hold the car still a step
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
    // shortcut: stiffness 24 is the value Rapier's vehicle examples use, not separately measured here. Rapier's own tyre
    // friction is off (sim/tyre.ts applies all grip), so the controller only carries the suspension and wheel ray-casts
    for (let i = 0; i < 4; i++) {
      ctl.setWheelMaxSuspensionTravel(i, 0.3);
      // Rapier's spring force is stiffness × compression × mass, capped at 6000 N by default: scaled with the mass, so a
      // heavier car keeps the headroom the 1200 kg one was measured with
      ctl.setWheelMaxSuspensionForce(i, (6000 * RAPIER_DRIVE.MASS_KG) / MEASURED_AT_KG);
      ctl.setWheelFrictionSlip(i, 0);
      ctl.setWheelSideFrictionStiffness(i, 0);
    }
  }
}

/** The drive for the player's car, in the shared world. R must already be initialised (main.ts loads it). */
export function makeRapierDrive(R: Rapier, host: DriveHost, deps: RapierDeps): RapierDrive {
  return new RapierDrive(R, host, deps);
}
