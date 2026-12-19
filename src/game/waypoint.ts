// The waypoint: one spot on the ground the player picks on the map, which the minimap points to (#1232).
// Plain data and rules, no DOM: the map sets it, the HUD reads it.

import type { WorldBounds } from '#world/data';

export interface WaypointSpot {
  x: number; // world metres, as the rest of the game
  z: number;
}

/** How near the player must get for the waypoint to count as reached (m): a car's width of a road, a few steps on foot. */
export const ARRIVE_M = 12;

/** Where the waypoint is, or none. The map and the HUD share one of these. */
export class Waypoint {
  private spot: WaypointSpot | null = null;
  private changes = 0;

  /** `bounds` is the world's `[x0, z0, x1, z1]` (m): the world isn't centred on the origin. */
  constructor(private readonly bounds: WorldBounds) {}

  /** The spot, or null when none is set. Read it, don't keep it: it changes when the player sets a new one. */
  get current(): Readonly<WaypointSpot> | null {
    return this.spot;
  }

  /** Counts each set and clear, so a route knows when to plan again. */
  get version(): number {
    return this.changes;
  }

  /** Sets the spot, kept inside the world so it can't point off the map. */
  set(x: number, z: number): void {
    const [x0, z0, x1, z1] = this.bounds;
    this.spot = { x: Math.max(x0, Math.min(x1, x)), z: Math.max(z0, Math.min(z1, z)) };
    this.changes++;
  }

  clear(): void {
    this.spot = null;
    this.changes++;
  }

  /** Clears the spot when (x, z) is within `ARRIVE_M` of it, and says so. Respawning or being caught leaves it set, so the way back is still shown. */
  arrive(x: number, z: number): boolean {
    const s = this.spot;
    if (!s || Math.hypot(x - s.x, z - s.z) > ARRIVE_M) return false;
    this.clear();
    return true;
  }
}

/**
 * Where a point `dx, dz` metres from the player is drawn on the minimap, which shows `range` metres around the player.
 * A point past `edge` is pinned to the rim, so the waypoint still shows its way; `onRim` says it was pinned.
 */
export function minimapOffset(
  dx: number,
  dz: number,
  range: number,
  edge = range * 0.88,
  out: { dx: number; dz: number; onRim: boolean } = { dx: 0, dz: 0, onRim: false }, // pass one to reuse it
): { dx: number; dz: number; onRim: boolean } {
  const L = Math.hypot(dx, dz);
  if (L <= edge) {
    out.dx = dx;
    out.dz = dz;
    out.onRim = false;
  } else {
    out.dx = (dx * edge) / L;
    out.dz = (dz * edge) / L;
    out.onRim = true;
  }
  return out;
}
