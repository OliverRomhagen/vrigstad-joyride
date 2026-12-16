// Entrahaken, Kaparen's boarding hook (?lab=kaparen,pickadoll, #1494): a hook on a line of baler twine that reels him to
// what it caught, as a hookshot does. Plain data and functions: the weapons lab (../pickadoll.ts) fires the hook as a
// shot, starts a reel where it lands, and steps the reel; the line is drawn by render/shot-fx.ts.

/** How far the line reaches (m): a hook that has flown further without catching on anything falls away. */
export const HOOK_REACH_M = 28;
const REEL_MS = 20, // the winch pulls him this fast
  ARRIVE_M = 0.9, // the reel ends this far short of the hook: he's there
  REEL_MAX_S = 2.5, // and gives up after this long, caught on something on the way
  LET_GO_UP_MS = 3; // he lets go with a little hop, and falls from there

/** A point in the world (m), y up. */
interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** A reel under way: where the hook holds, and how long it has pulled. */
export interface Reel {
  at: Point3;
  pulledS: number;
}

/** A reel towards where the hook caught. */
export function startReel(at: Point3): Reel {
  return { at: { ...at }, pulledS: 0 };
}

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
