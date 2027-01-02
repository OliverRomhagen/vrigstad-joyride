// Entrahaken, Kaparen's boarding hook (?character=kaparen, #1494): a hook on a line of baler twine that reels him to
// what it caught, as a hookshot does. Plain data and functions: the weapons (../pickadoll.ts) fire the hook as a
// shot, starts a reel where it lands, and steps the reel; the line is drawn by render/shot-fx.ts.

/** How far the line reaches (m): a hook that has flown further without catching on anything falls away. */
export const HOOK_REACH_M = 28;
const REEL_MS = 20, // the winch pulls him this fast
  ARRIVE_M = 0.9, // the reel ends this far short of the hook: he's there
  REEL_MAX_S = 2.5; // and gives up after this long, caught on something on the way
/** he lets go with a little hop (m/s up), and falls from there: at the end of a reel, or letting go of a hang */
export const LET_GO_UP_MS = 3;

/** A point in the world (m), y up. */
interface Point3 {
  x: number;
  y: number;
  z: number;
}

/**
 * A reel under way: where the hook holds, and how long it has pulled. One that `hangs` leaves him hanging from the line
 * once it has pulled him there, at `hangAt` (where his feet are), until he lets go.
 */
export interface Reel {
  at: Point3;
  pulledS: number;
  hangs: boolean;
  hangAt: Point3 | null;
}

/** Where the hook caught, and the way the surface faces there: (nx, ny, nz), a unit vector. */
export interface HookHold extends Point3 {
  nx: number;
  ny: number;
  nz: number;
}

const STAND_ON_NY = 0.5, // a surface facing up at least this much (a roof's pitch, a flat roof) is one to land on
  STAND_ON_HIGH_M = 1, // when it is this far over the ground under it, or more: not the ground you walk on
  LAND_CLEAR_M = 0.8; // his feet come in this far over it, so the hop he lets go with lands him on it

/**
 * Where the reel pulls his hands (tied `tieM` over his feet) for a hook that held at `hold`, from (fromX, fromZ), with
 * `groundY` the ground under the hold: the hold itself, or on a roof, over it and on past the reel's stop, so he lets go
 * above where it caught and lands on it, rather than hanging short of the eave and dropping down the wall.
 */
export function reelTarget(hold: HookHold, fromX: number, fromZ: number, groundY: number, tieM: number): Point3 {
  if (!standsOn(hold, groundY)) return { x: hold.x, y: hold.y, z: hold.z };
  const dx = hold.x - fromX,
    dz = hold.z - fromZ,
    d = Math.hypot(dx, dz) || 1;
  return {
    x: hold.x + (dx / d) * ARRIVE_M,
    y: hold.y + tieM + LAND_CLEAR_M,
    z: hold.z + (dz / d) * ARRIVE_M,
  };
}

// a roof, high enough over the ground not to be the ground you walk on: he lands on it
const standsOn = (hold: HookHold, groundY: number) => hold.ny >= STAND_ON_NY && hold.y - groundY >= STAND_ON_HIGH_M;

/** a hold this far or more over the ground under it (m) leaves him hanging from the line, well off the ground */
const HANG_FROM_M = 2.5;

/**
 * Whether a hook that held at `hold` leaves him hanging from the line at the end of the reel (a ceiling, a tree's
 * crown, high on a wall), rather than letting go: a hold high over the ground `groundY` under it, but not a roof,
 * which he lands on instead (reelTarget).
 */
export function hangsFrom(hold: HookHold, groundY: number): boolean {
  return hold.y - groundY >= HANG_FROM_M && !standsOn(hold, groundY);
}

/** A reel towards where the hook caught; `hangs`: he hangs there from the line once it has pulled him in (hangsFrom). */
export function startReel(at: Point3, hangs = false): Reel {
  return { at: { ...at }, pulledS: 0, hangs, hangAt: null };
}

/** Whether `from`, the point on him the line is tied to, is as near the hook as the reel brings it: he's there. */
export const reachedHold = (reel: Reel, from: Point3) =>
  Math.hypot(reel.at.x - from.x, reel.at.y - from.y, reel.at.z - from.z) <= ARRIVE_M + 1e-3;

/**
 * Moves `from`, the point on him the line is tied to, `dt` seconds along the line towards the hook. Returns the upward
 * speed (m/s) to let go with once he's there or the reel gives up, or null while it pulls on.
 */
export function stepReel(reel: Reel, from: Point3, dt: number): number | null {
  reel.pulledS += dt;
  const dx = reel.at.x - from.x,
    dy = reel.at.y - from.y,
    dz = reel.at.z - from.z,
    d = Math.hypot(dx, dy, dz);
  if (d <= ARRIVE_M || reel.pulledS >= REEL_MAX_S) return LET_GO_UP_MS;
  const move = Math.min(d - ARRIVE_M, REEL_MS * dt) / d;
  from.x += dx * move;
  from.y += dy * move;
  from.z += dz * move;
  return d - ARRIVE_M <= REEL_MS * dt ? LET_GO_UP_MS : null;
}

// ---------- the tow (#1494): from the motocross bike, a hooked car pulls him along ----------

const TOW_MIN_M = 5, // the winch takes the line in to this far behind what it caught
  TOW_REEL_MS = 2, // and takes it in this fast
  TOW_K = 5, // the line's spring (m/s² per m it is stretched): baler twine with a little give
  TOW_DAMP = 3, // and its damping (m/s² per m/s that he falls back): a stiff pull, not a bounce
  TOW_MAX_MS2 = 15, // the hardest the line pulls: a car's own acceleration, a little over
  TOW_SNAP_M = 3, // stretched this far past its length, the line snaps
  TOW_SNAP_RAD = 1.1, // as it does when it pulls this far off his nose (about 63°): the car turned hard
  TOW_TAUT_M = 0.2; // stretched less than this the line hangs slack, and a turn can't snap it

/** A tow under way: how long the line is now (m). */
export interface Tow {
  lineM: number;
}

/** Something moving on the ground: where (m) and how fast (m/s), y up. */
interface Moving {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

/** A tow on a line as long as he is from the hook as it catches. */
export function startTow(him: Moving, hook: Moving): Tow {
  return { lineM: Math.max(TOW_MIN_M, Math.hypot(hook.x - him.x, hook.z - him.z)) };
}

/**
 * One step of `dt` seconds of the tow: writes into `pull` how hard the line pulls him (m/s², along the ground) and
 * returns false when it snapped, or ran out past the hook's reach. `h` is where his nose points (rad, 0 is north).
 */
export function stepTow(
  tow: Tow,
  him: Moving & { h: number },
  hook: Moving,
  dt: number,
  pull: { ax: number; az: number },
): boolean {
  pull.ax = pull.az = 0;
  const dx = hook.x - him.x,
    dz = hook.z - him.z,
    d = Math.hypot(dx, dz);
  if (d > HOOK_REACH_M + TOW_SNAP_M) return false; // the reach is from his hand, this from the bike's middle: a little slack
  // the winch takes up the slack, and then the line, down to TOW_MIN_M
  tow.lineM = Math.max(TOW_MIN_M, Math.min(tow.lineM, d) - TOW_REEL_MS * dt);
  const stretch = d - tow.lineM;
  if (stretch < TOW_TAUT_M || d === 0) return true;
  const ux = dx / d,
    uz = dz / d;
  if (stretch > TOW_SNAP_M || ux * Math.sin(him.h) - uz * Math.cos(him.h) < Math.cos(TOW_SNAP_RAD)) return false;
  // pulled by the stretch, and harder while he falls behind
  const fallingBack = Math.max(0, (hook.vx - him.vx) * ux + (hook.vz - him.vz) * uz),
    a = Math.min(TOW_MAX_MS2, TOW_K * stretch + TOW_DAMP * fallingBack);
  pull.ax = ux * a;
  pull.az = uz * a;
  return true;
}

/**
 * Speeds a car up by `ax, az` (m/s²) for `dt` seconds: its speed and line of travel, as drive() keeps them. The speed
 * keeps its sign, so a car rolling backwards is slowed, not turned round to roll forwards.
 */
export function tugCar(c: { v: number; vh: number }, ax: number, az: number, dt: number) {
  const s = Math.sin(c.vh),
    co = Math.cos(c.vh),
    along = c.v + (ax * s - az * co) * dt, // along its line of travel, forwards
    side = (ax * co + az * s) * dt; // and to its right
  c.v = along;
  if (along !== 0) c.vh += Math.sign(along) * Math.atan2(side, Math.abs(along));
}
