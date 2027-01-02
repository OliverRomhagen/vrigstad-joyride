// The salon's door on Torget (#2924): it swings open as you come up to it and shuts behind you, as a resident's door does
// (home-walk.ts swingDoor, at HUT_DOOR's pace, Plåt-Pelle's and Galne Gunnar's), and outside SALON_HOURS it is locked
// from outside. It never shuts anyone in: from inside it opens for you whatever the hour. Shut all the way, it is a
// barrier main.ts adds to the buildings, to you on foot and what is wider: the cats (yours follows you 2.5 m behind, so
// it would be shut in as you leave), thrown bodies and shots go through its doorway as they did before it had a door. Plain data and rules, no three.js or DOM: render/salon.ts draws the leaf.
import { fromFrame, inFrame } from '#world/polygon';
import { inRoom, type Room } from '#world/rooms';
import { SALON_DOOR, SALON_DOOR_LEAF, salonPoint } from '#world/salon';
import { HUT_DOOR, swingDoor } from './home-walk';
import { WALL_R_M } from './player';

type Point = { x: number; z: number };

const { fromM: DOOR_U0, toM: DOOR_U1 } = SALON_DOOR,
  DOOR_MID_U = (DOOR_U0 + DOOR_U1) / 2,
  LEAF_V0 = SALON_DOOR_LEAF.v - SALON_DOOR_LEAF.thickM / 2,
  LEAF_V1 = SALON_DOOR_LEAF.v + SALON_DOOR_LEAF.thickM / 2,
  REACH_M = 20, // nothing further from the room's corner is asked about: the room is 11 by 8 m
  // how far out from the front wall the police wait (m): by the door, so a car that has come has you as you step out
  WAIT_OUT_M = 1,
  DOORSTEP = salonPoint(DOOR_MID_U, -WAIT_OUT_M);

/**
 * Where the police take you to be while you are in the salon (#2946): on Torget just outside its door, not at a point
 * inside the house. Null outside the room, its doorway included.
 */
export function salonDoorstep(room: Room, you: Readonly<Point>): Readonly<Point> | null {
  return inRoom(room, you.x, you.z) ? DOORSTEP : null;
}

/** What the salon's door reads from the rest of the game. */
export interface SalonDoorDeps {
  room: Room;
  /** the salon keeps its hours now (SALON_HOURS) */
  readonly isOpen: boolean;
  /** where you are, on foot or riding */
  you: Readonly<Point>;
  /** on a ride (a car, later a horse): the door opens only for you on foot */
  readonly riding: boolean;
}

/** The salon's door; `update` swings it every fixed step, `collide` is its barrier while it is shut. */
export class SalonDoor {
  private readonly g: SalonDoorDeps;
  private at = 0;
  private placed = false; // false until the first update, which puts it where you are without swinging

  constructor(g: SalonDoorDeps) {
    this.g = g;
  }

  /** How far the door is open, 0 shut to 1. */
  get openShare() {
    return this.at;
  }

  update(dt: number) {
    const open = this.wanted();
    if (!this.placed) {
      this.placed = true;
      this.at = open ? 1 : 0;
      return;
    }
    this.at = swingDoor(this.at, open, dt, HUT_DOOR);
  }

  // you on foot within HUT_DOOR.openM of the doorway: while the salon is open from either side, and when it is shut, only
  // from inside, on the shop's side of the leaf
  private wanted() {
    const { g } = this;
    if (g.riding || !near(g.room, g.you)) return false;
    const { u, v } = inFrame(g.room, g.you.x, g.you.z, _uv);
    if (Math.hypot(u - DOOR_MID_U, v - SALON_DOOR_LEAF.v) >= HUT_DOOR.openM) return false;
    return g.isOpen || v > SALON_DOOR_LEAF.v;
  }

  /** Pushes the circle `o` (radius r, m) off the shut leaf, back to the side of it its middle is on, when it is as wide as
   * you on foot or wider. True on contact. */
  collide(o: Point, r: number): boolean {
    if (this.at > 0 || r < WALL_R_M || !near(this.g.room, o)) return false;
    const { u, v } = inFrame(this.g.room, o.x, o.z, _uv);
    if (u < DOOR_U0 || u > DOOR_U1 || v <= LEAF_V0 - r || v >= LEAF_V1 + r) return false;
    fromFrame(this.g.room, u, v < SALON_DOOR_LEAF.v ? LEAF_V0 - r : LEAF_V1 + r, o);
    return true;
  }
}

const _uv = { u: 0, v: 0 };
const near = (room: Room, p: Point) => Math.abs(p.x - room.x) < REACH_M && Math.abs(p.z - room.z) < REACH_M;
