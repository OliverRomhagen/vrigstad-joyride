// A radio-controlled toy helicopter (#703, lab rc): a coaxial toy about 0.4 m long, flown from where you stand. An
// arcade hover model rather than a rotor's aerodynamics: the collective sets how hard the rotor pulls against the toy's
// weight, trimmed so a centred stick holds its height; tilting the rotor pushes it along the tilt, as g·tan(tilt); and
// with the stick let go it tilts back against its own drift until it holds a spot. Plain data and functions: no
// three.js, no DOM.
import { clamp, wrap } from '#world/math';
import type { PlaneWorld } from './rc-plane';

/**
 * The helicopter's numbers, in one object as RC_PLANE is, so a tunable can reach them later. The coaxial toy's own: a
 * build of other parts (./toy-parts.ts) gets its thrust and drag from what it is made of, and the rest from here.
 */
export const RC_HELI = {
  /**
   * m/s² the rotor pulls at full collective: nearly twice the weight's 9.8, so a full stick climbs briskly; the default
   * build's 12 N on its 0.62 kg, guns and pods and all (./toy-parts.ts)
   */
  THRUST_MS2: 12 / 0.62,
  /** 1/m: drag is this times the speed squared (m/s²), so a full tilt levels out at about 11.3 m/s; its 0.023 kg/m on 0.62 kg */
  DRAG_PER_M: 0.023 / 0.62,
  GRAVITY_MS2: 9.8,
  /** 1/s: how quickly the rotor's inflow damps a climb or a sink, so a full stick up climbs at about 3.9 m/s */
  VERT_DAMP_PER_S: 2.5,
  /**
   * the share of the weight the collective lets go of at full stick down, so it sinks at about 2.4 m/s: under
   * CRASH_SINK_MS, as down is a key held to the ground and a touch button, with nothing between it and centred
   */
  SINK_SHARE: 0.6,
  /** the steepest it tilts at full stick (rad), and how quickly the tilt follows the stick (s) */
  TILT_MAX_RAD: 0.45,
  TILT_RESPONSE_S: 0.25,
  /**
   * rad it tilts back per m/s of drift with the stick let go, so it brakes to a spot by itself; kept under the
   * tilt's lag (g × this × TILT_RESPONSE_S < 0.25), or it would swing past the spot
   */
  HOLD_RAD_PER_MS: 0.09,
  /** rad/s it turns on the spot at full yaw stick */
  YAW_RAD_S: 2.2,
  /** touching down sinking faster than this (m/s), tilted more than this (rad) or sliding faster than this (m/s), it crashes */
  CRASH_SINK_MS: 3,
  CRASH_TILT_RAD: 0.3,
  CRASH_SLIDE_MS: 4,
  /** m above the ground (or the roof) where the rotor runs out of climb, so it can't rise out of sight */
  CEILING_M: 60,
};

/**
 * m the skids may have been under a roof's top on the step before they reach it and still set down on it rather than fly
 * into its wall: what one step climbs up a roof's pitch (0.7 m a metre) at the helicopter's top speed, with some to spare
 */
const ROOF_SLACK_M = 0.15;
/** A helicopter's numbers: the coaxial toy's (RC_HELI), or a build's (./toy-parts.ts). */
export type HeliSpec = typeof RC_HELI;

/** What a helicopter step did, for the sound, the camera and the toasts. */
export const HeliEvent = {
  NONE: 'none',
  TOOK_OFF: 'took-off',
  LANDED: 'landed',
  CRASHED: 'crashed',
  SPLASHED: 'splashed',
} as const;
export type HeliEvent = (typeof HeliEvent)[keyof typeof HeliEvent];

/**
 * A toy helicopter. `y` is the height of its skids above sea level (m), not above the ground; `h` its heading as a car's
 * (rad, 0 north, π/2 east), `pitch` nose up positive and `roll` right side down positive (rad); `vx`, `vy`, `vz` its
 * velocity (m/s, x east, y up, z south).
 */
export interface RcHeli {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
  vx: number;
  vy: number;
  vz: number;
  /** resting on its skids */
  onGround: boolean;
  /** smashed: it lies where it hit until it is picked up */
  broken: boolean;
}

/**
 * The sticks, as the helicopter reads them, each -1 to 1: `lift` the collective (up climbs, down sinks, centred holds
 * its height), `forward` tilts the nose down to fly forward, `side` tilts right to drift right, `yaw` turns it right.
 */
export interface HeliStick {
  lift: number;
  forward: number;
  side: number;
  yaw: number;
}

/**
 * What the skids rest on at (x, z), in the terrain's heights (m): the roof's top over it, or the ground where no roof is.
 * Roofs are landing pads (pitched ones too: it sets down level on the slope where it touches it).
 */
export function heliFloorAt(w: PlaneWorld, x: number, z: number) {
  const ground = w.groundAt(x, z),
    roof = w.roofAbove(x, z);
  return roof > 0 ? ground + roof : ground;
}

/** m/s the helicopter levels out at in level flight at full tilt, where the tilt's push, g·tan(tilt), meets the drag */
export function heliTopMs(H: HeliSpec) {
  return Math.sqrt((H.GRAVITY_MS2 * Math.tan(H.TILT_MAX_RAD)) / H.DRAG_PER_M);
}

/** A helicopter resting on its skids at (x, z), nose towards h. */
export function newHeli(x: number, y: number, z: number, h: number): RcHeli {
  return { x, y, z, h, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, onGround: true, broken: false };
}

const easeTo = (from: number, to: number, responseS: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-dt / responseS));

/** One step of the helicopter: the sticks, then the air, then what it hits. A broken one doesn't move. */
export function stepHeli(c: RcHeli, stick: HeliStick, w: PlaneWorld, dt: number, H: HeliSpec = RC_HELI): HeliEvent {
  if (c.broken) return HeliEvent.NONE;
  const hover = clamp(H.GRAVITY_MS2 / H.THRUST_MS2, 0, 1), // the collective's share that holds the weight
    lift = clamp(stick.lift, -1, 1);
  if (c.onGround) {
    // on its skids it sits still, level, until the collective pulls more than its weight
    c.pitch = c.roll = c.vx = c.vy = c.vz = 0;
    c.y = heliFloorAt(w, c.x, c.z);
    if (lift <= 0) return HeliEvent.NONE;
    c.onGround = false;
    return HeliEvent.TOOK_OFF;
  }
  const height = c.y - heliFloorAt(w, c.x, c.z),
    // the collective's share: above the hover share climbs, below it sinks; the climb fades out towards the ceiling
    share =
      lift >= 0
        ? hover + lift * (1 - hover) * clamp(1 - height / H.CEILING_M, 0, 1)
        : hover * (1 + lift * H.SINK_SHARE);
  // trimmed so a tilt costs no height, arcade style: the rotor's pull up against the weight, and the inflow's damping
  c.vy += (share * H.THRUST_MS2 - H.GRAVITY_MS2 - H.VERT_DAMP_PER_S * c.vy) * dt;

  c.h = wrap(c.h + clamp(stick.yaw, -1, 1) * H.YAW_RAD_S * dt);
  const fx = Math.sin(c.h),
    fz = -Math.cos(c.h), // forward
    rx = Math.cos(c.h),
    rz = Math.sin(c.h), // right
    vFwd = c.vx * fx + c.vz * fz,
    vSide = c.vx * rx + c.vz * rz,
    fwd = clamp(stick.forward, -1, 1),
    side = clamp(stick.side, -1, 1),
    // the stick's tilt, and what is left of the stick tilts back against the drift, so let go it holds a spot
    pitchTo =
      -fwd * H.TILT_MAX_RAD + (1 - Math.abs(fwd)) * clamp(vFwd * H.HOLD_RAD_PER_MS, -H.TILT_MAX_RAD, H.TILT_MAX_RAD),
    rollTo =
      side * H.TILT_MAX_RAD - (1 - Math.abs(side)) * clamp(vSide * H.HOLD_RAD_PER_MS, -H.TILT_MAX_RAD, H.TILT_MAX_RAD),
    // the tilt pitch and roll make together, no more than the steepest, so a diagonal stick isn't faster than a straight one
    tiltTo = Math.hypot(pitchTo, rollTo),
    tiltScale = tiltTo > H.TILT_MAX_RAD ? H.TILT_MAX_RAD / tiltTo : 1;
  c.pitch = easeTo(c.pitch, pitchTo * tiltScale, H.TILT_RESPONSE_S, dt);
  c.roll = easeTo(c.roll, rollTo * tiltScale, H.TILT_RESPONSE_S, dt);
  const aFwd = H.GRAVITY_MS2 * Math.tan(-c.pitch),
    aSide = H.GRAVITY_MS2 * Math.tan(c.roll),
    speed = Math.hypot(c.vx, c.vz),
    drag = H.DRAG_PER_M * speed; // times the velocity: the speed squared, against it
  c.vx += (aFwd * fx + aSide * rx - drag * c.vx) * dt;
  c.vz += (aFwd * fz + aSide * rz - drag * c.vz) * dt;
  const yBefore = c.y;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  c.z += c.vz * dt;

  const under = w.groundAt(c.x, c.z),
    roof = w.roofAbove(c.x, c.z),
    floor = roof > 0 ? under + roof : under;
  // under a roof's top it came in from beside the house, into its wall, unless it was over the top a step ago: that is
  // a landing on the roof, as on the ground
  if (roof > 0 && c.y < floor && yBefore < floor - ROOF_SLACK_M) return breakUp(c, HeliEvent.CRASHED, under);
  if (c.y > floor) return HeliEvent.NONE;
  // down on the ground, or on a roof
  c.y = floor;
  if (w.inWater(c.x, c.z)) return breakUp(c, HeliEvent.SPLASHED, floor);
  if (
    -c.vy > H.CRASH_SINK_MS ||
    Math.abs(c.pitch) > H.CRASH_TILT_RAD ||
    Math.abs(c.roll) > H.CRASH_TILT_RAD ||
    Math.hypot(c.vx, c.vz) > H.CRASH_SLIDE_MS
  )
    return breakUp(c, HeliEvent.CRASHED, floor);
  c.onGround = true;
  c.pitch = c.roll = c.vx = c.vy = c.vz = 0;
  return HeliEvent.LANDED;
}

// broken, it lies at `y`: off a wall it ends at the wall's foot, not where it hit in the air; landed too hard on a roof,
// on the roof
function breakUp(c: RcHeli, how: HeliEvent, y: number) {
  c.broken = true;
  c.vx = c.vy = c.vz = 0;
  c.y = y;
  return how;
}
