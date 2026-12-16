// The motocross bike in the air (#299): off a crest it keeps flying on its own arc rather than hugging the ground, and
// Space pops a hop. Rendering only: the driving model never reads it, as with suspension.ts. Pure data and functions,
// no three.js; render/bike-rider.ts steps it every frame and draws the bike that far off the ground.

/** Gravity for the bike's arc (m/s²): a little under real, so an air off a crest lasts long enough to see. */
export const BIKE_GRAVITY_MS2 = 13;
/** How fast a full hop leaves the ground (m/s): about 0.6 m up, 0.6 s in the air. */
export const HOP_MS = 4;
/** Slower than this (m/s) the bike follows the ground over any crest: a wheel at walking pace doesn't take off. */
export const LAUNCH_MIN_MS = 7;
/**
 * The bike takes off where the ground's climb rate drops faster than gravity slows the bike's, past this much slack (m/s)
 * a frame: the slack keeps the terrain's flat seams from lifting it by a hair.
 */
const TAKEOFF_SLACK_MS = 0.05;
/** The ground's climb rate is capped at this (m/s): a seam in the terrain mesh mustn't fling the bike up. */
const MAX_GROUND_VY_MS = 6;

/**
 * Where the wheels touch the ground, front and rear (m), `wheelbaseM` apart. The bike rides on the line between them, and
 * the ground rises under it as fast as that line's slope times the speed: measured across the wheels rather than under one
 * point from frame to frame, so a curb under one wheel is a short slope, a bump, not a wall the bike climbs at once and
 * then flies off.
 */
export type Wheels = { frontY: number; rearY: number; wheelbaseM: number };

/**
 * Where the bike is drawn up and down: `y` (m, world height of its wheels' contact), `vy` (m/s); `ground` and `groundVy`
 * are the ground under it at the last step and how fast that rose. `landMs` is how hard the last step landed (m/s down,
 * 0 if it didn't), for the rider and the springs to soak up.
 */
export type BikeAir = {
  y: number;
  vy: number;
  ground: number;
  groundVy: number;
  air: boolean;
  airS: number;
  landMs: number;
};

export const restingAir = (ground = 0): BikeAir => ({
  y: ground,
  vy: 0,
  ground,
  groundVy: 0,
  air: false,
  airS: 0,
  landMs: 0,
});

/** Puts the bike back on its wheels at `ground`, as after a respawn or a jump across the map. */
export function settle(a: BikeAir, ground: number) {
  a.y = a.ground = ground;
  a.vy = a.groundVy = a.airS = a.landMs = 0;
  a.air = false;
  return a;
}

/**
 * One frame of `dt` s over the ground under `w`, at `speedMs`. `hopMs` (m/s, 0 for none) pops it off the ground at that
 * speed if it stands on it. On the ground the bike follows it, and leaves it where the ground falls away faster than the
 * bike can fall; in the air it falls on its arc, exactly for constant gravity, so the jump is the same at any frame rate.
 * Mutates and returns `a`.
 */
export function flyStep(a: BikeAir, w: Readonly<Wheels>, speedMs: number, dt: number, hopMs = 0) {
  if (dt <= 0) return a;
  const g = BIKE_GRAVITY_MS2,
    ground = (w.frontY + w.rearY) / 2,
    groundVy = Math.max(-MAX_GROUND_VY_MS, Math.min(MAX_GROUND_VY_MS, (speedMs * (w.frontY - w.rearY)) / w.wheelbaseM));
  a.landMs = 0;
  if (!a.air) {
    if (hopMs > 0) {
      a.vy = Math.max(0, a.groundVy) + hopMs;
      a.air = true;
    } else if (Math.abs(speedMs) >= LAUNCH_MIN_MS && a.groundVy - groundVy > g * dt + TAKEOFF_SLACK_MS) {
      a.vy = a.groundVy;
      a.air = true;
    }
  }
  if (a.air) {
    a.y += (a.vy - (g * dt) / 2) * dt;
    a.vy -= g * dt;
    a.airS += dt;
    if (a.y <= ground) {
      a.landMs = Math.max(0, groundVy - a.vy);
      a.y = ground;
      a.vy = groundVy;
      a.air = false;
      a.airS = 0;
    }
  } else {
    a.y = ground;
    a.vy = groundVy;
  }
  a.ground = ground;
  a.groundVy = groundVy;
  return a;
}

/** How far above the ground the bike is (m): 0 on its wheels. */
export const clearance = (a: BikeAir) => Math.max(0, a.y - a.ground);
