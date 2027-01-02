// A shop's door, the hair salon's on Torget (#2924) and the pizzeria's (#133): it swings open as you come up to it and
// shuts behind you, as a resident's door does (home-walk.ts swingDoor, at HUT_DOOR's pace, Plåt-Pelle's and Galne
// Gunnar's), and while the shop is shut it is locked from outside. It never shuts anyone in: from inside it opens for you
// whatever the hour. Shut all the way, it is a barrier main.ts adds to the buildings, to you on foot and what is wider: the
// cats (yours follows you 2.5 m behind, so it would be shut in as you leave), thrown bodies and shots go through its
// doorway as they did before it had a door. Plain data and rules, no three.js or DOM: render/room-kit.ts draws the leaf.
import { fromFrame, inFrame } from '#world/polygon';
import { type DoorLeaf, inRoom, type Room, type RoomDoor } from '#world/rooms';
import { HUT_DOOR, swingDoor } from './home-walk';
import { WALL_R_M } from './player';

type Point = { x: number; z: number };

const REACH_M = 20; // nothing further from the room's corner is asked about: the rooms are 13 m across at most

// how far out from a shop's house front the police wait (m): by the door, so a car that has come has you as you step out
const WAIT_OUT_M = 1;

/** What a shop's door reads from the rest of the game. */
export interface ShopDoorDeps {
  room: Room;
  /** the doorway in the room's front wall (m, along it) */
  door: Pick<RoomDoor, 'fromM' | 'toM'>;
  leaf: DoorLeaf;
  /** how far the house's front stands out from the room's front wall (m), its doorway a passage through it; 0 without */
  frontM?: number;
  /** the shop keeps its hours now: shut, the door opens only from inside */
  readonly isOpen: boolean;
  /** where you are, on foot or riding */
  you: Readonly<Point>;
  /** on a ride (a car, later a horse): the door opens only for you on foot */
  readonly riding: boolean;
}

/** A shop's door; `update` swings it every fixed step, `collide` is its barrier while it is shut, and `doorstep` is
 * where the police wait while you are inside. */
export class ShopDoor {
  private readonly g: ShopDoorDeps;
  private readonly midU: number;
  private readonly v0: number; // the shut leaf's faces (m, the frame's v)
  private readonly v1: number;
  private readonly step: Readonly<Point>; // where the police wait, outside the doorway
  private at = 0;
  private placed = false; // false until the first update, which puts it where you are without swinging

  constructor(g: ShopDoorDeps) {
    this.g = g;
    this.midU = (g.door.fromM + g.door.toM) / 2;
    this.v0 = g.leaf.v - g.leaf.thickM / 2;
    this.v1 = g.leaf.v + g.leaf.thickM / 2;
    this.step = fromFrame(g.room, this.midU, -((g.frontM ?? 0) + WAIT_OUT_M), { x: 0, z: 0 });
  }

  /**
   * Where the police take you to be while you are in the shop (#2946, #3132): just outside its door, not at a point
   * inside the house. Null outside the room, its doorway included.
   */
  doorstep(): Readonly<Point> | null {
    const { room, you } = this.g;
    return inRoom(room, you.x, you.z) ? this.step : null;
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

  // you on foot within HUT_DOOR.openM of the doorway: while the shop is open from either side, and when it is shut, only
  // from inside, on the shop's side of the leaf
  private wanted() {
    const { g } = this;
    if (g.riding || !near(g.room, g.you)) return false;
    const { u, v } = inFrame(g.room, g.you.x, g.you.z, _uv);
    if (Math.hypot(u - this.midU, v - g.leaf.v) >= HUT_DOOR.openM) return false;
    return g.isOpen || v > g.leaf.v;
  }

  /** Pushes the circle `o` (radius r, m) off the shut leaf, back to the side of it its middle is on, when it is as wide as
   * you on foot or wider. True on contact. */
  collide(o: Point, r: number): boolean {
    const { g } = this;
    if (this.at > 0 || r < WALL_R_M || !near(g.room, o)) return false;
    const { u, v } = inFrame(g.room, o.x, o.z, _uv);
    if (u < g.door.fromM || u > g.door.toM || v <= this.v0 - r || v >= this.v1 + r) return false;
    fromFrame(g.room, u, v < g.leaf.v ? this.v0 - r : this.v1 + r, o);
    return true;
  }
}

const _uv = { u: 0, v: 0 };
const near = (room: Room, p: Point) => Math.abs(p.x - room.x) < REACH_M && Math.abs(p.z - room.z) < REACH_M;
