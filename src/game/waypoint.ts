// The waypoint: one spot on the ground the player picks on the map, which the minimap points to (#1232).
// Plain data and rules, no DOM: the map sets it, the HUD reads it.

import type { WorldBounds } from '#world/data';
import { command, num } from './command-args';
import type { Commands } from './commands';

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
  private hasBeenAway = false; // further than ARRIVE_M since it was set: only then can you arrive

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
    this.hasBeenAway = false;
    this.changes++;
  }

  clear(): void {
    this.spot = null;
    this.changes++;
  }

  /**
   * Clears the spot when (x, z) is within `ARRIVE_M` of it, and says so. One set that near you stays until you've been
   * further off, or it would vanish as the map closes and the tap would seem not to have worked (#1700). Respawning or being caught leaves it set, so the way back is still shown. */
  arrive(x: number, z: number): boolean {
    const s = this.spot;
    if (!s) return false;
    if (Math.hypot(x - s.x, z - s.z) > ARRIVE_M) {
      this.hasBeenAway = true;
      return false;
    }
    if (!this.hasBeenAway) return false;
    this.clear();
    return true;
  }
}

/** `waypoint <x> <z>`: what a tap on the map does, for the console and a mode. */
export function registerWaypointCommand(commands: Pick<Commands, 'register'>, waypoint: Waypoint): void {
  commands.register(
    'waypoint',
    command({
      help: 'set the waypoint the minimap leads to, as a tap on the map does',
      examples: ['waypoint 25 -43'],
      access: 'player',
      args: [num('x'), num('z')],
      run: ({ x, z }) => {
        waypoint.set(x, z);
        const s = waypoint.current!; // set() always leaves a spot, clamped to the world
        return `Waypoint set at ${Math.round(s.x)}, ${Math.round(s.z)}.`;
      },
    }),
  );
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
