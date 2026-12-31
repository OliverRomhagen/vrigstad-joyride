// How a vehicle that floats moves (#2786): thrust against water drag, jet steering that works only under throttle, a
// stern that slides out in a hard turn, a slow reverse, and a shore: nudged gently it holds the hull off, and grazed it
// lets it slide along, but run at hard it lets the hull ride up onto the bank, where it grinds to a halt, stranded. Its top speed and thrust come from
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
  BEACH_MS: 4, // 14 km/h: run into the shore this fast or faster and the hull rides up onto the bank
  BEACH_FRICTION_MS2: 20, // a hull grinding over the bank: 20 m/s comes to a stop 10 m up it
};

// a hull whose middle is this much further in than the shore's margin has run aground: only a run at the shore puts it there
const AGROUND_SLACK_M = 0.05;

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

// far from every shore is open water only inside a lake; inland it is dry ground, this far past the waterline
const INLAND_SHORE_M = -100;

/** The `ShoreDistance` a hull goes by, from the two lake queries. */
export function hullShoreDistance(
  lakes: { lakeShoreDistance: ShoreDistance; lakeAt(x: number, z: number): number },
  x: number,
  z: number,
) {
  const d = lakes.lakeShoreDistance(x, z);
  return d === Number.POSITIVE_INFINITY && lakes.lakeAt(x, z) < 0 ? INLAND_SHORE_M : d;
}

const SHORE_PROBE_M = 0.5; // half the step of the central difference that finds the way out from the shore

/** Whether hull `c` has run up onto the bank: its jet sucks air, so it neither pushes nor steers. */
export function isAground(c: Pick<Hull, 'x' | 'z'>, shore: ShoreDistance) {
  return shore(c.x, c.z) < BOATING.SHORE_MARGIN_M - AGROUND_SLACK_M; // Infinity, far out on the water, is not
}

/**
 * Moves hull `c` one step of `dt` s on the water: `thr` from -1 (reverse bucket) to 1 and `steer` from -1 to 1, as the
 * vehicle answers them already (smoothed), `brake` for the brake held. `top` (m/s) and `acc` (m/s²) are its spec's.
 * Aground, it ignores them all, and slides on until the bank stops it.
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
) {
  if (isAground(c, shore)) {
    slideAground(c, dt, shore);
    return;
  }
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
  keepOffShore(c, x, z, shore);
}

/** A hull on the bank slides on along its line, slowing hard, and stays where it stops. */
function slideAground(c: Hull, dt: number, shore: ShoreDistance) {
  c.yr = 0;
  c.v = Math.sign(c.v) * Math.max(0, Math.abs(c.v) - BOATING.BEACH_FRICTION_MS2 * dt);
  if (c.v === 0) return;
  const x = c.x + Math.sin(c.vh) * c.v * dt,
    z = c.z - Math.cos(c.vh) * c.v * dt;
  // past the reach of the shore's distance the bank is no longer known: stop on the last known ground, aground still
  if (!Number.isFinite(shore(x, z))) {
    c.v = 0;
    return;
  }
  c.x = x;
  c.z = z;
}

/** Puts hull `c` at (x, z), or along the shore where that's too near it, unless it runs at it hard enough to beach. */
function keepOffShore(c: Hull, x: number, z: number, shore: ShoreDistance) {
  const B = BOATING,
    d = shore(x, z);
  c.x = x;
  c.z = z;
  if (!(d < B.SHORE_MARGIN_M)) return; // Infinity and far out alike
  const e = SHORE_PROBE_M,
    gx = shore(x + e, z) - shore(x - e, z),
    gz = shore(x, z + e) - shore(x, z - e),
    L = Math.hypot(gx, gz);
  if (!Number.isFinite(L) || L < 1e-9) return;
  const nx = gx / L,
    nz = gz / L, // out over the water
    ux = Math.sin(c.vh) * c.v,
    uz = -Math.cos(c.vh) * c.v,
    un = ux * nx + uz * nz;
  if (un <= -B.BEACH_MS) return; // it runs up onto the bank, and is aground from the next step
  c.x += (B.SHORE_MARGIN_M - d) * nx;
  c.z += (B.SHORE_MARGIN_M - d) * nz;
  if (un >= 0) return; // already leaving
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
    return;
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
}
