// How a vehicle that floats moves (#2786): thrust against water drag, jet steering that works only under throttle, a
// stern that slides out in a hard turn, a slow reverse, and a shore it slides along. Its top speed and thrust come from
// its type's spec (`max`, `acc`), so `vehicle.<type>.top-speed` tunes it as it does a car. Pure: no DOM, no three.js.
import { clamp, wrap } from '#world/math';

/** The water driving model's numbers, one object so the tunables registry (car-tunables.ts) can change them while the game runs. */
export const BOATING = {
  COAST_DRAG_MS2: 2.5, // the hull drops off the plane once you let go: quick at first, then it glides
  TURN_SCRUB_PER_S: 0.8, // sliding sideways costs speed, which tightens the turn; MAX_SLIP_RAD bounds it
  STEER_IDLE_SHARE: 0.25, // a jet steers by its thrust: off the throttle a quarter of the turn is left
  IDLE_STEER_FULL_MS: 3, // under this speed the idle share fades out: a hull at rest, off the throttle, doesn't turn
  YAW_MAX_RADS: 2,
  LAT_MAX_MS2: 14, // 7 m turning circle at 10 m/s, 29 m at 20
  GRIP: 3, // half the slide is gone 0.23 s after a turn
  MAX_SLIP_RAD: 0.6,
  BRAKE_MS2: 6, // the reverse bucket: 20 m/s to a stop in 17 m
  REVERSE_ACC_MS2: 1.5,
  REVERSE_TOP_MS: 1.4, // 5 km/h, as a real reverse bucket
  SHORE_MARGIN_M: 1.2, // the hull's middle keeps this far out from the waterline
  SHORE_BOUNCE: 0.2, // share of the speed into the shore that comes back out
  SHORE_FRICTION: 0.15, // the speed lost along the shore, as a share of the speed into it
};

/** A hard hit on the shore, at this speed into it (m/s) or more, is a bump: a sound and a shake. */
export const SHORE_BUMP_MS = 3;

/** The fields of a vehicle that the water moves: the car entity's (cars.ts Car), plain data. */
export type Hull = {
  x: number;
  z: number;
  h: number; // where the nose points (rad, 0 north, +x east)
  vh: number; // the line it travels on (rad)
  v: number; // speed along vh (m/s), negative in reverse
  slip: number; // rad the nose points off its line
  yr: number; // yaw rate (rad/s)
};

/** What the water tells a hull: metres to the waterline, positive on the water; Infinity where there's no shore near. */
export type ShoreDistance = (x: number, z: number) => number;

const SHORE_PROBE_M = 0.5; // half the step of the central difference that finds the way out from the shore

/**
 * Moves hull `c` one step of `dt` s on the water: `thr` from -1 (reverse bucket) to 1 and `steer` from -1 to 1, as the
 * vehicle answers them already (smoothed), `brake` for the brake held. `top` (m/s) and `acc` (m/s²) are its spec's.
 * Returns the speed it hit the shore with (m/s into it), 0 when it touched none.
 */
export function stepOnWater(
  c: Hull,
  thr: number,
  steer: number,
  brake: boolean,
  dt: number,
  top: number,
  acc: number,
  shore: ShoreDistance,
): number {
  const B = BOATING,
    push = Math.max(thr, 0),
    drag = acc / (top * top);
  let dv = acc * push - drag * c.v * Math.abs(c.v) - B.TURN_SCRUB_PER_S * Math.abs(Math.sin(c.slip)) * c.v;
  const slowing = brake || (thr < 0 && c.v > 0.5);
  if (slowing) dv -= Math.sign(c.v) * B.BRAKE_MS2 * (brake ? 1 : -thr);
  const coast = Math.sign(c.v) * B.COAST_DRAG_MS2 * (slowing ? 1 : 1 - Math.abs(thr)); // the jet pushing either way holds the hull up
  const v = c.v + (dv - coast) * dt;
  // coasting or braking to a halt stops there, rather than chattering either side of zero
  c.v = Math.sign(v) !== Math.sign(c.v) && c.v !== 0 ? 0 : v;
  if (thr < 0 && !brake && c.v <= 0.5) c.v = Math.max(c.v - B.REVERSE_ACC_MS2 * -thr * dt, -B.REVERSE_TOP_MS);
  if (c.v < -B.REVERSE_TOP_MS) c.v = -B.REVERSE_TOP_MS;
  // the jet steers by its thrust, and more sharply the slower it goes, up to a pivot at walking pace
  const share =
    B.STEER_IDLE_SHARE * Math.min(1, Math.abs(c.v) / B.IDLE_STEER_FULL_MS) + (1 - B.STEER_IDLE_SHARE) * push;
  c.yr = steer * share * Math.min(B.YAW_MAX_RADS, B.LAT_MAX_MS2 / Math.max(Math.abs(c.v), 0.1)) * Math.sign(c.v || 1);
  c.h = wrap(c.h + c.yr * dt);
  // the line of travel follows the nose late, so the stern slides out in a turn
  c.vh = wrap(c.vh + wrap(c.h - c.vh) * Math.min(1, B.GRIP * dt));
  c.slip = clamp(wrap(c.h - c.vh), -B.MAX_SLIP_RAD, B.MAX_SLIP_RAD);
  c.vh = wrap(c.h - c.slip);
  const x = c.x + Math.sin(c.vh) * c.v * dt,
    z = c.z - Math.cos(c.vh) * c.v * dt;
  return keepOffShore(c, x, z, shore);
}

/** Puts hull `c` at (x, z), or along the shore where that's too near it; returns the speed into the shore, 0 if none. */
function keepOffShore(c: Hull, x: number, z: number, shore: ShoreDistance): number {
  const B = BOATING,
    d = shore(x, z);
  c.x = x;
  c.z = z;
  if (!(d < B.SHORE_MARGIN_M)) return 0; // Infinity and far out alike
  const e = SHORE_PROBE_M,
    gx = shore(x + e, z) - shore(x - e, z),
    gz = shore(x, z + e) - shore(x, z - e),
    L = Math.hypot(gx, gz);
  if (!Number.isFinite(L) || L < 1e-9) return 0;
  const nx = gx / L,
    nz = gz / L; // out over the water
  c.x += (B.SHORE_MARGIN_M - d) * nx;
  c.z += (B.SHORE_MARGIN_M - d) * nz;
  const ux = Math.sin(c.vh) * c.v,
    uz = -Math.cos(c.vh) * c.v,
    un = ux * nx + uz * nz;
  if (un >= 0) return 0; // already leaving
  // along the shore it keeps its speed, less friction in step with how hard it hit: rubbing along it costs little
  const tx = ux - un * nx,
    tz = uz - un * nz,
    along = Math.hypot(tx, tz),
    keep = along > 1e-9 ? Math.max(0, 1 - (B.SHORE_FRICTION * -un) / along) : 0,
    wx = tx * keep - B.SHORE_BOUNCE * un * nx,
    wz = tz * keep - B.SHORE_BOUNCE * un * nz,
    speed = Math.hypot(wx, wz);
  if (speed < 1e-6) {
    c.v = 0;
    return -un;
  }
  const line = Math.atan2(wx, -wz);
  // the nose stays where it was: a hull sliding back off the shore travels in reverse
  if (Math.abs(wrap(c.h - line)) > Math.PI / 2) {
    c.vh = wrap(line + Math.PI);
    c.v = Math.max(-speed, -B.REVERSE_TOP_MS);
  } else {
    c.vh = line;
    c.v = speed;
  }
  c.slip = clamp(wrap(c.h - c.vh), -B.MAX_SLIP_RAD, B.MAX_SLIP_RAD);
  return -un;
}
