// The player's car driven by Rapier's ray-cast vehicle (wheels, suspension)
// and the ported drive-v5 tyre model (sim/tyre.ts, #1997). Its chassis is a dynamic body in the shared Rapier world
// (PhysicsWorld, built by rapier-lab.ts), on that world's ground, concave house walls and props (mailboxes, bins, fence
// panels), so it can knock them over, and against the trunks and Skroten's gate round it (sim/driven-obstacles.ts), which
// drive() meets through collide; the shared world is the one stepper (rapier-run.ts). step() runs the vehicle
// controller once for its suspension and wheel ray-casts, then applies the tyre model's per-wheel forces itself; readBack()
// writes the body's pose into the car after the shared world steps, and the mesh is drawn between the body's last two
// poses (drawnPose). The world comes in as a DriveHost: production hands it the shared PhysicsWorld, tests a bare world.
// The car reports its own crashes (deps.crash); traffic and police stay on the old model. Pure: no three.js, no DOM. Rapier comes in as an argument: the module the shared world loaded (loadRapier
// in rapier-lab.ts).
import type * as RAPIER from '@dimforge/rapier3d-compat';
import { type ChassisFootprint, type DrivenObstacleDeps, DrivenObstacles } from '#game/sim/driven-obstacles';
import { STEP_S } from '#game/sim/fixed-step';
import { approach, limitYawRate, lockAngle, yawRate } from '#game/sim/handling';
import { CHASSIS_GROUPS, type Rapier, type SurfaceKind } from '#game/sim/physics-world';
import { CAR_TYRE, MEASURED_AT_KG, RAPIER_DRIVE } from '#game/sim/rapier-drive-tunables';
import { SURFACE_MU, tyreForce } from '#game/sim/tyre';
import {
  accelOf,
  brakeShare,
  dirtGripShare,
  gripShare,
  offroadGripShare,
  steerResponseOf,
  topSpeedOf,
} from '#game/sim/upgrades';
import { clampInside } from '#world/bounds';
import { Surface, type WorldBounds } from '#world/data';
import {
  boundaryKeep,
  type Car,
  DRIVING,
  flatPull,
  NO_FLAT,
  RAM_MS,
  REVERSE_TOP_MS,
  TURBO_AT,
  TURBO_S,
  WATER_TOP_MS,
} from './cars';
import { topSpeedShare, wrecked } from './health';

const WHEEL_RADIUS_M = 0.33;
const SUSPENSION_M = 0.3; // rest length of each wheel's spring
const CONNECT_Y_M = -0.1; // where the springs meet the body, below its centre
/** how far the model's origin (where it rests on the ground) is below the body's centre, when it's level (m) */
const GROUND_TO_CENTRE_M = SUSPENSION_M + WHEEL_RADIUS_M - CONNECT_Y_M;
// the chassis box runs from 0.3 m below the centre (as before: a level car's bottom stays clear of the ground) up to 0.67 m
// above it, the model's roof, so a rolled car rests on its roof instead of through the ground (the 0.3 box let it sink 0.37 m)
const CHASSIS_HALF_H_M = 0.485;
// how long the drawn ride height takes to follow the springs' resting length (s): a bump is quicker, so the body is seen
// to dip toward its wheels and come back, while a change of load, mass or stiffness settles it on its wheels. For this
// long after the car is placed it follows them at once: it is set down with its springs at full length and settles
// onto them, which the slow follow drew as a sink into the road and back
const RIDE_SETTLE_S = 0.6;
// how far a drawn wheel may move from where the model has it, up into its arch and down out of it (m): a model's arch has
// a few centimetres over its tyre, so past that the body is seen to bottom out on its wheel rather than swallow it
const WHEEL_LIFT_MAX_M = 0.08,
  WHEEL_DROP_MAX_M = 0.15;
const _lifts = [0, 0, 0, 0]; // wheelLifts' answer, blended between the last two steps
const EDGE_M = 4; // how far inside the world's edge the car is kept (m), as drive() does
const G = 9.81;
// newtons of braking per unit of brakeInput(), which physics.drive.brake tunes: their product, times the brakes' bite
// (above 1 once upgraded), is brakeN, the force the four wheels share (N). It asks more than the tyres can hold, so they
// set the stop, at their grip's peak along the wheel (BRAKE_GRIP_ALONG), about drive()'s DRIVING.BRAKE_MS2 (21; a test
// pins it)
const BRAKE_N_PER_UNIT = 144;
// the car the body was made for, moved further than this (m) from where the body left it, was put there by the game (a
// respawn, a teleport, another car), so the body is placed there and nothing is read back from it
const MOVED_BY_GAME_M = 0.5;
// a parked car this slow, moving and turning, is put to sleep (m/s, rad/s): above what the creep on a slope reaches
const PARKED_MS = 0.05;
const PARKED_RAD_S = 0.05;
const _edge = { x: 0, z: 0 };
// below this forward speed, or backing up, the car isn't sliding, as far as the camera is concerned (m/s)
const SLIP_FROM_MS = 1;
/** the least steer (of 1) that counts as steering one way: to start a slide, and to countersteer one */
const STEER_FROM = 0.3;
// S, or the stick pulled back (of 1): from this far it is the full foot brake (#2866). Short of it the brake is gentle, as
// the stick's counter-brake was: this share of the full brake per unit of pull, about drive()'s 17 m/s² of 21. Over the
// last FULL_BRAKE_BLEND before it the brake rises to full, so a phone's stick pulled past half doesn't jolt the car
const FULL_BRAKE_FROM = 0.5;
const GENTLE_BRAKE_PER_PULL = 0.8;
const FULL_BRAKE_BLEND = 0.1;
/** The share of the full foot brake that S, or the stick pulled `back` of the way, puts on (0 to 1). */
function footBrakeShare(back: number) {
  if (back >= FULL_BRAKE_FROM) return 1;
  const gentle = GENTLE_BRAKE_PER_PULL * back,
    rise = Math.max(0, (back - (FULL_BRAKE_FROM - FULL_BRAKE_BLEND)) / FULL_BRAKE_BLEND);
  return gentle + (1 - gentle) * rise;
}
// and from this far it counts as pressed: it ends a slide and keeps one from starting, where a stick pulled a little
// back while steering doesn't
const BRAKE_FROM = 0.3;
// a phone stick pulled back less than this (of 1) counts as not pulled at all: 4.4 px of the knob's 44, about a resting
// thumb's wobble. Without it a thumb a hair below centre turned Space's soft brake off for a gentle brake of next to
// nothing, which also dropped the drag of lifting off: Space slowed the car 1.0 m/s² instead of 4.9. S on a key is 1
const BACK_DEAD_ZONE = 0.1;
// what lifting off takes from a rolling car (m/s²), as drive()'s coasting: Space's soft brake keeps it on under its own
const LIFT_OFF_MS2 = 2;
// rolling forward faster than this (m/s), S is the foot brake; slower, the car is stopped, and S reverses after
// RAPIER_DRIVE.REVERSE_DELAY_S. The loop reads it too: rolling forward, S wins over W
export const ROLLING_MS = 0.5;
// once S has reversed, the car rolling forward faster than this (m/s) for REVERSE_LOST_S on end is going down a slope too
// steep for reverse to climb: S holds it on the brake instead until it is let go, or it would creep down, braking and
// letting go by turns. Held that long, so a jolt forward (backing into a wall, a bump) doesn't take the reverse away
const REVERSE_LOST_MS = 0.1;
const REVERSE_LOST_S = 0.2;
// the least a slide's wall comes in to, on ground too loose to pull with it (rad), so a slide still opens a little,
// and enough to hold a charge in: at 0.1 the band at the narrowest wall was 0.005 rad, under one step's swing, so no
// player could hold a charge there. It also takes in untuned grass at 30 m/s, about 0.14, so at high speed on low grip
// a slide may open up to about 0.05 rad further before it is held. Never past the slide's own cap (slideWidest)
export const SLIDE_LEAST_WALL_RAD = 0.15;
// and never from less than this (rad), so a slide all but straight charges nothing, even at the narrowest wall
// (SLIDE_LEAST_WALL_RAD), where the band is then 0.08 to 0.135 at physics.drive.drift-at-wall's default of 0.9, and
// 0.08 to 0.1275 at its least, 0.85: well under the least times SLIDE_LEAST_WALL_RAD, so the band never closes. A
// raised drift-sliding-tyres, or a raised drift-line-grip (up to 20, which reaches the floor on asphalt from about
// 6.5 m/s), brings the wall down to the floor
const SLIDE_CHARGE_LEAST_RAD = 0.08;
const _band = { from: 0, to: 0 };
/**
 * The band of openings a held slide charges a turbo in, for a wall (rad): past `from` and short of `to`, where it is at
 * its wall. Returns one reused object, as it runs every step.
 */
export function slideChargeBand(wall: number): Readonly<{ from: number; to: number }> {
  _band.from = Math.max(
    SLIDE_CHARGE_LEAST_RAD,
    Math.min(RAPIER_DRIVE.DRIFT_CHARGE_SLIP_RAD, RAPIER_DRIVE.DRIFT_CHARGE_SHARE * wall),
  );
  _band.to = RAPIER_DRIVE.DRIFT_AT_WALL_SHARE * wall;
  return _band;
}
// how much faster a full countersteer closes a held slide than it opens by itself, at the least (rad/s), whatever
// physics.drive.drift-steer-rate and drift-oversteer are set to: under it a full countersteer couldn't close a slide
const COUNTER_OVER_OVERSTEER_RAD_S = 0.5;
// the most of physics.drive.drift-oversteer the car's own countersteer in a held slide may take back (share): under 1,
// so a slide left alone still meets its wall (the comment on drift-oversteer in sim/rapier-drive-tunables.ts says so)
const SELF_CATCH_MOST_SHARE = 0.9;
/** What a full lock adds to or takes off a held slide's opening (rad/s): DRIFT_STEER_RATE, held so a full countersteer closes it. */
const steerRateOf = () =>
  Math.max(RAPIER_DRIVE.DRIFT_STEER_RATE, RAPIER_DRIVE.DRIFT_OVERSTEER + COUNTER_OVER_OVERSTEER_RAD_S);
// the least a fade runs over (m/s): `to` is held at least this far over `full`, so a tuned `to` at or under `full`
// can't divide by nothing
const FADE_LEAST_MS = 0.5;
// how much of a donut a held slide must be (donutHeld, 0–1) to charge a turbo at its wall
const DONUT_CHARGE_FROM = 0.5;
/** 1 at or under `full`, 0 at or over `to` (m/s), eased between; `to` is held at least FADE_LEAST_MS over `full` */
const fadeBelow = (v: number, full: number, to: number) => {
  const t = Math.min(1, Math.max(0, (v - full) / Math.max(FADE_LEAST_MS, to - full)));
  return 1 - t * t * (3 - 2 * t);
};
/** How much of a donut's a held slide at speed `v` (m/s) is (0–1): its wide wall, and its speed kept there (DRIFT_DONUT_*). */
export const donutShare = (v: number) => fadeBelow(v, RAPIER_DRIVE.DRIFT_DONUT_FULL_MS, RAPIER_DRIVE.DRIFT_DONUT_TO_MS);
/** How many times as hard as gripping a held slide at speed `v` (m/s) may pull the car round (DRIFT_TIGHT_*). */
export const tightPullShare = (v: number) =>
  1 +
  (RAPIER_DRIVE.DRIFT_TIGHT_PULL_SHARE - 1) *
    fadeBelow(v, RAPIER_DRIVE.DRIFT_TIGHT_FULL_MS, RAPIER_DRIVE.DRIFT_TIGHT_TO_MS);
// a car read back slower than this isn't slowed by a lower c.v: the share it keeps of next to nothing is noise (m/s)
const SLOWED_FROM_MS = 0.01;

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
/** one wheel's contact, filled in for each wheel in turn, so the step makes no object per wheel */
const _tyreContact = { load: 0, n0: 0, muScale: 0, rr: 0, demand: 0, forwardV: 0, lateralV: 0, alongScale: 1 };
const _lv = { x: 0, y: 0, z: 0 };
const _av = { x: 0, y: 0, z: 0 };
const _com = { x: 0, y: 0, z: 0 };
// what the body's place and turn are read into, and a vector handed to Rapier: the binding makes an object for each read
// or argument otherwise
const _t = { x: 0, y: 0, z: 0 };
const _q = { x: 0, y: 0, z: 0, w: 1 };
const _v = { x: 0, y: 0, z: 0 };
const setVec = (out: Vec3, x: number, y: number, z: number) => {
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
};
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
const AXLES = [
  [0, 1],
  [2, 3],
] as const; // each axle's left and right wheel, for the anti-roll bar

export interface RapierDeps {
  /**
   * the ground the wheels stand on at (x, z), where a car put there is set down when the host has no ground of its own
   * for it (DriveHost.drivenGroundAt): the ground as drawn, and in water the bed
   */
  heightAt(x: number, z: number): number;
  /** the ground's surface at (x, z), for the tyre's grip and rolling resistance */
  surfaceAt(x: number, z: number): Surface;
  /** the world's [x0, z0, x1, z1] (m): the world is not square since it grew east */
  bounds: WorldBounds;
  /** whether (x, z) is on Hagabanan's dirt, where the dirt-grip parts count, as in drive() */
  onTrack?(x: number, z: number): boolean;
  /** whether (x, z) is on a road, as drive() reads it: off it, on grass or dirt, a car is held to its off-road share. Absent, everywhere is road */
  onRoad?(x: number, z: number): boolean;
  /** whether (x, z) is in water, which puts a turbo out and stops a slide, as in drive() */
  inWater?(x: number, z: number): boolean;
  /**
   * the car hit something at `impactMs` (the sudden change of speed at its corners, m/s), its body at `at`: the damage and
   * what you hear and feel. `hit` is the other car's body if it was one (DriveHost.carOfCollider), else null, and
   * `speedMs` the car's speed just before the hit (m/s)
   */
  crash?(c: Car, hit: object | null, impactMs: number, at: { x: number; z: number }, speedMs: number): void;
  /**
   * the car touches the car `other` (DriveHost.carOfCollider) going faster than RAM_MS, each step it does, crash or not:
   * drive()'s rule for ramming a police car, which a glancing touch that changes the speed little still breaks
   */
  rammed?(c: Car, other: object): void;
  /**
   * the hedges, fences and walls round the plots and along the fields a circle at (x, z) of radius r touches, as bits
   * (1 << BoundaryKind), as drive() asks them: the car keeps boundaryKeep's share of its speed each second through them
   */
  boundariesTouching?(x: number, z: number, r: number): number;
  /** the trees' trunks, which stop the car unless it snaps them (snapTreesAhead, then trunkSnapped); null until made */
  readonly trunks?: DrivenObstacleDeps['trunks'];
  /** Skroten's gate, whose leaf stops the car while it is shut */
  readonly gate?: DrivenObstacleDeps['gate'];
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
  /** the car whose body this collider is, if any: which car the chassis hit */
  carOfCollider?(colliderHandle: number): object | null;
  /**
   * keep the ground as drawn under (x, z), the car's centre, for the chassis and its wheels, which pass through the
   * world's coarse terrain (CHASSIS_GROUPS); absent, they stand on whatever ground the world has
   */
  followDrivenGround?(x: number, z: number): void;
  /** the height of that ground at (x, z), NaN off it: where a car put there is set down */
  drivenGroundAt?(x: number, z: number): number;
  /** what the collider is (a car, a person, a prop, the ground, a wall), for the dev log of what a crash hit */
  surfaceOfCollider?(colliderHandle: number): SurfaceKind;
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
// the most one spring pushes (N): scaled with the mass, so a heavier car keeps the headroom the 1200 kg one has
const springCap = () => (RAPIER_DRIVE.SPRING_CAP_PER_1200_KG * RAPIER_DRIVE.MASS_KG) / MEASURED_AT_KG;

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
  private chassis: RAPIER.Collider | null = null; // the body's box, kept as it is made: scanTouching asks for its contacts
  private controller: RAPIER.DynamicRayCastVehicleController | null = null;
  private bound: Car | null = null; // the car the body was made for
  private lastX = 0; // where the body left the car last step: a car moved by anything else gets its body put back
  private lastZ = 0;
  private readonly touchedKinds: SurfaceKind[] = []; // what the chassis touched at its last crash: `touched`
  private builtGen = -1; // the registry's generation the body was made with: a mass or chassis change makes it again
  private readonly lastPose = newPose(); // the body after the step before last, and after the last: drawnPose blends them
  private readonly nowPose = newPose();
  private fresh = true; // placed since remember() last ran: the next remember() starts both poses there
  // drive()'s slide, as it keeps it on the Car: its side (0 when not sliding), its charge, the turbo's time left, the rear's recovery (s)
  private drift = 0;
  private charge = 0;
  private boost = 0;
  private loose = 0;
  private sinceHit = Number.POSITIVE_INFINITY; // since the last crash (s): the assist fades back in after one
  private brakeSpent = false; // a slide ran out of speed with Space still held: no rear brake until it is let go
  private stoppedS = 0; // how long S has been held with the car stopped (s): it reverses after RAPIER_DRIVE.REVERSE_DELAY_S
  private reverseLost = false; // S's reverse couldn't hold the car on a slope nose down: braked until S is let go
  private hasReversed = false; // S has reversed the car since it was pressed
  private forwardWhileReversingS = 0; // how long the car has rolled forward on end since S reversed it (s)
  private readonly speedAfter = { x: 0, z: 0, yaw: 0 }; // the body's speed along the ground and its turn (rad/s) as step() left it, before the world stepped
  private hasSpeedAfter = false; // set by step(), used up by the next read-back: a hit is only read across one world step
  private wroteV = Number.NaN; // the speed the read-back last wrote into the car's c.v (m/s): a rule that lowered it since slowed the car
  private drove = false; // step() drove the car in this step, so hold() leaves it be
  private stepped = false; // step() ran since the last read-back: a car not driven that something else moved is let go
  private readonly pull = { ax: 0, az: 0 }; // a line pulling the player's car (m/s², along the ground): Entrahaken's tow
  // what the car's parts make of its tyres' grip this step, as drive()'s: `all` everywhere, and `off` on top of it off
  // paving. Plain numbers, so tyres() reads them without an object made each step
  private gripAll = 1;
  private gripOff = 1;
  private gripAlong = 1; // and how much further they grip along than across: the brakes' share, while braking
  private groundGrip = 1; // the wheels on the ground's grip this step, as a share of dry asphalt's on stock tyres: the assist's cap
  private slideAim = 0; // the angle the held slide's steering has made so far (rad, open its own way), holdSlide's
  private yawCmd = 0; // the held slide's turn (rad/s, as the game's heading grows), eased to the one holdSlide asks for
  private readonly shove = { x: 0, z: 0 }; // a shove to the player's car's speed in its next step (m/s): a bass blast's
  // the springs' length with the car resting on all four wheels, followed over RIDE_SETTLE_S (m): where the model is drawn
  // from, so it stands on the road at whatever the springs carry. NaN until the car first stands on its wheels
  private restingLengthM = Number.NaN;
  private sincePlacedS = 0; // since place() set the body down (s): the ride height follows the springs at once until RIDE_SETTLE_S
  // how far each wheel is drawn from where the model has it, up (m), by WHEEL's order: its spring against restingLengthM
  private readonly liftByWheel = [0, 0, 0, 0];
  private readonly lastLiftByWheel = [0, 0, 0, 0]; // the same, a step before: wheelLifts blends the two, as drawnPose does the body

  // the trunks and the gate's leaf round the car, which the shared world doesn't hold: drive() met them through collide
  private readonly obstacles: DrivenObstacles;

  private readonly footprint: ChassisFootprint = { h: 0, halfW: 0, halfL: 0 }; // footprintOf's, reused every step

  constructor(R: Rapier, host: DriveHost, deps: RapierDeps) {
    this.R = R;
    this.host = host;
    this.deps = deps;
    this.obstacles = new DrivenObstacles(R, host.world, deps);
  }

  /** A car snapped trunk i: it stops the player's car no more, from this step's world step on. */
  trunkSnapped(i: number) {
    this.obstacles.snapped(i);
  }

  /**
   * Writes where the body is into the car it was made for: called after the shared world steps (main.ts), so the car
   * the game reads and draws between steps is the body's latest pose, not one step behind it; step() calls it again
   * first, which changes nothing then. A car the game moved since (or another car) keeps where the game put it, and
   * place() puts the body there.
   */
  readBack() {
    const c = this.bound,
      driven = this.stepped;
    this.stepped = false;
    // a car left standing that something else moved (a friend who drove off in it, traffic nudging it) is theirs to move:
    // its body is let go, or it would put the car back and stand where the car no longer is, meeting shots for it there
    if (this.body && c && !driven && (c.x !== this.lastX || c.z !== this.lastZ)) {
      this.release();
      return;
    }
    if (this.body && c && Math.hypot(c.x - this.lastX, c.z - this.lastZ) <= MOVED_BY_GAME_M) {
      const body = this.body;
      let t = body.translation(_t);
      const h = headingOf(body.rotation(_q));
      // as drive() keeps the car inside the world: past the terrain's edge there is no ground, and the body would fall
      _edge.x = t.x;
      _edge.z = t.z;
      clampInside(this.deps.bounds, _edge, EDGE_M);
      if (_edge.x !== t.x || _edge.z !== t.z) {
        body.setTranslation(setVec(_v, _edge.x, t.y, _edge.z), true);
        t = body.translation(_t);
      }
      c.x = this.lastX = t.x;
      c.z = this.lastZ = t.z;
      c.h = h;
      this.takeSlowdown(c, body);
      const lvNow = body.linvel(_lv);
      c.vh = Math.atan2(lvNow.x, -lvNow.z);
      // the speed along the way it goes, as drive()'s c.v, which the speedometer and the sounds read: in a donut the nose
      // points a radian off it, where the speed along the nose is about half. Negative backing up; only the sign turns
      // over as a spinning car goes past sideways, so the speedometer doesn't drop to nothing there
      c.v = this.wroteV = Math.sign(this.forwardSpeed(c, lvNow)) * Math.hypot(lvNow.x, lvNow.z);
      // the camera turns with the slip (camera-rig.ts): slow, the velocity's direction is noise, and backing up it is half a
      // turn, so neither counts as a slide; and capped as drive() caps it
      c.slip =
        c.v < SLIP_FROM_MS
          ? 0
          : Math.max(-DRIVING.DRIFT_MAX_SLIP, Math.min(DRIVING.DRIFT_MAX_SLIP, wrapAngle(c.h - c.vh)));
      if (c.slip === 0) c.vh = c.h;
      c.wet = this.deps.inWater?.(c.x, c.z) ?? false;
      // a police car rammed, by the speed just before this step's contacts took any of it, as drive() reads c.v before its
      // push-out slows it; once a world step, as step()'s own call of this one comes after none. Before the crash, so the star is counted
      // before anything the crash does
      if (this.hasSpeedAfter && this.deps.rammed && Math.hypot(this.speedAfter.x, this.speedAfter.z) > RAM_MS) {
        this.ramming = c;
        this.tellCarsTouching(this.ramEach); // every car it touches, as drive() checks each
        this.ramming = null;
      }
      // a wall, a car or a heavy prop took the body's speed in the world's step: a crash, as drive()'s push-out reads one
      if (this.hasSpeedAfter) {
        // the change at the car's ends, not only its middle: a corner hit sends most of it into a turn, as drive()'s
        // closing speed at the contact counts it
        const lv = body.linvel(_lv),
          hit =
            Math.hypot(lv.x - this.speedAfter.x, lv.z - this.speedAfter.z) +
            (Math.abs(body.angvel(_av).y - this.speedAfter.yaw) * c.T.lengthM) / 2;
        if (hit > RAPIER_DRIVE.CRASH_DV_MS) {
          this.drift = this.loose = this.boost = 0; // a hit ends the slide, and the turbo with it, as a wall does in drive()
          this.sinceHit = 0;
          this.deps.crash?.(c, this.carTouching(), hit, t, Math.hypot(this.speedAfter.x, this.speedAfter.z));
        }
      }
      this.hasSpeedAfter = false;
      c.drift = this.drift;
      c.charge = this.charge;
      c.boost = this.boost;
      c.loose = this.loose;
    }
  }

  /**
   * The game's rules slow a car by writing its c.v, as drive() reads it: a moose hit keeps MOOSE_HIT_KEEP of it, a snapped
   * tree takes what snapping costs, getting out stops it. Here the body's velocity is the car's speed, and the read-back
   * would write over the lower c.v, so a speed lowered since the last read-back slows the body by as much, along the
   * ground and in its turn. The speed the crash check compares with is lowered with it, or the loss would count as a
   * second crash. A speed raised, or turned round, is left to the body.
   */
  private takeSlowdown(c: Car, body: RAPIER.RigidBody) {
    const was = this.wroteV;
    if (!(Math.abs(was) > SLOWED_FROM_MS) || c.v === was) return;
    const keep = c.v / was;
    if (!(keep >= 0 && keep < 1)) return;
    const lv = body.linvel(_lv);
    lv.x *= keep;
    lv.z *= keep;
    body.setLinvel(lv, true);
    const av = body.angvel(_av);
    av.y *= keep;
    body.setAngvel(av, true);
    this.speedAfter.x *= keep;
    this.speedAfter.z *= keep;
    this.speedAfter.yaw *= keep;
  }

  // the other car the chassis is touching, by the shared world's own contacts, or null for a wall, a prop or the ground,
  // at a crash: what it touches goes into `touched` meanwhile
  private carTouching(): object | null {
    if (!this.chassis) return null;
    this.shouldRecordTouch = true;
    this.touchedKinds.length = 0;
    return this.scanTouching(null);
  }

  // tells `each` of every car the chassis touches, logging nothing. It runs every world step while the car rams, so its
  // callbacks are made once, and what they share is in fields
  private tellCarsTouching(each: (car: object) => void) {
    this.shouldRecordTouch = false;
    this.scanTouching(each);
  }

  private scanTouching(each: ((car: object) => void) | null): object | null {
    const own = this.chassis;
    if (!own) return null;
    this.touchEach = each;
    this.touchHit = null;
    this.host.world.contactPairsWith(own, this.touchPair);
    this.touchEach = null;
    return this.touchHit;
  }

  private shouldRecordTouch = false; // scanTouching's own: whether it logs into `touched`
  private touchEach: ((car: object) => void) | null = null; // and whom it tells of each car
  private touchHit: object | null = null; // the first car it found
  private touchingNow = false; // the pair touchPair looks at has a contact
  private ramming: Car | null = null; // the car ramEach tells `rammed` of, while it runs
  private readonly ramEach = (other: object) => {
    if (this.ramming) this.deps.rammed?.(this.ramming, other);
  };
  private readonly countContact = (manifold: RAPIER.TempContactManifold) => {
    if (manifold.numContacts() > 0) this.touchingNow = true;
  };
  private readonly touchPair = (other: RAPIER.Collider) => {
    const own = this.chassis;
    if (!own) return;
    this.touchingNow = false;
    this.host.world.contactPair(own, other, this.countContact);
    if (!this.touchingNow) return;
    const kind = this.shouldRecordTouch ? this.host.surfaceOfCollider?.(other.handle) : undefined;
    if (kind) this.touchedKinds.push(kind); // a host that can't tell (a test's bare world) logs nothing
    const car = this.host.carOfCollider?.(other.handle) ?? null;
    if (car) this.touchEach?.(car);
    this.touchHit ??= car;
  };

  /** What the chassis touched at its last crash (a car, a prop, the ground, a wall), for the dev log of what it hit. */
  get touched(): readonly SurfaceKind[] {
    return this.touchedKinds;
  }

  /** Keeps the body's pose after this step, and the one before it, for drawnPose: called after the shared world steps. */
  remember() {
    const body = this.body;
    if (!body) return;
    copyPose(this.lastPose, this.nowPose);
    copyPose(this.nowPose, body.translation(_t), body.rotation(_q));
    if (this.fresh) copyPose(this.lastPose, this.nowPose); // just placed: nothing to come from
    this.fresh = false;
  }

  /** The player's car this step: drives it with the intents, from where the read-back after the last world step put it. */
  step(c: Car, thr: number, steer: number, brake: boolean, _dt: number) {
    this.stepped = true; // driven: where the game put the car, it is placed below, not let go
    this.readBack();
    this.stepped = true; // and the read-back after this step's world step reads it as driven too
    let carried: Carried | null = null;
    if (this.body && this.builtGen !== RAPIER_DRIVE.generation) {
      // a mass or chassis change: the driven body goes, and place() makes one with the new numbers. When it is this car's
      // and still where the car is, the new one takes its pose and speed, so a slider dragged mid-slide doesn't set the
      // car level and still every frame
      const old = this.body;
      if (c === this.bound && Math.hypot(c.x - this.lastX, c.z - this.lastZ) <= MOVED_BY_GAME_M)
        carried = { t: old.translation(), q: old.rotation(), lv: old.linvel(), av: old.angvel() };
      if (this.controller) this.host.world.removeVehicleController(this.controller);
      this.controller = null;
      this.host.world.removeRigidBody(old);
      this.body = this.chassis = null;
      this.bound = null;
    }
    if (c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > MOVED_BY_GAME_M) this.place(c);
    if (carried && this.body) this.takeOver(this.body, carried);
    const ctl = this.controller;
    const body = this.body;
    if (!ctl || !body) return;
    // eased in as drive() eases them, by the car's own responses: a key snaps to full, and a full lock at once threw the
    // rear out
    const steerIn = steer; // the key as pressed: a slide and a flick read it, as in drive()
    // S, or the stick pulled back, as pressed: the brakes read it, not the eased throttle, so they bite at once
    const pulledBy = Math.max(0, Math.min(1, -thr)),
      back = pulledBy < BACK_DEAD_ZONE ? 0 : pulledBy,
      pressesBrake = back >= BRAKE_FROM;
    if (thr < 0 && back === 0) thr = 0; // a resting thumb is no throttle either: the engine's sound reads c.thr
    thr = c.thr = Math.abs(thr - c.thr) < 0.02 ? thr : approach(c.thr, thr, c.T.handling.throttleResponseS, STEP_S);
    // a flat tyre drags the car toward its side, as in drive()
    steer = c.st = approach(c.st, Math.max(-1, Math.min(1, steer + flatPull(c))), steerResponseOf(c), STEP_S);
    if (wrecked(c)) {
      thr = c.thr = 0;
      this.boost = 0;
    } // the engine is dead: it only rolls to a stop, as in drive()
    body.wakeUp(); // a parked car hold() put to sleep
    const acc = accelOf(c),
      // with Plåt-Pelle's engine tune and the EPA's limiter switch, as drive() has them: the engine pulls by it
      top = topSpeedOf(c),
      road = this.deps.onRoad?.(c.x, c.z) ?? true,
      dirt = !road && (this.deps.onTrack?.(c.x, c.z) ?? false),
      // and the speed it is held to, as drive()'s limit is: its off-road share on grass, a better one on Hagabanan's
      // dirt, a wade in water, and lower with damage and a flat tyre; 0 wrecked, braked to a stop
      limit =
        (c.wet ? WATER_TOP_MS : top * (road ? 1 : dirt ? c.T.off + (1 - c.T.off) * DRIVING.DIRT_SHARE : c.T.off)) *
        topSpeedShare(c.dmg) *
        (c.flat === NO_FLAT ? 1 : DRIVING.FLAT_TOP);
    const v = this.forwardSpeed(c);
    // drive()'s slide: Space and a steer at speed start one; letting go of Space ends it, and a slide long enough charges
    // a turbo that fires when it ends. S ends it with no turbo, and brakes (#2866). Water stops it
    if (this.drift) {
      // its speed along the way it goes, as drive()'s: a donut's nose points a radian off it, where the speed along the
      // nose is half
      const lv = body.linvel(_lv);
      // only letting go of Space ends it, its turbo and the straightening up, or S, with no turbo, or a slide left at its
      // wall washing out (holdSlide): a countersteer with Space held closes it, where it once caught it and fired the turbo, which players
      // took for a boost they hadn't asked for (#2861)
      if (!brake || pressesBrake || Math.hypot(lv.x, lv.z) < DRIVING.DRIFT_KEEP_V || c.wet) {
        const boostS = this.charge > TURBO_AT[1] ? TURBO_S[1] : this.charge > TURBO_AT[0] ? TURBO_S[0] : 0;
        if (!brake && !pressesBrake && boostS > 0) this.boost = boostS;
        this.drift = 0;
        this.loose = RAPIER_DRIVE.RECOVER_S;
        // run out of speed with Space still held: no rear brake until it is let go, or the car sits still and ignores the
        // throttle. Not when S ended it: once S is let go, Space still held brakes softly again, as Space held straight
        // does, and a steer at speed starts a slide again, as it would
        if (brake && !pressesBrake) this.brakeSpent = true;
      }
    } else if (brake && !pressesBrake && v > DRIVING.DRIFT_MIN_V && Math.abs(steerIn) > STEER_FROM && !c.wet) {
      // a slide that ran out of speed or hit water starts again with Space held, as drive()'s does. With S held too, S
      // brakes and no slide starts
      this.drift = Math.sign(steerIn);
      this.charge = 0;
      this.slideAim = Math.max(0, this.slideOpen(body)); // from the angle it has, a flick's included
      // from the turn it has (the body's turn about y is π − h), within what the slide may hold, so a flick's spin
      // carried in doesn't open it past its cap
      const most = RAPIER_DRIVE.DRIFT_ASSIST_MS2 / Math.max(1, v);
      this.yawCmd = Math.max(-most, Math.min(most, -body.angvel(_av).y));
    }
    // drive()'s flick: the steering held one way long enough to load the car, then thrown the other, breaks the rear loose
    // a little more each time, and swings the nose with a turn of its own
    c.flickT += STEP_S;
    if (Math.abs(steerIn) > 0.5) {
      const d = Math.sign(steerIn);
      if (
        d !== c.flickDir &&
        c.flickT < DRIVING.FLICK_S &&
        c.flickHeld >= DRIVING.FLICK_LOAD_S &&
        v > DRIVING.DRIFT_MIN_V &&
        !this.drift &&
        !c.wet
      ) {
        this.loose = Math.min(RAPIER_DRIVE.RECOVER_S, this.loose + RAPIER_DRIVE.FLICK_LOOSE_S);
        const av = body.angvel(_av),
          spin = RAPIER_DRIVE.FLICK_YAW_SHARE * DRIVING.FLICK_SPIN * (this.loose / RAPIER_DRIVE.RECOVER_S);
        _av.y = av.y - d * spin; // the body's turn about y is π − h, so h grows as it falls
        body.setAngvel(_av, true);
      }
      c.flickHeld = d === c.flickDir && c.flickT < DRIVING.FLICK_S ? c.flickHeld + STEP_S : 0;
      c.flickDir = d;
      c.flickT = 0;
    }
    // a slide charges only while the player holds it: off its wall, or at it in a donut, steered into at full throttle
    // (donutHeld), as every slide charged before #2861. One left alone at the wall earns no turbo. The donut challenge
    // counts on the turbo that carries a run past letting go
    if (this.drift) {
      const lv = body.linvel(_lv),
        now = Math.hypot(lv.x, lv.z),
        wall = this.slideWidest(c, now),
        open = this.slideOpen(body),
        band = slideChargeBand(wall);
      if (open > band.from && (this.slideAim < band.to || this.donutHeld(now, steer, thr) > DONUT_CHARGE_FROM))
        this.charge += STEP_S;
    }
    this.boost = c.wet ? 0 : Math.max(0, this.boost - STEP_S);
    this.loose = Math.max(0, this.loose - STEP_S);
    this.sinceHit += STEP_S;
    if (!brake) this.brakeSpent = false;
    // S while rolling forward is the foot brake on all four wheels, the steering's assist still on, so braking through a
    // bend never starts a slide (#2866). Stopped, it holds the car for REVERSE_DELAY_S, then reverses; rolling back
    // already, it reverses at once. Never while sliding: S has just ended the slide above, or it was too light to. On a
    // slope too steep to back up, it holds the car on the brake until let go (REVERSE_LOST_MS)
    const rolling = v > ROLLING_MS;
    // a slide counts none of it: a donut's nose can turn slower than ROLLING_MS with the stick a little back, and the
    // reverse it counted would be lost, holding the car on the brake once the slide ends
    const pulled = back > 0 && !this.drift;
    // stopped is its speed along the ground, not along the nose: a car still skating sideways after S ended its slide
    // reads near nothing along the nose, and S counted down to reverse under it, letting go of the brake mid-slide
    const groundNow = body.linvel(_lv),
      stopped = !rolling && Math.hypot(groundNow.x, groundNow.z) < ROLLING_MS;
    this.stoppedS = pulled && stopped ? this.stoppedS + STEP_S : 0;
    if (!pulled) this.reverseLost = this.hasReversed = false;
    // a wrecked car's dead engine has no reverse: S holds it on the brake, or the brake would let go and it would roll
    let reversing =
      pulled &&
      !rolling &&
      !this.reverseLost &&
      !wrecked(c) &&
      (v < -ROLLING_MS || this.stoppedS >= RAPIER_DRIVE.REVERSE_DELAY_S);
    if (reversing) this.hasReversed = true;
    // counted on through a roll past ROLLING_MS, where S brakes, so a steep slope can't reset it by turns
    this.forwardWhileReversingS = this.hasReversed && v > REVERSE_LOST_MS ? this.forwardWhileReversingS + STEP_S : 0;
    if (this.forwardWhileReversingS >= REVERSE_LOST_S) {
      this.reverseLost = true;
      reversing = false;
    }
    // the foot brake on all four wheels, harder on Plåt-Pelle's brakes
    const bite = brakeShare(c.parts),
      pressed = this.drift || back === 0 || reversing ? 0 : rolling ? footBrakeShare(back) : 1,
      // Space's soft brake, below, as a share of the foot brake: its rear pair's brake and the lift-off drag under it
      spaceShare =
        (RAPIER_DRIVE.HANDBRAKE_SHARE / 2 + (RAPIER_DRIVE.MASS_KG * LIFT_OFF_MS2) / (brakeInput() * BRAKE_N_PER_UNIT)) /
        bite,
      // Space with the wheel straight, or too slow to slide: a soft brake on the rear wheels. With S, or the stick pulled
      // back, the harder of the two brakes, so a light pull never brakes less than Space alone; S on a key is the foot
      // brake, even where the tunables set Space's share at or over it. Not while sliding or reversing, nor after a slide
      // ran out of speed with Space still held
      handbraking =
        brake &&
        !this.drift &&
        !this.brakeSpent &&
        !reversing &&
        (pressed === 0 || (pressed < 1 && pressed <= spaceShare)),
      foot = handbraking ? 0 : pressed;
    // the brake lights, and the tyre and engine sounds' braking: S's, whichever brake is harder, and a burnout's, the
    // throttle against Space's brake at a stop (W and Space, or W and S, which carPedalsOf hands on as Space; #1182)
    c.brk = pressed > 0 || (handbraking && thr > 0 && Math.abs(v) < ROLLING_MS);
    // the rear's sideways grip: a share while it slides (the slide's own turn and line are drive()'s, below), coming back
    // over RECOVER_S after, and as the slide left opens past RAPIER_DRIVE.DRIFT_HOLD_SLIP_RAD, all of it at DRIFT_FULL_SLIP_RAD
    const low = RAPIER_DRIVE.DRIFT_REAR_GRIP,
      hold = RAPIER_DRIVE.DRIFT_HOLD_SLIP_RAD,
      // the slide's own angle, not c.slip, which the camera's cap holds at DRIFT_MAX_SLIP
      lvNow = body.linvel(_lv),
      rawSlip = Math.hypot(lvNow.x, lvNow.z) < SLIP_FROM_MS ? 0 : wrapAngle(c.h - Math.atan2(lvNow.x, -lvNow.z)),
      opened = Math.max(
        0,
        // a tuned full angle at or below the hold angle would divide by nothing
        Math.min(1, (Math.abs(rawSlip) - hold) / Math.max(0.01, RAPIER_DRIVE.DRIFT_FULL_SLIP_RAD - hold)),
      ),
      held = low + (1 - low) * opened * opened * (3 - 2 * opened),
      // after a slide or a flick the hold stays too, or the rear lets go just as the turbo fires
      rearGrip = this.drift
        ? low
        : this.loose > 0
          ? Math.max(held, low + (1 - low) * (1 - this.loose / RAPIER_DRIVE.RECOVER_S) ** 2)
          : 1;
    // the numbers the registry tunes (sim/rapier-drive-tunables.ts) are set every step, so a change applies at once
    for (let i = 0; i < 4; i++) {
      ctl.setWheelSuspensionStiffness(i, RAPIER_DRIVE.SUSPENSION_STIFFNESS);
      ctl.setWheelSuspensionCompression(i, RAPIER_DRIVE.SUSPENSION_DAMPING);
      ctl.setWheelSuspensionRelaxation(i, RAPIER_DRIVE.SUSPENSION_DAMPING);
      ctl.setWheelMaxSuspensionForce(i, springCap());
    }
    const s = -lockAngle(v, steer, RAPIER_DRIVE.LOCK_FADE_MS); // the same lock fade as the assist's yawRate(): at speed the front wheels turn less
    for (const i of FRONT) ctl.setWheelSteering(i, s);
    // the controller is for suspension and wheel ray-casts only (its own friction is off, wheels()); running it first
    // populates wheelSuspensionForce, contact points and normals for this step
    this.host.followDrivenGround?.(c.x, c.z);
    this.obstacles.follow(c.x, c.z, this.footprintOf(c));
    ctl.updateVehicle(STEP_S, undefined, CHASSIS_GROUPS);
    this.antiRoll(ctl, body);
    this.followSprings(ctl);
    if (this.shove.x !== 0 || this.shove.z !== 0) {
      body.applyImpulse(setVec(_v, RAPIER_DRIVE.MASS_KG * this.shove.x, 0, RAPIER_DRIVE.MASS_KG * this.shove.z), true);
      this.shove.x = this.shove.z = 0;
    }
    const { pull } = this,
      isPulled = pull.ax !== 0 || pull.az !== 0;
    if (isPulled)
      body.applyImpulse(
        setVec(_v, RAPIER_DRIVE.MASS_KG * pull.ax * STEP_S, 0, RAPIER_DRIVE.MASS_KG * pull.az * STEP_S),
        true,
      );
    // a slide left opened past its hold angle is damped toward its line, so it settles instead of spinning out; a held
    // slide's turn is set outright, below
    body.setAngularDamping(
      RAPIER_DRIVE.ANGULAR_DAMPING + (!this.drift && this.loose > 0 ? RAPIER_DRIVE.DRIFT_YAW_DAMPING * opened : 0),
    );
    // the longitudinal demand of drive()'s engine formula, in newtons
    let a = 0;
    // in a slide the tyres only steer it: its speed follows drive()'s rule, below, after them
    if (this.drift || foot > 0) a = 0;
    // Space's soft brake cuts the engine, and adds to what lifting off takes, which carries on under it
    else if (handbraking) a = Math.abs(v) > 0.05 ? -Math.sign(v) * LIFT_OFF_MS2 : 0;
    else if (reversing)
      a = v > -REVERSE_TOP_MS ? acc * 0.6 * Math.min(0, thr) : 0; // reverse pushes up to drive()'s top speed backing up
    else if (thr > 0) a = acc * (1 - (0.6 * Math.max(0, v)) / top) * thr;
    else if (Math.abs(v) > 0.05) a = -Math.sign(v) * LIFT_OFF_MS2;
    // over the speed it is held to the throttle adds nothing, as in drive(): the engine formula only reaches nothing at 1.67×
    // top. On a road, where nothing but its own top speed holds it, the excess fades as drive()'s does, so a turbo's speed
    // carries on after it ends; off it, or over a lower limit, it is braked. Never more than this step's speed, so a car
    // braked to a stop isn't pushed back past it. A tow line's pull is held the same way, as drive() holds it
    const cap = limit * (this.boost > 0 ? DRIVING.TURBO_TOP : 1),
      ownTop = top * (this.boost > 0 ? DRIVING.TURBO_TOP : 1);
    if (v > cap) {
      a = Math.min(a, 0);
      const fades = road && !c.wet && cap >= ownTop,
        less = fades ? (v - cap) * DRIVING.OVERSPEED_DRAG : RAPIER_DRIVE.OVERSPEED_BRAKE_MS2;
      a -= Math.min(RAPIER_DRIVE.OVERSPEED_BRAKE_MS2, less, v / STEP_S);
    }
    // backing up faster than drive() lets a car, down a hill, it is braked back to it
    if (v < -REVERSE_TOP_MS) a += Math.min(RAPIER_DRIVE.OVERSPEED_BRAKE_MS2, (-REVERSE_TOP_MS - v) / STEP_S);
    const engineN = RAPIER_DRIVE.MASS_KG * a, // all four wheels share the push: on the rear alone it tops out near half the grip, below every car's acc
      brakeN = foot * brakeInput() * BRAKE_N_PER_UNIT * bite,
      // and Space's on the rear pair alone, with no upgrade: each rear wheel takes its share of a foot-braked wheel's
      rearBrakeN = handbraking ? (RAPIER_DRIVE.HANDBRAKE_SHARE * brakeInput() * BRAKE_N_PER_UNIT) / 4 : 0;
    // the tyres' grip with the car's parts, as drive()'s. Foot braking, the brakes' share grips harder along the wheel
    // only: the tyres, not the brake, set how hard the car stops, so the brakes Plåt-Pelle sells stop it shorter, and
    // don't turn it harder. Not for Space's rear brake, so its stop stays soft
    this.gripsOf(c, foot > 0 ? bite * RAPIER_DRIVE.BRAKE_GRIP_ALONG : 1);
    const before = body.linvel(_lv),
      speedBefore = Math.hypot(before.x, before.z);
    this.tyres(ctl, body, s, engineN, brakeN, rearGrip, rearBrakeN);
    const grounded =
      ctl.wheelIsInContact(0) || ctl.wheelIsInContact(1) || ctl.wheelIsInContact(2) || ctl.wheelIsInContact(3);
    // the turbo pushes the car along the way it goes, as drive()'s adds to its speed: through the tyres, which are still
    // sliding as a slide ends, it was mostly spent before they gripped again
    if (this.boost > 0 && grounded) this.turbo(body, cap);
    if (!this.drift && grounded) this.assist(c, body, steer);
    if (this.drift) {
      // what the sliding tyres scrubbed past the slide's own pull (acc·DRIFT_THROTTLE·thr − DRIFT_DRAG) is given back along the
      // way the car goes, so a slide at full throttle powers on, more than drive()'s DRIFT_THR lets traffic, and lasts as long as Space is held.
      // At its wall the throttle gives nothing and it loses DRIFT_WALL_DRAG instead, so a slide left there washes out
      // under DRIVING.DRIFT_KEEP_V and ends with no turbo: holding a slide is the player's work. A donut is the
      // exception: at donut speeds, steered into at full throttle, the wall takes nothing (donutHeld), so it goes round
      // the same circle, never faster, so never wider
      const lv = body.linvel(_lv),
        now = Math.hypot(lv.x, lv.z),
        atWall = this.slideAim >= RAPIER_DRIVE.DRIFT_AT_WALL_SHARE * this.slideWidest(c, now),
        // never past the speed it is held to, as drive() caps its slide at its limit: a limping or flat-tyred car's
        // slide doesn't speed it up past it
        held = Math.min(
          speedBefore +
            (atWall
              ? -RAPIER_DRIVE.DRIFT_WALL_DRAG * (1 - this.donutHeld(now, steer, thr))
              : (thr > 0 ? acc * RAPIER_DRIVE.DRIFT_THROTTLE * thr : 0) - DRIVING.DRIFT_DRAG) *
              STEP_S,
          cap,
        ),
        // a car over the speed it is held to (a limping one, or one slid onto grass) is braked down to it no harder than
        // OVERSPEED_BRAKE_MS2, as outside a slide, not in one step
        want = atWall ? Math.max(now - RAPIER_DRIVE.OVERSPEED_BRAKE_MS2 * STEP_S, held) : held;
      // at its wall only on the ground, as holdSlide: in the air there are no tyres to wash the slide out on
      if (now > 0.1 && (atWall ? grounded : want > now)) {
        const k = (RAPIER_DRIVE.MASS_KG * (want - now)) / now;
        body.applyImpulse(setVec(_v, lv.x * k, 0, lv.z * k), true);
      }
      // on the ground only: in the air there is nothing to turn the line on, and a body bent in flight reads as wrong
      if (grounded) this.holdSlide(c, body, steer);
    }
    this.throughBoundaries(c, body);
    const after = body.linvel(_lv);
    this.speedAfter.x = after.x;
    this.speedAfter.z = after.z;
    this.speedAfter.yaw = body.angvel(_av).y;
    this.hasSpeedAfter = true;
    this.drove = true;
  }

  // Through a hedge, a fence or a stone wall the car is slowed, never stopped, as drive() slows it: boundaryKeep's share
  // of its speed along the ground each second, the hardest of what its body touches
  private throughBoundaries(c: Car, body: RAPIER.RigidBody) {
    const touching = this.deps.boundariesTouching;
    if (!touching) return;
    const keep = boundaryKeep(c, touching);
    if (keep >= 1) return;
    const lv = body.linvel(_lv),
      k = keep ** STEP_S;
    lv.x *= k;
    lv.z *= k;
    body.setLinvel(lv, true);
  }

  // The turbo's push this step, along the way the car goes, up to `held`, the speed the car is held to with the turbo:
  // along the nose from a standstill or rolling backwards, as drive() adds it to the speed forward
  private turbo(body: RAPIER.RigidBody, held: number) {
    const lv = body.linvel(_lv),
      sp = Math.hypot(lv.x, lv.z),
      h = headingOf(body.rotation(_q)),
      nx = Math.sin(h),
      nz = -Math.cos(h),
      along = sp > SLIP_FROM_MS && lv.x * nx + lv.z * nz > 0,
      dv = Math.min(DRIVING.TURBO_ACC * STEP_S, held - (along ? sp : lv.x * nx + lv.z * nz));
    if (dv <= 0) return;
    const dx = along ? lv.x / sp : nx,
      dz = along ? lv.z / sp : nz;
    body.applyImpulse(setVec(_v, RAPIER_DRIVE.MASS_KG * dv * dx, 0, RAPIER_DRIVE.MASS_KG * dv * dz), true);
  }

  /**
   * Out of a held slide, drive()'s handling over the tyres': the nose's turn is pulled toward the one drive() steers (its
   * yawRate, held to RAPIER_DRIVE.LAT_MAX_MS2 (or its type's latMaxMs2) of sideways pull on dry asphalt, less on looser ground and more on grippier tyres), and a slide past RAPIER_DRIVE.LINE_ASSIST_FROM_RAD has its line turned back toward
   * the nose at drive()'s grip, never more than DRIVING.DRIFT_MAX_SLIP open. Right after a slide or a flick both come back
   * as drive()'s rear grip does, over RECOVER_S, so the slide carries on a while. After a hit both are held off and fade
   * back in over ASSIST_AFTER_CRASH_S, so the hit's spin plays out. Backing up, the tyres alone.
   */
  private assist(c: Car, body: RAPIER.RigidBody, steer: number) {
    const lv = body.linvel(_lv),
      fwd = this.forwardSpeed(c, lv);
    if (fwd < SLIP_FROM_MS) return;
    const afterHit = Math.min(1, this.sinceHit / Math.max(STEP_S, RAPIER_DRIVE.ASSIST_AFTER_CRASH_S)),
      eased = afterHit * afterHit * (3 - 2 * afterHit);
    if (eased <= 0) return;
    const back = this.loose > 0 ? (1 - this.loose / RAPIER_DRIVE.RECOVER_S) ** 2 : 1,
      asked = limitYawRate(
        yawRate(fwd, steer, c.T.handling.wheelbaseM, RAPIER_DRIVE.LOCK_FADE_MS),
        fwd,
        (c.T.handling.latMaxMs2 ?? RAPIER_DRIVE.LAT_MAX_MS2) * this.groundGrip,
      ),
      av = body.angvel(_av),
      now = -av.y, // the body's turn about y is π − h, so h grows as it falls
      // right after a slide or a flick, a turn past what the steering asks dies away at drive()'s SPIN_DECAY, so a flick
      // keeps its swing; one the steering asks for comes back with the rear's grip
      spinning = now * asked < 0 || Math.abs(now) > Math.abs(asked),
      // but a turn the player steers against is being caught: it is pulled to the steering's at the full rate, or a
      // countersteer straightened the car slower than letting go of the wheel did
      countering = now * steer < 0 && Math.abs(steer) > STEER_FROM,
      gain = Math.min(1, RAPIER_DRIVE.STEER_ASSIST * STEP_S),
      k =
        eased *
        (this.loose > 0 && !countering ? (spinning ? Math.min(gain, DRIVING.SPIN_DECAY * STEP_S) : gain * back) : gain);
    av.y = -(now + (asked - now) * k);
    body.setAngvel(av, true);
    const sp = Math.hypot(lv.x, lv.z),
      vh = Math.atan2(lv.x, -lv.z),
      from = RAPIER_DRIVE.LINE_ASSIST_FROM_RAD,
      slip0 = wrapAngle(headingOf(body.rotation(_q)) - vh),
      over = Math.abs(slip0) - from;
    if (over <= 0) return;
    const grip =
        // drive()'s grip, its gripping part held to the ground's (which has Hagabanan's dirt and the parts in it)
        RAPIER_DRIVE.DRIFT_LINE_GRIP +
        Math.max(0, DRIVING.GRIP * this.groundGrip - RAPIER_DRIVE.DRIFT_LINE_GRIP) * back,
      slip1 = Math.sign(slip0) * Math.min(DRIVING.DRIFT_MAX_SLIP, from + over * (1 - Math.min(1, grip * STEP_S))),
      vh1 = vh + (slip0 - slip1);
    let dx = Math.sin(vh1) * sp - lv.x,
      dz = -Math.cos(vh1) * sp - lv.z;
    const dv = Math.hypot(dx, dz),
      room = eased * RAPIER_DRIVE.DRIFT_ASSIST_MS2 * STEP_S;
    if (dv > room) {
      dx *= room / dv;
      dz *= room / dv;
    }
    lv.x += dx;
    lv.z += dz;
    body.setLinvel(lv, true);
  }

  /** The held slide's own angle (rad), open its own way when positive: between the nose and the way the body goes. */
  private slideOpen(body: RAPIER.RigidBody) {
    const lv = body.linvel(_lv);
    return this.drift * wrapAngle(headingOf(body.rotation(_q)) - Math.atan2(lv.x, -lv.z));
  }

  /**
   * How much a held slide at speed `v` (m/s) is held as a donut (0–1): its donutShare, times how far it is steered into
   * (`steer`, of 1) and the throttle. At its wall it loses that much less of DRIFT_WALL_DRAG, and over DONUT_CHARGE_FROM
   * it charges there. Left alone or off the throttle it is 0, so a slide doesn't hold by itself.
   */
  private donutHeld(v: number, steer: number, thr: number) {
    return donutShare(v) * Math.min(1, Math.max(0, steer * this.drift)) * Math.min(1, Math.max(0, thr));
  }

  /**
   * The widest a held slide may open at speed `v` (rad), the wall a slide left alone comes round to: RAPIER_DRIVE.DRIFT_SLIP_RAD
   * (a car type's drift.maxSlipRad), never wider than pulls DRIFT_TIGHT_PULL_SHARE times as hard as gripping may, and
   * opened toward DRIFT_DONUT_SLIP_RAD at donut speeds (donutShare). Never wider than the line's cap
   * (DRIVING.DRIFT_MAX_SLIP, or the car type's drift.maxSlipRad), whatever the tunables say: past the cap the nose
   * would chase an angle the line never reaches, and spin.
   */
  private slideWidest(c: Car, v: number) {
    const cap = c.T.drift?.maxSlipRad ?? DRIVING.DRIFT_MAX_SLIP,
      widest = Math.min(cap, c.T.drift?.maxSlipRad ?? RAPIER_DRIVE.DRIFT_SLIP_RAD),
      donut = Math.min(cap, c.T.drift?.maxSlipRad ?? RAPIER_DRIVE.DRIFT_DONUT_SLIP_RAD),
      // no wider than pulls the car round as hard as gripping may (the steering assist's cap, on this ground), and at
      // town speeds a share harder (tightPullShare), so Space takes a tight corner tighter: the line follows the nose
      // at DRIFT_LINE_GRIP times the angle, so at speed a wide slide would out-corner grip and keep its speed, and
      // Space would take every fast bend
      pullRoom =
        ((c.T.handling.latMaxMs2 ?? RAPIER_DRIVE.LAT_MAX_MS2) * tightPullShare(v) -
          RAPIER_DRIVE.DRIFT_SLIDING_TYRES_MS2) *
        this.groundGrip,
      // the floor gives way to a cap under it, which no tunable reaches: drift-slip and either drift-max-slip go down to
      // SLIDE_LEAST_WALL_RAD and no further
      corner = Math.max(
        Math.min(SLIDE_LEAST_WALL_RAD, widest),
        Math.min(widest, pullRoom / (Math.max(0.1, v) * RAPIER_DRIVE.DRIFT_LINE_GRIP)),
      );
    return corner + (Math.max(corner, donut) - corner) * donutShare(v);
  }

  /**
   * A held slide is the player's to hold (#2861): the steering sets how fast its angle changes, not the angle. The
   * angle the steering has made so far is slideAim, which the nose is held to by DRIFT_SWING, so the front tyres'
   * own pull, which closes a slide by itself, doesn't take the angle out of the player's hands. Left
   * alone the rear keeps coming round (DRIFT_OVERSTEER), less the little the car countersteers by itself as the slide
   * opens (DRIFT_SELF_CATCH times the angle), until it meets its wall, slideWidest(), which it is held off by
   * DRIFT_SWING. Steered into, it opens faster; countersteered, it closes, at DRIFT_STEER_RATE at full lock, so holding
   * an angle takes a steady countersteer. It never closes past straight into a slide the other way. The nose turns as
   * fast as the line follows it (DRIFT_LINE_GRIP times the angle) plus that rate, and the line follows the nose at
   * DRIFT_LINE_GRIP. The turn stays within DRIFT_ASSIST_MS2 / v, the pull added past the sliding tyres' own (DRIFT_SLIDING_TYRES_MS2). It
   * used to set the angle itself, from the steering, so the car steered into the slide on its own; before that it set
   * the nose's turn (drive()'s yaw times a DRIFT_YAW), which at town speeds spun the car into a donut.
   */
  private holdSlide(c: Car, body: RAPIER.RigidBody, steer: number) {
    const lv = body.linvel(_lv),
      v = Math.hypot(lv.x, lv.z);
    if (v < 0.1) return;
    const d = this.drift,
      most = RAPIER_DRIVE.DRIFT_ASSIST_MS2,
      cap = c.T.drift?.maxSlipRad ?? DRIVING.DRIFT_MAX_SLIP,
      // +1 steered fully into the slide, −1 a full countersteer
      into = steer * d,
      wall = this.slideWidest(c, v),
      open = this.slideOpen(body),
      aim = this.slideAim,
      // the car's own countersteer, held weak enough that a slide left alone still meets its wall
      selfCatch = Math.min(
        RAPIER_DRIVE.DRIFT_SELF_CATCH,
        (SELF_CATCH_MOST_SHARE * RAPIER_DRIVE.DRIFT_OVERSTEER) / wall,
      ),
      free = RAPIER_DRIVE.DRIFT_OVERSTEER + steerRateOf() * into - selfCatch * aim,
      // held off the wall, and never closing past straight
      rate = Math.max(-RAPIER_DRIVE.DRIFT_SWING * aim, Math.min(free, RAPIER_DRIVE.DRIFT_SWING * (wall - aim))),
      // the nose turns as fast as the line follows it, plus the rate, plus what the tyres' own pull took off the angle
      // the steering has made so far: the front tyres close a slide by themselves, more the less they are countersteered
      want = d * (RAPIER_DRIVE.DRIFT_LINE_GRIP * open + rate + RAPIER_DRIVE.DRIFT_SWING * (aim - open)),
      target = Math.max(-most / v, Math.min(most / v, want));
    this.slideAim = Math.max(0, aim + rate * STEP_S);
    this.yawCmd += (target - this.yawCmd) * Math.min(1, RAPIER_DRIVE.DRIFT_YAW_RESPONSE * STEP_S);
    const av = body.angvel(_av);
    av.y = -this.yawCmd; // set, not pushed: a push would lag by what the tyres turn back
    body.setAngvel(av, true);
    // the line, turned toward where the nose is at the step's end as drive()'s grip turns it, never past its cap, and only
    // ever closer to the nose, so this helps the tyres and never fights them
    const h1 = headingOf(body.rotation(_q)) + this.yawCmd * STEP_S,
      vh = Math.atan2(lv.x, -lv.z),
      slip0 = wrapAngle(h1 - vh),
      slip1 = Math.max(-cap, Math.min(cap, slip0 * (1 - Math.min(1, RAPIER_DRIVE.DRIFT_LINE_GRIP * STEP_S))));
    if (Math.abs(slip1) >= Math.abs(slip0)) return;
    const vh1 = h1 - slip1;
    let dx = Math.sin(vh1) * v - lv.x,
      dz = -Math.cos(vh1) * v - lv.z;
    const dv = Math.hypot(dx, dz),
      room = most * STEP_S;
    if (dv > room) {
      dx *= room / dv;
      dz *= room / dv;
    }
    lv.x += dx;
    lv.z += dz;
    body.setLinvel(lv, true);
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
    // not driven this step: a slide, its turbo and its recovery end with the drive, however it ended (a respawn, a
    // knock-out, someone else taking the car), so getting back in doesn't fire an old turbo or carry on a frozen one; nor
    // does a shove the drive didn't take land later
    this.drift = this.charge = this.boost = this.loose = 0;
    this.sinceHit = Number.POSITIVE_INFINITY;
    this.brakeSpent = false;
    this.stoppedS = 0;
    this.reverseLost = this.hasReversed = false;
    this.forwardWhileReversingS = 0;
    this.shove.x = this.shove.z = 0;
    const ctl = this.controller,
      body = this.body;
    if (!ctl || !body || body.isSleeping()) return;
    for (const i of FRONT) ctl.setWheelSteering(i, 0);
    this.host.followDrivenGround?.(this.lastX, this.lastZ);
    this.obstacles.follow(this.lastX, this.lastZ, this.bound ? this.footprintOf(this.bound) : undefined);
    ctl.updateVehicle(STEP_S, undefined, CHASSIS_GROUPS);
    this.followSprings(ctl);
    if (this.bound) this.gripsOf(this.bound, 1); // its parts as they are now, a part changed on the lift included
    this.tyres(ctl, body, 0, 0, brakeInput() * BRAKE_N_PER_UNIT, 1);
    // the brake only takes away the speed the last step left, and each step's gravity adds some back, so on a slope a
    // parked car would creep (about 1 m a minute on 10%): once it is all but still, it sleeps, which Rapier ends when
    // something hits it, and step() when it is driven
    // along the ground only: upward, it carries the springs' push that meets the next step's gravity
    const lv = body.linvel(_lv),
      av = body.angvel(_av);
    if (Math.hypot(lv.x, lv.z) < PARKED_MS && Math.hypot(av.x, av.y, av.z) < PARKED_RAD_S) body.sleep();
  }

  /**
   * The anti-roll bar: on each axle with both wheels on the ground, the more compressed side is pushed up and the other
   * down, at their springs, by RAPIER_DRIVE.ANTI_ROLL times the difference in compression, scaled by the mass as Rapier
   * scales the springs. It only turns the body, so the ride over a bump under both wheels is the springs' alone. Shortcut:
   * the tyres' loads stay the springs', so it changes how far the car leans, not how its grip is shared.
   */
  private antiRoll(ctl: RAPIER.DynamicRayCastVehicleController, body: RAPIER.RigidBody) {
    const k = RAPIER_DRIVE.ANTI_ROLL;
    if (k <= 0) return;
    const q = body.rotation(_q),
      t = body.translation(_t),
      up = rotate(q, 0, 1, 0, _normal);
    for (const [l, r] of AXLES) {
      if (!ctl.wheelIsInContact(l) || !ctl.wheelIsInContact(r)) continue;
      const ll = ctl.wheelSuspensionLength(l),
        rl = ctl.wheelSuspensionLength(r);
      if (ll === null || rl === null) continue;
      // the left's compression less the right's: the left is the shorter spring when it is the more compressed
      const push = k * (rl - ll) * RAPIER_DRIVE.MASS_KG * STEP_S;
      for (let side = 0; side < 2; side++) {
        const i = side === 0 ? l : r,
          sign = side === 0 ? 1 : -1,
          at = ctl.wheelChassisConnectionPointCs(i, _contact);
        if (!at) continue;
        const p = rotate(q, at.x, at.y, at.z, _fwd);
        body.applyImpulseAtPoint(
          setVec(_v, up.x * push * sign, up.y * push * sign, up.z * push * sign),
          setVec(_side, t.x + p.x, t.y + p.y, t.z + p.z),
          true,
        );
      }
    }
  }

  /**
   * After the springs have been worked out for this step: follows their resting length while all four wheels stand, and
   * keeps how far each wheel is from it, for drawing the wheels where the springs put them (wheelLifts).
   */
  private followSprings(ctl: RAPIER.DynamicRayCastVehicleController) {
    for (let i = 0; i < 4; i++) this.lastLiftByWheel[i] = this.liftByWheel[i]!;
    let sum = 0,
      standing = 0;
    for (let i = 0; i < 4; i++) {
      const len = ctl.wheelSuspensionLength(i);
      if (ctl.wheelIsInContact(i) && len !== null) {
        sum += len;
        standing++;
      }
    }
    this.sincePlacedS += STEP_S;
    if (standing === 4) {
      const mean = sum / 4;
      this.restingLengthM =
        Number.isNaN(this.restingLengthM) || this.sincePlacedS < RIDE_SETTLE_S
          ? mean
          : this.restingLengthM + (mean - this.restingLengthM) * Math.min(1, STEP_S / RIDE_SETTLE_S);
    }
    const resting = Number.isNaN(this.restingLengthM) ? SUSPENSION_M : this.restingLengthM;
    for (let i = 0; i < 4; i++) {
      // a wheel off the ground hangs at its spring's full length, as Rapier leaves it
      const len = ctl.wheelSuspensionLength(i) ?? SUSPENSION_M;
      this.liftByWheel[i] = Math.max(-WHEEL_DROP_MAX_M, Math.min(WHEEL_LIFT_MAX_M, resting - len));
    }
  }

  /**
   * How far each of c's wheels is drawn from where its model has it (m, up), by WHEEL's order: where its spring puts it,
   * so the tyres stay on the road while the body moves over them: `alpha` (0 to 1) of the way from the step before to
   * the latest, as drawnPose blends the body. Null when the body isn't c's. Written into one array, reused.
   */
  wheelLifts(c: Car, alpha = 1): readonly number[] | null {
    if (!this.body || c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > MOVED_BY_GAME_M) return null;
    for (let i = 0; i < 4; i++) {
      const before = this.lastLiftByWheel[i]!;
      _lifts[i] = before + (this.liftByWheel[i]! - before) * alpha;
    }
    return _lifts;
  }

  /** Whether c's model is drawn from this drive's body: its sway and its wheels are the body's, not drawn ones. */
  drives(c: Car): boolean {
    return !!this.body && c === this.bound && Math.hypot(c.x - this.lastX, c.z - this.lastZ) <= MOVED_BY_GAME_M;
  }

  // The tyres' grip with c's parts, as drive()'s: sport and studded tyres and soft springs everywhere, the off-road and
  // dirt parts off the paving and on Hagabanan's dirt; `along` is how much further they grip along the wheel
  private gripsOf(c: Car, along: number) {
    this.gripAll = gripShare(c.mods, c.parts);
    this.gripOff = offroadGripShare(c.parts) * (this.deps.onTrack?.(c.x, c.z) ? dirtGripShare(c.parts) : 1);
    this.gripAlong = along;
  }

  // Each wheel in contact pushes the body with the tyre model's force (sim/tyre.ts), from this step's suspension load:
  // `s` is the front wheels' steer (rad), `engineN` the push and `brakeN` the brake, each shared by all four (N),
  // `rearGrip` the share of its sideways grip the rear keeps (1, or less in a slide), and `rearBrakeN` a brake on each
  // rear wheel alone (N), Space's
  private tyres(
    ctl: RAPIER.DynamicRayCastVehicleController,
    body: RAPIER.RigidBody,
    s: number,
    engineN: number,
    brakeN: number,
    rearGrip: number,
    rearBrakeN = 0,
  ) {
    const n0 = (RAPIER_DRIVE.MASS_KG * G) / 4, // static load per wheel: the tyre's load-sensitivity reference
      // a quarter of the body mass per wheel (the four share it): a stability bound for the clamp below, not an exact
      // effective-mass solve. Chosen to hold the stiff tyre stable at the 1/60 step; tuned against the swerve and
      // full-lock tests (finite, upright). The true contact effective mass varies with the body's inertia and pose
      mEff = RAPIER_DRIVE.MASS_KG / 4,
      q = body.rotation(_q),
      // the body's state before any of this step's tyre impulses: all four wheels read the same velocities
      lv = body.linvel(_lv),
      av = body.angvel(_av),
      com = body.worldCom(_com);
    let n = 0,
      gripSum = 0;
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
        surface = this.deps.surfaceAt(point.x, point.z),
        g = SURFACE_MU[surface],
        paved =
          surface === Surface.ASPHALT ||
          surface === Surface.PAVING ||
          surface === Surface.SETTS ||
          surface === Surface.CONCRETE,
        muScale = g.mu * this.gripAll * (paved ? 1 : this.gripOff),
        alongScale = this.gripAlong;
      // longitudinal demand: the engine and the brake on all four, the brake opposing the wheel's rolling direction
      let demand = engineN / 4;
      const wheelBrakeN = brakeN / 4 + (i >= 2 ? rearBrakeN : 0);
      if (wheelBrakeN > 0) demand -= Math.sign(forwardV) * wheelBrakeN;
      gripSum += muScale;
      _tyreContact.load = load;
      _tyreContact.n0 = n0;
      _tyreContact.muScale = muScale;
      _tyreContact.rr = g.rr;
      _tyreContact.demand = demand;
      _tyreContact.forwardV = forwardV;
      _tyreContact.lateralV = lateralV;
      _tyreContact.alongScale = alongScale;
      tyreForce(_tyreContact, CAR_TYRE, _force);
      if (i >= 2) _force.lateral *= rearGrip; // a slide's rear
      // velocity clamp: cap a decelerating tyre impulse at the quarter-mass stability bound (mEff) along each axis, so
      // the stiff tyre can't fling the body at the 1/60 step
      let along = _force.along * STEP_S,
        lateral = _force.lateral * STEP_S;
      // the engine's own push isn't capped: from rolling back on a hill, or a standstill's drift, it would have been cut to
      // almost nothing, and full throttle went nowhere
      const engineDrives = wheelBrakeN === 0 && demand !== 0 && Math.sign(demand) === Math.sign(along);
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
      // raised toward the centre of mass, so a sideways push at a curb doesn't lever the car over it (ROLL_INFLUENCE)
      at.x = point.x;
      at.y = com.y + (point.y - com.y) * RAPIER_DRIVE.ROLL_INFLUENCE;
      at.z = point.z;
      n++;
    }
    for (let k = 0; k < n; k++) body.applyImpulseAtPoint(_imp[k], _pts[k], true);
    if (n > 0) this.groundGrip = gripSum / n; // none bearing load, as on a bounce: the last step's ground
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

  /**
   * The game holds c where it is this step (the garage, where drive() stands it on the lift): its body stays its own, as
   * when driven, rather than being let go as a car something else moved.
   */
  holdInPlace(c: Car) {
    if (c === this.bound) this.stepped = true;
  }

  /**
   * The drive has failed and is dropped: its body and obstacles leave the world, so the car, back on drive(), isn't
   * met where the body stood. Rapier may throw again here, after the error that dropped it.
   */
  drop() {
    this.release();
  }

  /** The game removed this car: its body leaves the world, so it isn't an invisible obstacle. */
  remove(c: Car) {
    if (c === this.bound) this.release();
  }

  // The body leaves the world and the car is the shared world's to follow again, as a kinematic body like any other car.
  private release() {
    if (!this.body) return;
    if (this.controller) this.host.world.removeVehicleController(this.controller);
    this.host.world.removeRigidBody(this.body);
    this.controller = null;
    this.body = this.chassis = null;
    this.bound = null;
    this.wroteV = Number.NaN;
    this.obstacles.clear(); // nothing drives into them now; the next car's step brings back what is round it
    this.host.setDynamicDriven(null);
  }

  /**
   * The body's position and orientation, for the car it was made for, while that car is where the body left it: its model
   * shows the body's pose: `position` is where the model's origin goes (on the ground under the body's centre, tilted with
   * it). Null when the body isn't this car's.
   */
  poseOf(c: Car) {
    if (!this.body || c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > MOVED_BY_GAME_M) return null;
    return this.originOf(this.body);
  }

  /**
   * As poseOf, but between the body's last two steps, `alpha` (0 to 1) of the way from the earlier: where its model is
   * drawn, so it moves as smoothly as the camera that follows the car between steps. Written into one object, reused.
   */
  drawnPose(c: Car, alpha: number) {
    if (!this.body || c !== this.bound || Math.hypot(c.x - this.lastX, c.z - this.lastZ) > MOVED_BY_GAME_M) return null;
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

  /**
   * How the body leans, for the car it was made for, as BodyMotion reports the sway it draws on other cars: `pitch` (rad)
   * with the nose up, `roll` (rad) with the roof to the car's left, `heave` 0, as the ride height is the springs'. Null when
   * the body isn't this car's. For the test hook: the Rapier car's mesh leans with its body, so BodyMotion draws none.
   */
  tiltOf(c: Car) {
    if (!this.body || !this.drives(c)) return null;
    const q = this.body.rotation(),
      // how high the body's forward (+z), up and left (+x: the model is turned half a turn from the body) point, turned by q
      forwardY = 2 * (q.y * q.z - q.w * q.x),
      upY = 1 - 2 * (q.x * q.x + q.z * q.z),
      leftY = 2 * (q.x * q.y + q.w * q.z);
    return {
      pitch: Math.asin(Math.max(-1, Math.min(1, forwardY))),
      roll: Math.atan2(-leftY, upY), // the roof to the left dips the left axis
      heave: 0,
    };
  }

  // the model's origin is where the wheels meet the ground with the springs at their resting length, below the body's
  // centre along the body's own up axis; GROUND_TO_CENTRE_M, the springs at full length, until the car has stood
  private originOf(body: RAPIER.RigidBody) {
    return this.originAt(body.translation(), body.rotation(), {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
  }

  private originAt(t: Vec3, q: Quat, out: DrawnPose) {
    const g = Number.isNaN(this.restingLengthM)
      ? GROUND_TO_CENTRE_M
      : GROUND_TO_CENTRE_M - (SUSPENSION_M - this.restingLengthM);
    out.position.x = t.x - g * 2 * (q.x * q.y - q.w * q.z);
    out.position.y = t.y - g * (1 - 2 * (q.x * q.x + q.z * q.z));
    out.position.z = t.z - g * 2 * (q.y * q.z + q.w * q.x);
    out.rotation.x = q.x;
    out.rotation.y = q.y;
    out.rotation.z = q.z;
    out.rotation.w = q.w;
    return out;
  }

  // The chassis's box seen from above (place's cuboid, centred on the body), for the trunks that would join inside it.
  private footprintOf(c: Car) {
    const f = this.footprint;
    f.h = c.h;
    f.halfW = c.T.widthM / 2;
    f.halfL = c.T.lengthM / 2;
    return f;
  }

  // Speed along the car's heading: forward is (sin h, −cos h) in the game's xz.
  private forwardSpeed(c: Car, lv: RAPIER.Vector = (this.body as RAPIER.RigidBody).linvel(_lv)) {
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
      this.obstacles.clear(); // the trunks the last car had joined come back round this one, none inside its chassis
      this.chassis = world.createCollider(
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
      this.drift = this.charge = this.boost = this.loose = 0; // a new car starts out of any slide, turbo or recovery
      this.restingLengthM = Number.NaN; // its own springs, from when it first stands
      this.liftByWheel.fill(0);
      this.lastLiftByWheel.fill(0);
      this.sinceHit = Number.POSITIVE_INFINITY; // nor with an old hit's assist held off
      this.brakeSpent = false;
    }
    this.host.followDrivenGround?.(c.x, c.z);
    // set down on the very ground its wheels will stand on, or it starts inside it and is thrown out
    const under = this.host.drivenGroundAt?.(c.x, c.z) ?? Number.NaN,
      body = this.body as RAPIER.RigidBody,
      y = (Number.isNaN(under) ? heightAt(c.x, c.z) : under) + SUSPENSION_M + WHEEL_RADIUS_M - CONNECT_Y_M;
    body.setTranslation({ x: c.x, y, z: c.z }, true);
    body.setRotation({ x: 0, y: Math.cos(c.h / 2), z: 0, w: Math.sin(c.h / 2) }, true); // rotation π − h about y, see headingOf
    body.setLinvel({ x: Math.sin(c.vh) * c.v, y: 0, z: -Math.cos(c.vh) * c.v }, true); // the way it goes, at the speed along it
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.lastX = c.x;
    this.sincePlacedS = 0; // set down with its springs at full length: the ride height follows them while it settles
    this.fresh = true;
    this.hasSpeedAfter = false; // a jump to a new place is no hit
    this.wroteV = c.v; // its body goes at c.v: nothing has slowed it yet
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

  // Four wheels: the front pair steers, and tyres() shares the engine and the brake across all four. Local forward is +z, so left is +x (as WHEEL in cars.ts).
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
      // Rapier's spring force is stiffness × compression × mass, capped (RAPIER_DRIVE.SPRING_CAP_PER_1200_KG)
      ctl.setWheelMaxSuspensionForce(i, springCap());
      ctl.setWheelFrictionSlip(i, 0);
      ctl.setWheelSideFrictionStiffness(i, 0);
    }
  }
}

/** The drive for the player's car, in the shared world. R must already be initialised (main.ts loads it). */
export function makeRapierDrive(R: Rapier, host: DriveHost, deps: RapierDeps): RapierDrive {
  return new RapierDrive(R, host, deps);
}
