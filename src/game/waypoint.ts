// The waypoint: one spot on the ground the player picks on the map, which the minimap points to (#waypoints).
// Plain data and rules, no DOM: the map sets it, the HUD reads it.
const HALF = 1100; // the playable square runs from -1100 to 1100 m

export interface WaypointSpot {
  x: number; // world metres, as the rest of the game
  z: number;
}

/** Where the waypoint is, or none. The map and the HUD share one of these. */
export class Waypoint {
  private spot: WaypointSpot | null = null;

  /** The spot, or null when none is set. Read it, don't keep it: it changes when the player sets a new one. */
  get current(): Readonly<WaypointSpot> | null {
    return this.spot;
  }

  /** Sets the spot, kept inside the playable square so it can't point off the map. */
  set(x: number, z: number): void {
    this.spot = { x: Math.max(-HALF, Math.min(HALF, x)), z: Math.max(-HALF, Math.min(HALF, z)) };
  }

  clear(): void {
    this.spot = null;
  }
}

/**
 * Where a point `dx, dz` metres from the player is drawn on the minimap, which shows `range` metres around the player.
 * A point past `edge` is pinned to the rim, so the waypoint still shows its way; `onRim` says it was pinned.
 */
export function minimapOffset(dx: number, dz: number, range: number, edge = range * 0.88): { dx: number; dz: number; onRim: boolean } {
  const L = Math.hypot(dx, dz);
  if (L <= edge) return { dx, dz, onRim: false };
  return { dx: (dx * edge) / L, dz: (dz * edge) / L, onRim: true };
}
