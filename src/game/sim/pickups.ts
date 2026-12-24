// Pickups (#339): items lying in the village, which E takes. One stands at its spot for as long as you don't own its
// item, so it is gone once taken and back if you ever lose it, and owning it is all there is to save. Plain data and
// functions: no three.js, no DOM.

/** An item waiting at a spot in the world, for E to take. */
export interface Pickup {
  /** the item's id, as registered in Items */
  item: string;
  x: number;
  z: number;
  /** the way it faces (rad; 0 north, π/2 east), out from what it leans on */
  h: number;
}

/** how near you stand to a pickup for E to take it (m) */
export const PICKUP_REACH_M = 1.6;

/** how far in front of a pickup `go` puts you (m): within reach */
const FRONT_M = 1;

/** Where to stand to take a pickup: a step in front of it, facing it (h as a heading, rad). */
export function inFrontOf(p: Pickup): { x: number; z: number; h: number } {
  return { x: p.x + Math.sin(p.h) * FRONT_M, z: p.z - Math.cos(p.h) * FRONT_M, h: p.h + Math.PI }; // a heading h faces (sin h, −cos h)
}

/** The nearest pickup within reach of (x, z) whose item you don't own, or null. */
export function pickupInReach(
  pickups: readonly Pickup[],
  owns: (item: string) => boolean,
  x: number,
  z: number,
): Pickup | null {
  let best: Pickup | null = null,
    bestD = PICKUP_REACH_M;
  for (const p of pickups) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD && !owns(p.item)) {
      best = p;
      bestD = d;
    }
  }
  return best;
}
