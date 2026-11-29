// Driving model V5 (?lab=drive-v5): the player's car as a body on four tyres. Each wheel spins on its own, and its tyre
// turns the difference between how fast it spins, which way it points and how the ground goes by into a force, from a
// shared friction budget that its load sets. An engine, an automatic gearbox and the differentials decide which wheels
// are driven (FWD, RWD, AWD), so wheelspin, power understeer and power oversteer come out of the drivetrain instead of
// being special cases. The old model in cars.ts (drive()) stays as it was, for traffic, the police and an A/B test.
// Rapier doesn't move the cars (physics-world.ts holds them as kinematic bodies), so the chassis is integrated here, in
// the ground plane, and the springs are a lag on the weight transfer. Pure: no three.js, no DOM.
import { Surface } from '../../world/data';
import { clamp, wrap } from '../../world/math';
import { STEERING } from './handling';
import type { CarType } from './vehicle-spec';

export const Drivetrain = { FWD: 'fwd', RWD: 'rwd', AWD: 'awd' } as const;
export type Drivetrain = (typeof Drivetrain)[keyof typeof Drivetrain];

// The model's numbers, in one object so the tunables registry (car-tunables.ts, `drive-v5.*`) can change them while you
// drive. Their units, ranges and meanings are there; the comments here keep the reasons.
export const DRIVE_V5 = {
  MU: 1.05, // dry asphalt on road tyres
  SLIDE_GRIP: 0.72, // what a sliding tyre keeps of its peak: the grip a drift is held on
  SLIDE_FALLOFF: 1.2, // past the peak, how soon the grip falls to SLIDE_GRIP (in peak slips)
  PEAK_SLIP_RATIO: 0.12,
  PEAK_SLIP_ANGLE: 0.15, // about 8.5°
  LOAD_EXP: 0.85, // below 1: twice the load gives less than twice the grip, so weight transfer costs grip overall
  CG_HEIGHT_M: 0.55,
  TRANSFER_S: 0.12, // the springs: weight shifts this much behind the acceleration
  LAUNCH: 1.25, // first gear's pull at peak torque, over the type's acceleration: above 1 so a RWD car can spin its wheels
  ENGINE_BRAKE: 0.3, // of peak torque, at the redline, with the throttle shut
  BRAKE_G: 1.0, // the foot brake at full pedal, held off locking by a simple ABS so you can steer while braking
  HB_NM: 1800, // per rear wheel: enough to lock it at speed
  HB_IN_S: 0.15,
  HB_OUT_S: 0.3, // slower out than in, so the rear doesn't snap back to grip
  HB_GRIP: 0.7, // of the rear's grip left at full handbrake, on top of the locked wheels' slide
  AWD_SHIFT: 1.5, // how far the centre differential moves torque away from the axle that slips more
  STEER_FADE_MS: 20, // the steering lock halves at this speed, as handling.ts does at LOCK_FADE_MS for the old model
  COUNTER_ALIGN: 0.5, // in a slide the front wheels turn this far towards where the front is going: an arcade aid
  COUNTER_ASSIST: 1, // the nose's swing back when you counter-steer a slide: enough to catch one, not to straighten every drift
  DRIFT_DAMP: 3, // how much a drift's angle resists changing: what makes a drift hold rather than snap or spin
  SPIN_SAFE_RAD: 0.6, // drift angles below this get no spin damping
  SPIN_MAX_RAD: 1.2, // by this angle the spin damping is full
  SPIN_DAMP: 5,
  GRAVEL_MU: 0.7,
  GRASS_MU: 0.6,
  GRASS_RR: 0.05, // rolling resistance: grass drags a little, it isn't a wall
};

/** What sets a car type apart in this model; the rest (top speed, acceleration, axles) comes from its VehicleSpec. */
export interface V5CarSpec {
  massKg: number;
  /** share of the weight on the front axle, standing still */
  frontWeight: number;
  drive: Drivetrain;
  /** AWD only: the centre differential's share of the torque to the front, before it moves it by slip */
  frontTorque: number;
  /** the driven axles' differentials: 0 open, 1 locked, between a limited slip */
  diffLock: number;
}

// Three test cars with one drivetrain each: the Saab 900 FWD, the Volvo 240 RWD and the police's AWD. The tractor's
// differential is locked, as a tractor's is in the field.
const V5_CARS: Readonly<Record<CarType, V5CarSpec>> = {
  volvo: { massKg: 1350, frontWeight: 0.53, drive: Drivetrain.RWD, frontTorque: 0, diffLock: 0.35 },
  saab: { massKg: 1250, frontWeight: 0.62, drive: Drivetrain.FWD, frontTorque: 1, diffLock: 0 },
  epa: { massKg: 1300, frontWeight: 0.53, drive: Drivetrain.RWD, frontTorque: 0, diffLock: 0 },
  traktor: { massKg: 3200, frontWeight: 0.4, drive: Drivetrain.RWD, frontTorque: 0, diffLock: 1 },
  polis: { massKg: 1600, frontWeight: 0.55, drive: Drivetrain.AWD, frontTorque: 0.35, diffLock: 0.25 },
};
const AWD_FRONT_TORQUE = 0.35; // a car switched to AWD that isn't one by type

const G = 9.81;
const WHEEL_R_M = 0.31;
const WHEEL_INERTIA = 1.2; // kg·m², a wheel and its brake disc
const ENGINE_INERTIA = 0.12; // kg·m², seen by the driven wheels through the gearing: what makes a burnout build up, not jump
const GEARS = [3.4, 2.1, 1.45, 1.1, 0.87];
const REDLINE = 620; // rad/s, about 5900 rpm
const IDLE = 0.15; // of the redline: below it the clutch slips, so a launch still gets torque
const SHIFT_UP = 0.9,
  SHIFT_DOWN = 0.45, // of the redline
  SHIFT_S = 0.25, // a shift takes this long, at SHIFT_TORQUE of the torque
  SHIFT_TORQUE = 0.3;
const REVERSE_MS = 7; // the old model's reverse cap, now the reverse gear's redline
const TOP_DRAG = 1.1; // the drag is set so that, without the limiter, the top gear would top out this far past the type's top speed
const ASPHALT_RR = 0.015;
const LOW_SPEED_MS = 2.5; // below this the slips are taken against this speed, so they stay finite standing still
const FRONT_ROLL_SHARE = 0.55; // of the sideways weight transfer the front axle takes
const STEP_S = 1 / 240; // the tyres are stiff: a fixed small step keeps them stable at any frame rate
const BRAKE_FRONT = 0.6;
const RESYNC_MS = 3; // a speed changed by this much since the last step was set from outside: the wheels follow it
const DRIFT_FROM_RAD = 0.08,
  DRIFT_FULL_RAD = 0.3, // the drift amount rises from 0 to 1 between these slip angles of the body
  DRIFT_FROM_MS = 4,
  DRIFT_FULL_MS = 8;

/** The wheels in the order of WHEEL in cars.ts: front left, front right, rear left, rear right. */
const isFront = (i: number) => i < 2;
const side = (i: number) => (i % 2 === 0 ? -1 : 1); // −1 left, 1 right

/** A tyre's ground: its grip and its rolling resistance (share of the load). */
export interface TireGround {
  mu: number;
  rr: number;
}
/** The ground of each wheel, by surface: off a road is grass, and water is nearly no grip and a lot of drag. */
export function tireGround(surface: Surface, wet: boolean, flat: boolean, out: TireGround): TireGround {
  if (wet) {
    out.mu = 0.35;
    out.rr = 0.5;
  } else if (surface === Surface.GRAVEL || surface === Surface.UNPAVED) {
    out.mu = DRIVE_V5.GRAVEL_MU;
    out.rr = 0.03;
  } else if (surface === Surface.GRASS || surface === Surface.UNKNOWN) {
    out.mu = DRIVE_V5.GRASS_MU;
    out.rr = DRIVE_V5.GRASS_RR;
  } else {
    out.mu = surface === Surface.ASPHALT ? DRIVE_V5.MU : DRIVE_V5.MU * 0.95; // paving and concrete
    out.rr = ASPHALT_RR;
  }
  if (flat) {
    out.mu *= 0.6; // a burst tyre grips less and drags: the car pulls to its side by itself
    out.rr += 0.12;
  }
  return out;
}

/** What one car carries between frames in this model, and what it last did, for the telemetry. Plain data. */
export interface V5State {
  /** the drivetrain the console set for this car, or null for its type's */
  drive: Drivetrain | null;
  /** each wheel's spin (rad/s) */
  spin: number[];
  /** the handbrake's ramp, 0 to 1 */
  hb: number;
  /** 1 to 5, or −1 for reverse */
  gear: number;
  shiftT: number;
  /** the acceleration the weight transfer follows, along and across the car (m/s²), after the springs' lag */
  ax: number;
  ay: number;
  /** each tyre's force per m/s of slip, last step: the wheels' spin is solved against it, which keeps them stable */
  stiff: number[];
  // what the last step did, for the telemetry
  slipRatio: number[];
  slipAngle: number[];
  load: number[];
  forceX: number[];
  forceY: number[];
  torque: number[];
  mu: number[];
  /** the body's slip angle (rad): positive when it travels to the right of where its nose points */
  beta: number;
  /** how far into a drift the car is, 0 to 1 */
  drift: number;
  rpm: number;
  /** the share of the drive torque the front axle got */
  front: number;
  /** the speed the last step left the car at: if it is something else now, a crash or a reset changed it */
  seenV: number;
}

const four = (v: number) => [v, v, v, v];
export function newV5State(v = 0): V5State {
  return {
    drive: null,
    spin: four(v / WHEEL_R_M),
    hb: 0,
    gear: 1,
    shiftT: 0,
    ax: 0,
    ay: 0,
    stiff: four(0),
    slipRatio: four(0),
    slipAngle: four(0),
    load: four(0),
    forceX: four(0),
    forceY: four(0),
    torque: four(0),
    mu: four(0),
    beta: 0,
    drift: 0,
    rpm: 0,
    front: 0,
    seenV: v,
  };
}

/** What the model reads of a car, and writes back: the fields the old model's readers (camera, drift marks, HUD) use. */
export interface V5Car {
  type: CarType;
  x: number;
  z: number;
  h: number;
  vh: number;
  v: number;
  yr: number;
  slip: number;
  drift: number;
  T: { lengthM: number; widthM: number; handling: { wheelbaseM: number } };
}

/** The controls and what the car can do this frame. */
export interface V5Input {
  /** −1..1: forward drive, or the foot brake and then reverse */
  thr: number;
  /** −1..1, already lagged by the car's steering response; positive steers right */
  steer: number;
  handbrake: boolean;
  /** top speed (m/s) and acceleration from standstill (m/s²), with the engine tune and damage */
  topMs: number;
  accMs2: number;
  /** multiplies every tyre's grip: sport springs */
  gripScale: number;
}

/** The car's drivetrain spec: its type's, with the console's override. */
export function carSpec(type: CarType, s: V5State): V5CarSpec {
  const base = V5_CARS[type];
  if (!s.drive || s.drive === base.drive) return base;
  const frontTorque = s.drive === Drivetrain.FWD ? 1 : s.drive === Drivetrain.RWD ? 0 : AWD_FRONT_TORQUE;
  return { ...base, drive: s.drive, frontTorque };
}

/** Where wheel i touches the ground, in metres ahead of the car's origin and to its right. */
function axles(c: V5Car, spec: V5CarSpec) {
  const L = c.T.handling.wheelbaseM;
  return { a: L * (1 - spec.frontWeight), b: L * spec.frontWeight, t: Math.max(0.5, c.T.widthM / 2 - 0.12) };
}
/** Wheel i's place on the ground (world x, z), for asking what surface it is on. */
export function wheelSpot(c: V5Car, s: V5State, i: number, out: { x: number; z: number }) {
  const { a, b, t } = axles(c, carSpec(c.type, s)),
    px = isFront(i) ? a : -b,
    py = side(i) * t;
  out.x = c.x + Math.sin(c.h) * px + Math.cos(c.h) * py;
  out.z = c.z - Math.cos(c.h) * px + Math.sin(c.h) * py;
  return out;
}

/** The tyre's force for a normalised combined slip s (1 is the peak): rises to 1, then falls towards SLIDE_GRIP. */
export function tireCurve(s: number): number {
  if (s <= 1) return s * (2 - s);
  const k = DRIVE_V5.SLIDE_GRIP;
  return k + (1 - k) * Math.exp(-(s - 1) / DRIVE_V5.SLIDE_FALLOFF);
}

/** Engine torque at a share x of the redline, as a share of its peak: fullest in the middle, nothing past the redline. */
const torqueCurve = (x: number) => (x > 1 ? 0 : 1 - 0.9 * (Math.max(x, IDLE) - 0.55) ** 2);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Moves car c on for dt seconds: the drivetrain, the four tyres and the body. Writes c's place, heading, line of travel,
 * speed, yaw rate, slip and drift side; collisions are the caller's. `ground` is each wheel's tyre ground.
 */
export function stepV5(c: V5Car, s: V5State, input: V5Input, ground: readonly TireGround[], dt: number) {
  const spec = carSpec(c.type, s),
    { a, b, t } = axles(c, spec),
    m = spec.massKg,
    L = a + b,
    Iz = (m * (c.T.lengthM ** 2 + c.T.widthM ** 2)) / 12,
    top = Math.max(1, input.topMs),
    final = (REDLINE * WHEEL_R_M) / (top * GEARS[GEARS.length - 1]),
    peakNm = (m * input.accMs2 * DRIVE_V5.LAUNCH * WHEEL_R_M) / (GEARS[0] * final),
    // the top gear's pull at the redline sets the drag, so the car reaches its top speed and the limiter holds it there
    drag = (torqueCurve(1) * peakNm * GEARS[GEARS.length - 1] * final) / WHEEL_R_M / (TOP_DRAG * top) ** 2,
    n0 = (m * G) / 4,
    tanPeak = Math.tan(DRIVE_V5.PEAK_SLIP_ANGLE),
    kp = DRIVE_V5.PEAK_SLIP_RATIO;
  if (Math.abs(c.v - s.seenV) > RESYNC_MS) {
    s.spin.fill(c.v / WHEEL_R_M);
    s.stiff.fill(0);
    s.ax = s.ay = 0;
  }
  const hbTarget = input.handbrake ? 1 : 0;
  s.hb = clamp(
    s.hb + (hbTarget > s.hb ? dt / DRIVE_V5.HB_IN_S : -dt / DRIVE_V5.HB_OUT_S),
    Math.min(hbTarget, s.hb),
    Math.max(hbTarget, s.hb),
  );
  let vx = Math.sin(c.vh) * c.v,
    vz = -Math.cos(c.vh) * c.v,
    r = c.yr,
    h = c.h;
  const steps = Math.max(1, Math.ceil(dt / STEP_S - 1e-9)),
    sdt = dt / steps;
  for (let k = 0; k < steps; k++) {
    const fx = Math.sin(h),
      fz = -Math.cos(h),
      rx = Math.cos(h),
      rz = Math.sin(h),
      u = vx * fx + vz * fz,
      w = vx * rx + vz * rz,
      speed = Math.hypot(u, w);
    // the body's slip and the drift it makes; the assists below work from them
    const beta = u > 1 ? Math.atan2(w, u) : 0,
      betaRate = (beta - s.beta) / sdt;
    s.beta = beta;
    s.drift = smooth(DRIFT_FROM_RAD, DRIFT_FULL_RAD, Math.abs(beta)) * smooth(DRIFT_FROM_MS, DRIFT_FULL_MS, speed);
    // gears: an automatic, reverse when you hold the brake standing still
    if (input.thr < -0.05 && u < 0.5 && s.gear > 0) s.gear = -1;
    else if (input.thr > 0.05 && u > -0.5 && s.gear < 0) s.gear = 1;
    const front = spec.drive === Drivetrain.AWD ? awdFront(s, spec) : spec.frontTorque;
    const ratio = s.gear < 0 ? -(REDLINE * WHEEL_R_M) / REVERSE_MS : GEARS[s.gear - 1] * final;
    const driveSpin = ((s.spin[0] + s.spin[1]) / 2) * front + ((s.spin[2] + s.spin[3]) / 2) * (1 - front),
      x = Math.abs(driveSpin * ratio) / REDLINE,
      // the gearbox shifts by the car's speed, not the engine's: a burnout stays in its gear instead of shifting up
      roadX = Math.abs((speed / WHEEL_R_M) * ratio) / REDLINE;
    if (s.shiftT > 0) s.shiftT -= sdt;
    else if (s.gear > 0 && roadX > SHIFT_UP && s.gear < GEARS.length) shift(s, 1);
    else if (s.gear > 1 && roadX < SHIFT_DOWN) shift(s, -1);
    s.rpm = Math.max(IDLE, x) * REDLINE * (30 / Math.PI);
    const forward = s.gear > 0,
      driving = forward ? input.thr > 0 : input.thr < 0,
      shiftCut = s.shiftT > 0 ? SHIFT_TORQUE : 1;
    let engineNm = 0;
    if (driving) engineNm = Math.abs(input.thr) * peakNm * torqueCurve(x) * shiftCut;
    else if (Math.abs(u) > 1)
      engineNm = -DRIVE_V5.ENGINE_BRAKE * peakNm * Math.min(1, x) * Math.sign(driveSpin * ratio);
    const wheelNm = forward || driving ? engineNm * ratio : 0, // reverse's negative ratio turns the torque round
      footBrake = forward ? Math.max(0, -input.thr) * (u > 0.5 ? 1 : 0) : Math.max(0, input.thr) * (u < -0.5 ? 1 : 0),
      brakeNm = footBrake * DRIVE_V5.BRAKE_G * m * G * WHEEL_R_M,
      clutch = 1 - (spec.drive === Drivetrain.FWD ? 0 : s.hb); // the handbrake takes the rear's drive off, as a driver dips the clutch
    // steering: the lock fades with speed; in a slide the wheels turn towards where the front axle is going
    const lock = STEERING.MAX_LOCK_RAD / (1 + (speed / DRIVE_V5.STEER_FADE_MS) ** 2),
      frontTravel = u > 1 ? Math.atan2(w + r * a, u) : 0,
      delta = clamp(
        input.steer * lock + DRIVE_V5.COUNTER_ALIGN * frontTravel * s.drift,
        -STEERING.MAX_LOCK_RAD,
        STEERING.MAX_LOCK_RAD,
      );
    // the load on each wheel: the weight, moved by the acceleration the springs let through
    const nf = (m * G * b) / L - (m * s.ax * DRIVE_V5.CG_HEIGHT_M) / L,
      nr = (m * G * a) / L + (m * s.ax * DRIVE_V5.CG_HEIGHT_M) / L,
      across = (m * s.ay * DRIVE_V5.CG_HEIGHT_M) / (2 * t),
      cos = Math.cos(delta),
      sin = Math.sin(delta);
    let sumX = 0,
      sumY = 0,
      yaw = 0;
    for (let i = 0; i < 4; i++) {
      const fr = isFront(i),
        py = side(i) * t,
        px = fr ? a : -b,
        n = Math.max(
          0,
          (fr ? nf : nr) / 2 - side(i) * across * (fr ? FRONT_ROLL_SHARE : 1 - FRONT_ROLL_SHARE), // a right turn (ay > 0) loads the left
        );
      const bodyF = u - r * py,
        bodyR = w + r * px,
        c0 = fr ? cos : 1,
        s0 = fr ? sin : 0,
        along = bodyF * c0 + bodyR * s0,
        lateral = -bodyF * s0 + bodyR * c0;
      const g = ground[i],
        mu = g.mu * input.gripScale * (fr ? 1 : 1 - (1 - DRIVE_V5.HB_GRIP) * s.hb),
        grip = mu * n0 * (n / n0) ** DRIVE_V5.LOAD_EXP,
        d = Math.max(Math.abs(along), LOW_SPEED_MS);
      // the wheel's spin, solved against the tyre's last stiffness, so a light wheel on a stiff tyre can't overshoot
      const axleShare = fr ? front : (1 - front) * clutch,
        driveNm = (wheelNm * axleShare) / 2,
        inertia = WHEEL_INERTIA + (ENGINE_INERTIA * ratio * ratio * axleShare) / 2,
        stiff0 = (2 * grip) / (kp * d), // the curve's slope at no slip
        stiff = s.stiff[i] > 0 ? Math.min(s.stiff[i], stiff0) : stiff0,
        denom = inertia + sdt * stiff * WHEEL_R_M * WHEEL_R_M;
      let spin = (inertia * s.spin[i] + sdt * (driveNm + stiff * WHEEL_R_M * along)) / denom;
      const brake = (fr ? BRAKE_FRONT : 1 - BRAKE_FRONT) * brakeNm * 0.5 + (fr ? 0 : DRIVE_V5.HB_NM * s.hb),
        stop = (brake * sdt) / denom;
      spin = Math.abs(spin) <= stop ? 0 : spin - Math.sign(spin) * stop;
      // ABS: the foot brake alone never takes a wheel past the peak slip, so the front still steers
      if (footBrake > 0 && (fr || s.hb < 0.05) && Math.abs(along) > 1) {
        const least = (along / WHEEL_R_M) * (1 - kp);
        if (along > 0 ? spin < least : spin > least) spin = least;
      }
      s.spin[i] = spin;
      const slipRatio = (spin * WHEEL_R_M - along) / d,
        tanAlpha = lateral / d,
        sx = slipRatio / kp,
        sy = tanAlpha / tanPeak,
        comb = Math.hypot(sx, sy),
        force = grip * tireCurve(comb);
      let tx = comb > 1e-6 ? (force * sx) / comb : 0;
      const ty = comb > 1e-6 ? (-force * sy) / comb : 0,
        slipV = spin * WHEEL_R_M - along;
      s.stiff[i] = Math.abs(slipV) > 0.05 ? tx / slipV : stiff0;
      tx -= g.rr * n * clamp(along / 0.5, -1, 1);
      // into the body's frame, and its turn about the middle (positive turns right)
      const bx = tx * c0 - ty * s0,
        by = tx * s0 + ty * c0;
      sumX += bx;
      sumY += by;
      yaw += px * by - py * bx;
      s.slipRatio[i] = slipRatio;
      s.slipAngle[i] = Math.atan(tanAlpha);
      s.load[i] = n;
      s.forceX[i] = tx;
      s.forceY[i] = ty;
      s.torque[i] = driveNm - Math.sign(spin) * brake;
      s.mu[i] = mu;
    }
    s.front = front;
    // diffs: a locked or limited-slip axle holds its two wheels closer to one speed
    if (front > 0) lockAxle(s, 0, spec.diffLock);
    if (front < 1) lockAxle(s, 2, spec.diffLock);
    // the arcade aids, as yaw torques: counter-steer swings the nose back; past a spin's start the yaw is damped
    const cs = Math.max(0, input.steer * Math.sign(beta)) * smooth(0, 0.2, Math.abs(beta));
    yaw += Iz * DRIVE_V5.COUNTER_ASSIST * cs * Math.sign(beta);
    // in a drift, the angle changes slower than the tyres alone would let it: it stays where throttle and steering put it
    yaw += Iz * DRIVE_V5.DRIFT_DAMP * clamp(betaRate, -3, 3) * s.drift;
    if (r * beta < 0)
      yaw -= Iz * DRIVE_V5.SPIN_DAMP * r * smooth(DRIVE_V5.SPIN_SAFE_RAD, DRIVE_V5.SPIN_MAX_RAD, Math.abs(beta));
    sumX -= drag * speed * u;
    sumY -= drag * speed * w;
    const lag = 1 - Math.exp(-sdt / DRIVE_V5.TRANSFER_S);
    s.ax += (sumX / m - s.ax) * lag;
    s.ay += (sumY / m - s.ay) * lag;
    vx += ((sumX * fx + sumY * rx) / m) * sdt;
    vz += ((sumX * fz + sumY * rz) / m) * sdt;
    r += (yaw / Iz) * sdt;
    h = wrap(h + r * sdt);
    c.x += vx * sdt;
    c.z += vz * sdt;
  }
  c.h = h;
  c.yr = r;
  const speed = Math.hypot(vx, vz),
    ahead = vx * Math.sin(h) - vz * Math.cos(h);
  if (speed < 0.05) {
    c.v = 0;
    c.vh = h;
  } else if (ahead >= 0) {
    c.v = speed;
    c.vh = Math.atan2(vx, -vz);
  } else {
    c.v = -speed; // reversing: the line of travel stays the nose's way, as in the old model
    c.vh = Math.atan2(-vx, vz);
  }
  s.seenV = c.v;
  c.slip = clamp(wrap(c.h - c.vh), -1.2, 1.2);
  c.drift = s.drift > 0.5 ? Math.sign(c.slip) : 0;
}

function shift(s: V5State, by: number) {
  s.gear += by;
  s.shiftT = SHIFT_S;
}

/** The AWD centre differential's front share: its bias, moved towards the axle that slips less. */
function awdFront(s: V5State, spec: V5CarSpec) {
  const frontSlip = (Math.abs(s.slipRatio[0]) + Math.abs(s.slipRatio[1])) / 2,
    rearSlip = (Math.abs(s.slipRatio[2]) + Math.abs(s.slipRatio[3])) / 2;
  return clamp(spec.frontTorque + DRIVE_V5.AWD_SHIFT * (rearSlip - frontSlip), 0.15, 0.85);
}

function lockAxle(s: V5State, i: number, lock: number) {
  const mean = (s.spin[i] + s.spin[i + 1]) / 2;
  s.spin[i] += (mean - s.spin[i]) * lock;
  s.spin[i + 1] += (mean - s.spin[i + 1]) * lock;
}
