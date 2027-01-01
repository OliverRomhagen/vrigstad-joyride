// How a car answers the controls: its steering geometry and how quickly speed and heading follow the input.
// Pure data and functions, no three.js: drive() in src/game/cars.ts reads them. Each type's numbers are in vehicle-spec.ts.

export type Handling = {
  /** Distance between the axles, in metres; a longer car turns wider for the same steering input. */
  wheelbaseM: number;
  /** How far the rear axle sits behind the car's centre, in metres: the car turns about it while gripping. */
  rearAxleM: number;
  /** Seconds for the steering to cover ~63% of the way to the stick; heavier cars answer later. */
  steerResponseS: number;
  /** Seconds for the throttle to cover ~63% of the way to the pedal. */
  throttleResponseS: number;
  /**
   * The most sideways pull its tyres hold gripping, in m/s², past which it takes a wider line: DRIVING.LAT_MAX_MS2 when
   * not given. For a type whose turns that road car's figure would make far wider than it looks, such as a toy.
   */
  latMaxMs2?: number;
  /**
   * The fastest the nose turns at any speed, in rad/s, whether the driver or the game drives it: no ceiling when not
   * given. For a type whose short wheelbase would spin it round faster than anyone can steer, such as a toy.
   */
  maxYawRadS?: number;
};

// in one object so the tunables registry can change them while the game runs; each one's unit, range and meaning are
// in car-tunables.ts, and only there
export const STEERING = {
  MAX_LOCK_RAD: 0.6,
  LOCK_FADE_MS: 13, // the lock fades with speed squared, so a fast car's small correction stays small
};

/**
 * Yaw rate in rad/s of a car at speed v (m/s) with the stick at steer (−1..1), from the bicycle model; lockFadeMs is the
 * speed (m/s) at which the lock has halved, the shared STEERING's unless a model has its own.
 */
export function yawRate(v: number, steer: number, wheelbaseM: number, lockFadeMs = STEERING.LOCK_FADE_MS): number {
  return (v / wheelbaseM) * Math.tan(lockAngle(v, steer, lockFadeMs));
}

/** The front wheels' angle (rad) at speed v (m/s) with the stick at steer (−1..1): the lock fades with speed squared. */
export function lockAngle(v: number, steer: number, lockFadeMs = STEERING.LOCK_FADE_MS): number {
  return (steer * STEERING.MAX_LOCK_RAD) / (1 + (v / lockFadeMs) ** 2);
}

/** Moves current toward target as a first-order lag with time constant responseS; frame-rate independent. */
export function approach(current: number, target: number, responseS: number, dt: number): number {
  return responseS > 0 ? current + (target - current) * (1 - Math.exp(-dt / responseS)) : target;
}

/**
 * How far the car's centre moves when its heading turns from hOld to hNew around the rear axle, which sits
 * rearAxleM behind the centre. Only the front wheels steer, so the rear ones roll straight and the car turns
 * about a point on the rear axle's line. Heading 0 faces −z; x east, z south. Writes into out (called every frame).
 */
export function rearPivotShift(hOld: number, hNew: number, rearAxleM: number, out: { dx: number; dz: number }) {
  out.dx = (Math.sin(hNew) - Math.sin(hOld)) * rearAxleM;
  out.dz = -(Math.cos(hNew) - Math.cos(hOld)) * rearAxleM;
  return out;
}

/** below this speed (m/s) the cap is worked out as at this speed: it only keeps the division from blowing up near a stop */
const MIN_CAP_SPEED_MS = 1;

/** Caps the yaw rate (rad/s) so the sideways load at speed v (m/s) stays within maxLatMS2 (m/s²); the cap eases the turn at speed. */
export function limitYawRate(yr: number, v: number, maxLatMS2: number): number {
  const cap = maxLatMS2 / Math.max(Math.abs(v), MIN_CAP_SPEED_MS); // at a crawl the cap is far above any yaw, so it only bites at speed
  return Math.max(-cap, Math.min(cap, yr));
}
