// A radio-controlled toy plane (#703): a high-wing trainer about a metre across, thrown from the hand and flown
// from where you stand. An arcade flight model rather than an aerodynamic one: the plane flies where its nose points at
// its airspeed, banking turns it, climbing trades speed for height and diving gives it back, and too slow it stalls and
// drops its nose. Plain data and functions: no three.js, no DOM.
import { clamp, wrap } from '#world/math';
import type { AmmoId } from './ammo';

/**
 * The plane's numbers, in one object as DRIVING is, so a tunable can reach them later. The trainer's own: a build of
 * other parts (./toy-parts.ts) gets its thrust, drag and stall from what it is made of, and the rest from here.
 */
export const RC_PLANE = {
  /** m/s² the motor pulls at full throttle */
  THRUST_MS2: 7,
  /** 1/m: drag is this times the speed squared (m/s²), so full throttle levels out at √(THRUST / DRAG), about 17 m/s */
  DRAG_PER_M: 0.024,
  /** m/s² of the plane's weight along its path, per unit of sin(pitch): climbing slows it, diving speeds it up */
  GRAVITY_MS2: 9.8,
  /** below this airspeed (m/s) the wing gives up, all of it at STALL_MS × STALL_SOFT */
  STALL_MS: 7,
  STALL_SOFT: 0.6,
  /** m/s a fully stalled plane sinks, on top of where its nose points */
  STALL_SINK_MS: 6,
  /** rad/s a stall pulls the nose down */
  STALL_NOSE_RAD_S: 1.2,
  /** the steepest it banks (rad), and how quickly the bank follows the stick (s) */
  BANK_MAX_RAD: 0.9,
  BANK_RESPONSE_S: 0.22,
  /** rad/s it turns at most, however steep the bank and slow the speed */
  TURN_MAX_RAD_S: 2.4,
  /** rad/s the rudder swings its nose at full stick, flat, with no bank: a nudge to line up, slower than a banked turn */
  RUDDER_RAD_S: 0.6,
  /** rad/s the nose pitches at full stick, and the steepest it climbs or dives (rad) */
  PITCH_RAD_S: 1.3,
  PITCH_MAX_RAD: 0.95,
  /** 1/s: with the stick let go the nose eases back to level, a trainer trimmed to fly itself */
  PITCH_LEVEL_PER_S: 0.8,
  /**
   * rad the nose eases down to instead, with the stick let go and the motor off: a glide at about 9 m/s that sinks under
   * 2 m/s, gentle enough to land on, where a level nose would bleed off speed until it stalled
   */
  GLIDE_PITCH_RAD: -0.2,
  /** m above what's under it that the plane sits on its wheels */
  GEAR_M: 0.12,
  /** touching down faster than this (m/s down), banked steeper or nose lower than these (rad), it crashes */
  CRASH_SINK_MS: 3.2,
  CRASH_BANK_RAD: 0.5,
  CRASH_NOSE_RAD: 0.35,
  /** m/s² rolling on its wheels takes off its speed with the motor off */
  ROLL_DRAG_MS2: 2.5,
  /** the speed (m/s), climb (rad) and height above the ground (m) a throw from the hand gives it */
  THROW_MS: 11,
  THROW_PITCH_RAD: 0.12,
  THROW_FROM_M: 1.7,
  /** m above the ground where the motor runs out of pull, so it can't climb out of sight */
  CEILING_M: 120,
};
/**
 * The share of the ceiling over which a toy's climb fades out, just under it, the plane's and the helicopter's
 * (./rc-heli.ts): full climb up to the rest, so a build climbs to near the ceiling it shows. Faded from the ground up, a
 * plane that needs half its pull to stay flying levelled off at half its ceiling. The gauges go amber here.
 */
export const CEILING_FADE_SHARE = 0.2;

/** How much of a toy's climb is left at `height` (m above the ground) under `ceiling`: 1 below the fade, 0 at the top. */
export const climbLeft = (height: number, ceiling: number) =>
  clamp((ceiling - height) / (ceiling * CEILING_FADE_SHARE), 0, 1);
/** A plane's numbers: the trainer's (RC_PLANE), or a build's (./toy-parts.ts). */
export type PlaneSpec = typeof RC_PLANE;

/** What a plane step did, for the sound, the camera and the toasts. */
export const PlaneEvent = {
  NONE: 'none',
  TOOK_OFF: 'took-off',
  LANDED: 'landed',
  CRASHED: 'crashed',
  SPLASHED: 'splashed',
} as const;
export type PlaneEvent = (typeof PlaneEvent)[keyof typeof PlaneEvent];

/**
 * A toy plane. `y` is the height of its wheels above sea level (m), not above the ground; `h` its heading as a car's (rad,
 * 0 north, π/2 east), `pitch` nose up positive and `roll` right wing down positive (rad), `v` its airspeed (m/s).
 */
export interface RcPlane {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
  v: number;
  /** the throttle as the motor answers it, 0 to 1 */
  thr: number;
  /** rolling or resting on its wheels */
  onGround: boolean;
  /** smashed: it lies where it hit until it is picked up */
  broken: boolean;
  /**
   * What other players' toy guns did to it (./toy-hits.ts): `wear` 0 to 1, 1 shot down; `paint` 0 to 1, of the ammo
   * `paintAmmo` (null with none on it); `downed`, shot down and spiralling until it breaks. The timers are s: since it
   * was thrown, since paint last landed on it, since it was downed, since a hit last wobbled it, and where it is in the
   * worn motor's sputter.
   */
  wear: number;
  paint: number;
  paintAmmo: AmmoId | null;
  downed: boolean;
  thrownS: number;
  paintedS: number;
  downedS: number;
  wobbledS: number;
  sputterS: number;
}

/** What the plane reads from the world. */
export interface PlaneWorld {
  groundAt(x: number, z: number): number;
  /** how high the roof over (x, z) stands above the ground there (m); -Infinity where no roof is */
  roofAbove(x: number, z: number): number;
  inWater(x: number, z: number): boolean;
}

/**
 * The stick, as the plane reads it: `bank` right positive, `climb` nose up positive, both -1 to 1, and the throttle 0 to
 * 1; `rudder` right positive, -1 to 1, none when left out.
 */
export interface PlaneStick {
  bank: number;
  climb: number;
  throttle: number;
  rudder?: number;
}

/** A plane resting on its wheels at (x, z), nose towards h. */
export function newPlane(x: number, y: number, z: number, h: number): RcPlane {
  return {
    x,
    y,
    z,
    h,
    pitch: 0,
    roll: 0,
    v: 0,
    thr: 0,
    onGround: true,
    broken: false,
    wear: 0,
    paint: 0,
    paintAmmo: null,
    downed: false,
    thrownS: 0,
    paintedS: 0,
    downedS: 0,
    wobbledS: 0,
    sputterS: 0,
  };
}

/**
 * Throws the plane from the hand of someone standing at (x, groundY, z), towards h: off at a gentle climb, motor running.
 * Picked up, it is mended of what shots did to it, but for the paint, which wears off by itself.
 */
export function throwPlane(p: RcPlane, x: number, groundY: number, z: number, h: number) {
  p.x = x;
  p.z = z;
  p.y = groundY + RC_PLANE.THROW_FROM_M;
  p.h = h;
  p.pitch = RC_PLANE.THROW_PITCH_RAD;
  p.roll = 0;
  p.v = RC_PLANE.THROW_MS;
  p.thr = 1;
  p.onGround = false;
  p.broken = false;
  p.wear = 0;
  p.downed = false;
  p.thrownS = p.downedS = p.sputterS = 0;
}

/** How much of its lift the wing gives at airspeed v: 1 above the stall, none well below it. */
export const liftShare = (v: number, P: PlaneSpec = RC_PLANE) =>
  clamp((v - P.STALL_MS * P.STALL_SOFT) / (P.STALL_MS * (1 - P.STALL_SOFT)), 0, 1);

/**
 * a stick's throttle (0 to 1) below which the motor counts as off: the nose eases down to the glide's
 * (RC_PLANE.GLIDE_PITCH_RAD), and the mouse aims no higher than that (aimedPitch)
 */
const MOTOR_OFF_THROTTLE = 0.1;

const easeTo = (from: number, to: number, responseS: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-dt / responseS));

/** One step of the plane: the stick, then the air, then what it hits. A broken plane doesn't move. */
export function stepPlane(
  p: RcPlane,
  stick: PlaneStick,
  w: PlaneWorld,
  dt: number,
  P: PlaneSpec = RC_PLANE,
): PlaneEvent {
  if (p.broken) return PlaneEvent.NONE;
  p.thr = easeTo(p.thr, clamp(stick.throttle, 0, 1), 0.3, dt);
  const ground = w.groundAt(p.x, p.z),
    lift = liftShare(p.v, P),
    height = p.y - ground,
    pull = p.thr * P.THRUST_MS2 * climbLeft(height, P.CEILING_M);
  if (p.onGround) {
    // rolling: the wings stay level, the nose can only come up, and it lifts off once it is fast enough and pulled up
    p.roll = easeTo(p.roll, 0, 0.1, dt);
    p.pitch = clamp(p.pitch + stick.climb * P.PITCH_RAD_S * dt, 0, 0.25);
    if (stick.climb <= 0) p.pitch = easeTo(p.pitch, 0, 0.2, dt);
    p.v = Math.max(0, p.v + (pull - P.DRAG_PER_M * p.v * p.v - P.ROLL_DRAG_MS2 * (p.thr < 0.1 ? 1 : 0.2)) * dt);
    // steering on the ground, as a tail wheel would, on the bank's stick or the rudder's
    p.h = wrap(p.h + clamp(stick.bank + (stick.rudder ?? 0), -1, 1) * Math.min(1.5, p.v * 0.4) * dt);
    p.x += Math.sin(p.h) * p.v * dt;
    p.z -= Math.cos(p.h) * p.v * dt;
    p.y = w.groundAt(p.x, p.z) + P.GEAR_M;
    if (w.inWater(p.x, p.z)) return breakUp(p, PlaneEvent.SPLASHED, w);
    if (w.roofAbove(p.x, p.z) > P.GEAR_M) return breakUp(p, PlaneEvent.CRASHED, w); // rolled into a wall
    if (p.v > P.STALL_MS && p.pitch > 0.05) {
      p.onGround = false;
      return PlaneEvent.TOOK_OFF;
    }
    return PlaneEvent.NONE;
  }
  // in the air: the bank follows the stick, and turns the plane as much as the bank and the speed give (a level turn)
  p.roll = easeTo(p.roll, stick.bank * P.BANK_MAX_RAD, P.BANK_RESPONSE_S, dt);
  const turn = clamp((P.GRAVITY_MS2 * Math.tan(p.roll)) / Math.max(p.v, 1), -P.TURN_MAX_RAD_S, P.TURN_MAX_RAD_S);
  p.h = wrap(p.h + (turn + clamp(stick.rudder ?? 0, -1, 1) * P.RUDDER_RAD_S) * lift * dt);
  if (stick.climb !== 0) p.pitch += stick.climb * P.PITCH_RAD_S * lift * dt;
  else
    p.pitch = easeTo(p.pitch, stick.throttle < MOTOR_OFF_THROTTLE ? P.GLIDE_PITCH_RAD : 0, 1 / P.PITCH_LEVEL_PER_S, dt);
  p.pitch -= (1 - lift) * P.STALL_NOSE_RAD_S * dt; // stalling, the nose drops whatever the stick says
  p.pitch = clamp(p.pitch, -P.PITCH_MAX_RAD, P.PITCH_MAX_RAD);
  p.v = Math.max(0, p.v + (pull - P.DRAG_PER_M * p.v * p.v - P.GRAVITY_MS2 * Math.sin(p.pitch)) * dt);
  const along = p.v * Math.cos(p.pitch),
    sink = p.v * Math.sin(p.pitch) - (1 - lift) * P.STALL_SINK_MS; // m/s up
  p.x += Math.sin(p.h) * along * dt;
  p.z -= Math.cos(p.h) * along * dt;
  p.y += sink * dt;
  const under = w.groundAt(p.x, p.z),
    roof = w.roofAbove(p.x, p.z);
  if (roof > 0 && p.y - under < roof) return breakUp(p, PlaneEvent.CRASHED, w); // into a house: a wall or its roof
  if (p.y - under > P.GEAR_M) return PlaneEvent.NONE;
  // down on the ground
  p.y = under + P.GEAR_M;
  if (w.inWater(p.x, p.z)) return breakUp(p, PlaneEvent.SPLASHED, w);
  // shot down, it breaks at the first touch, however gently it comes down
  if (p.downed || -sink > P.CRASH_SINK_MS || Math.abs(p.roll) > P.CRASH_BANK_RAD || p.pitch < -P.CRASH_NOSE_RAD)
    return breakUp(p, PlaneEvent.CRASHED, w);
  p.onGround = true;
  p.pitch = Math.max(0, p.pitch);
  return PlaneEvent.LANDED;
}

/** Breaks the plane where it is: it falls, off a wall to the wall's foot, on its side, not where it hit in the air. */
export function breakUp(p: RcPlane, how: PlaneEvent, w: Pick<PlaneWorld, 'groundAt'>) {
  p.broken = true;
  p.v = p.thr = 0;
  p.y = w.groundAt(p.x, p.z) + RC_PLANE.GEAR_M;
  return how;
}

/**
 * Flying with the mouse (the `fly-with-mouse` setting): how hard the stick follows the aim. The bank is this times the
 * heading still to turn (rad), the climb this times the pitch still to reach, each at most a full stick.
 */
const MOUSE_AIM = {
  BANK_PER_RAD: 2.5,
  CLIMB_PER_RAD: 3,
  /**
   * rad the nose may point down at most per m above the ground: near it the aim flares, so a dive aimed at the ground
   * levels off and touches down sinking slower than CRASH_SINK_MS, where the keys' trim would level it by itself
   */
  FLARE_RAD_PER_M: 0.06,
};

/**
 * The climb (rad, nose up positive) the mouse's `pitch` flies the plane to, at `throttle` and `heightM` over the ground,
 * as stickToward steers to it: with the motor off the nose goes no higher than the glide's, so a level aim glides down
 * to land instead of stalling, and near the ground the aim flares (FLARE_RAD_PER_M).
 */
export function aimedPitch(pitch: number, throttle: number, heightM: number): number {
  return Math.max(
    throttle < MOTOR_OFF_THROTTLE ? Math.min(pitch, RC_PLANE.GLIDE_PITCH_RAD) : pitch,
    -MOUSE_AIM.FLARE_RAD_PER_M * Math.max(0, heightM),
  );
}

/**
 * The stick that turns the plane's nose towards an aim: `yaw` a heading as the plane's (rad) and `pitch` nose up
 * positive (rad), the way the mouse points. It banks into the turn and pitches to the aim's climb, as a dogfighting
 * game's mouse aim does; `throttle` is passed through. `heightM` is how high the plane flies over the ground. Writes
 * into `out` and returns it.
 */
export function stickToward(
  p: RcPlane,
  yaw: number,
  pitch: number,
  throttle: number,
  heightM: number,
  out: PlaneStick,
): PlaneStick {
  out.bank = clamp(wrap(yaw - p.h) * MOUSE_AIM.BANK_PER_RAD, -1, 1);
  out.climb = clamp((aimedPitch(pitch, throttle, heightM) - p.pitch) * MOUSE_AIM.CLIMB_PER_RAD, -1, 1);
  out.throttle = throttle;
  return out;
}
