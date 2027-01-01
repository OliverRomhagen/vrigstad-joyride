// Going home through a door (#2677): the part of an NPC's day that is the same for whoever lives behind one, carved out of
// Plåt-Pelle's rules (yard-owner.ts) so Galne Gunnar (gillet-host.ts) and later NPCs share it. A walk along a route of
// waypoints that stops for you, the villagers and the cars rather than shove them, and gives a leg up when something
// stands in its way; a door that swings open as they come up to it and shuts behind them; and stepping in through it and
// out again, waiting in the doorway while someone stands where they would come out. When to go and where stays each NPC's
// own. Plain data and rules, no three.js or DOM: render code draws the door and the body.

import { pushOutOfBody } from '#game/sim/body-push';
import { WALL_R_M } from './player';
import { bodyRadius, bodyReach, type CarBody, nearestOnSpine } from './sim/car-body';
import { type Gait, stepTowards, type Walker, type YardGround } from './yard-walk';

type Point = { x: number; z: number };

/** Someone who lives behind a door, as plain data: a walker, and how far in they are and how far their door is open. */
export interface Resident extends Walker {
  /** 0 out, 1 in, between in the door: from the spot outside it, through it */
  indoors: number;
  /** how far the door is open, 0 shut to 1 */
  door: number;
}

/** A door as its resident meets it: the spot outside it where they stand to go in, and a point inside it they face to (world, m). */
export interface Doorway {
  readonly out: Point;
  readonly look: Point;
}

/** How a door and its resident's step through it take time and room. */
export interface DoorTiming {
  /** how long the step through the door takes (s) */
  readonly throughS: number;
  /** how long the door takes to swing open or shut (s) */
  readonly swingS: number;
  /** they open it from this far out, on the last leg to it (m), */
  readonly openM: number;
  /** and it stays open while they're this close to it (m): its swing would hit them */
  readonly clearM: number;
}

/** A plain door a person steps through, as Plåt-Pelle's hut door was first timed: the club's cottage's is the same. */
export const HUT_DOOR: DoorTiming = { throughS: 1.2, swingS: 0.5, openM: 2.5, clearM: 1.2 };

/** A door's share open (0 shut to 1) a step of dt s later, swinging towards open or shut at `timing`'s pace: every door
 * a person goes through swings by it, a resident's and the salon's (salon-door.ts). */
export function swingDoor(share: number, open: boolean, dt: number, timing: Pick<DoorTiming, 'swingS'>) {
  return Math.min(1, Math.max(0, share + ((open ? 1 : -1) * dt) / timing.swingS));
}

/** Who a resident stops for: you, unless you're in a car, whatever walks, each list at the radius it collides with (m), and the cars. */
export interface Bystanders {
  readonly you: Point;
  readonly riding: boolean;
  readonly walkers: readonly { readonly list: readonly Point[]; readonly r: number }[];
  readonly cars: readonly CarBody[];
}

/** How a step along a route went. */
export const Leg = {
  WALKING: 'walking',
  /** at the route's last waypoint */
  ARRIVED: 'arrived',
  /** something stood in the way of the last waypoint long enough to give it up */
  STUCK: 'stuck',
} as const;
export type Leg = (typeof Leg)[keyof typeof Leg];

/** What a walk does when something stands in the way of a waypoint long enough. */
export const OnStuck = {
  /** gives a waypoint before the last up and goes on to the next, and the route up at its last (Plåt-Pelle) */
  SKIP: 'skip',
  /** stops on whichever it is, STUCK, and goes on to the same one at the next walk (Galne Gunnar, who never cuts a corner) */
  HOLD: 'hold',
} as const;
export type OnStuck = (typeof OnStuck)[keyof typeof OnStuck];

/** close enough to a waypoint to call it reached (m) */
export const ARRIVE_M = 0.3;
/** walking slower than this (m/s): something is in the way, such as a fence they slide along, you or a car */
export const STUCK_MS = 0.15;
const STUCK_S = 2; // and for this long, they give up on that waypoint (s)

/** A resident's walk home and back, their door and their step through it. */
export class HomeWalk<R extends Resident = Resident> {
  private readonly who: R;
  private readonly gait: Gait;
  private readonly doorway: Doorway;
  private readonly timing: DoorTiming;
  private readonly ground: YardGround;
  private readonly around: Bystanders;
  private readonly onStuck: OnStuck;
  private route: readonly Point[] = [];
  private at = 0; // the waypoint they're walking to
  private toDoor = false; // the route ends at the door
  private stuckS = 0;
  private stepping = false; // stepping out of the door

  constructor(
    who: R,
    gait: Gait,
    doorway: Doorway,
    timing: DoorTiming,
    ground: YardGround,
    around: Bystanders,
    onStuck: OnStuck = OnStuck.SKIP,
  ) {
    this.who = who;
    this.gait = gait;
    this.doorway = doorway;
    this.timing = timing;
    this.ground = ground;
    this.around = around;
    this.onStuck = onStuck;
  }

  /** Where their body stands, or null while they're in, or stepping through the door, out of the way. */
  get body(): R | null {
    return this.who.indoors > 0 ? null : this.who;
  }

  /** the waypoint of the route they're walking to, by its index */
  get waypoint() {
    return this.at;
  }

  /** the waypoint they're walking to */
  get target(): Point {
    return this.route[this.at]!;
  }

  /** stepping out, from leave() until their body is back */
  get leaving() {
    return this.stepping;
  }

  /** Pushes the circle `o` (radius r, m) out of their body, as a wall does: main.ts adds them to the buildings as a barrier.
   * True on contact. Never themselves, whom their own walk collides. */
  collide(o: Point, r: number): boolean {
    const b = this.body;
    return !!b && o !== b && pushOutOfBody(o, r, b, this.gait.r);
  }

  /** Sets off along `route` from its waypoint `from`, its last the goal; `toDoor` when that is the door. The array is
   * kept, not copied. */
  follow(route: readonly Point[], toDoor: boolean, from = 0) {
    this.route = route;
    this.at = from;
    this.toDoor = toDoor;
    this.stuckS = 0;
  }

  /**
   * One step along the route at `speedMs`. A waypoint before the last, once reached, is used up without a step. Stuck on
   * one long enough: with OnStuck.SKIP, one before the last is skipped and the last gives the route up; with HOLD, any
   * is STUCK, and the next walk goes on to it.
   */
  walk(dt: number, speedMs: number): Leg {
    const { who: o } = this,
      last = this.at >= this.route.length - 1,
      to = this.route[this.at]!,
      left = Math.hypot(to.x - o.x, to.z - o.z);
    if (left < ARRIVE_M) {
      if (last) return Leg.ARRIVED;
      this.at++;
      return Leg.WALKING;
    }
    const ox = o.x,
      oz = o.z;
    stepTowards(o, this.ground, this.gait, to.x, to.z, speedMs, dt, left);
    // you or a car in the way: they stand, as at a fence, rather than shove you into one, or a car off its spot
    if (this.walksInto(ox, oz)) {
      o.x = ox;
      o.z = oz;
      o.speed = 0;
    }
    this.stuckS = o.speed < STUCK_MS ? this.stuckS + dt : 0;
    // something stands in the way: on to the next waypoint from here, or the route given up at its last
    if (this.stuckS > STUCK_S) {
      this.stuckS = 0;
      if (last || this.onStuck === OnStuck.HOLD) return Leg.STUCK;
      this.at++;
    }
    return Leg.WALKING;
  }

  /**
   * Swings the door towards open or shut: open while they're in it (`inside`) or about to step out, on the last leg of a
   * walk to it (`walking`) from openM, or close by it; else shut.
   */
  swing(dt: number, inside: boolean, walking: boolean) {
    const o = this.who,
      { timing: t } = this,
      wanted = inside ? this.stepping || o.indoors < 1 : this.nearDoor(walking);
    o.door = swingDoor(o.door, wanted, dt, t);
  }

  private nearDoor(walking: boolean) {
    const o = this.who,
      d = Math.hypot(this.doorway.out.x - o.x, this.doorway.out.z - o.z);
    return (
      d < this.timing.clearM || (walking && this.toDoor && this.at >= this.route.length - 1 && d < this.timing.openM)
    );
  }

  /** Turns them squarely at the door, to step through it. */
  faceDoor() {
    const o = this.who,
      { look } = this.doorway;
    o.h = Math.atan2(look.x - o.x, -(look.z - o.z));
  }

  /** A step in through the door, once it is open, or on in once they're through; true once they're in. */
  stepIn(dt: number): boolean {
    const o = this.who;
    if (o.door >= 1 || o.indoors >= 1) o.indoors = Math.min(1, o.indoors + dt / this.timing.throughS);
    return o.indoors >= 1;
  }

  /** Turns them about inside, to step out facing away from the door, and starts them out. */
  leave() {
    const o = this.who,
      { out, look } = this.doorway;
    this.stepping = true;
    o.h = Math.atan2(out.x - look.x, -(out.z - look.z));
  }

  /**
   * A step out, once the door is open: their body comes back as they're through, so they wait in the doorway while you,
   * a walker or a car stand on its spot. True on the step they're out.
   */
  stepOut(dt: number): boolean {
    const o = this.who,
      through = dt / this.timing.throughS;
    if (o.door < 1) return false; // waiting for the door to swing open
    if (o.indoors - through <= 0 && this.doorTaken()) return false;
    o.indoors = Math.max(0, o.indoors - through);
    if (o.indoors > 0) return false;
    this.stepping = false;
    return true;
  }

  /** Puts them in, the door shut behind them, or out where they stand, the door shut: for one far from anyone, whose walk isn't run. */
  settle(indoors: boolean) {
    this.who.indoors = indoors ? 1 : 0;
    this.who.door = 0;
    this.stepping = false;
  }

  // their step from (ox, oz) took them into someone, as each is collided: you on foot at WALL_R_M, as loop.ts does; the
  // villagers, the cats and Bulten at theirs; a car as drive() pushes it (its capsule, pushBodyOut) and as the Rapier car is
  // (a box as long and wide as it, rapier-drive.ts). A step away is never stopped, so one who walked or parked into them
  // doesn't hold them fast
  private walksInto(ox: number, oz: number) {
    const { who: o, around: g } = this,
      { r } = this.gait;
    if (!g.riding && stepsInto(o, ox, oz, g.you, r + WALL_R_M)) return true;
    for (const w of g.walkers) for (const p of w.list) if (stepsInto(o, ox, oz, p, r + w.r)) return true;
    for (const c of g.cars) {
      const reach = bodyReach(c) + bodyRadius(c) + r; // the box's corners too
      if (Math.abs(o.x - c.x) > reach || Math.abs(o.z - c.z) > reach) continue;
      const gap = gapToCar(c, o.x, o.z);
      if (gap < r && gap < gapToCar(c, ox, oz)) return true;
    }
    return false;
  }

  // someone stands where their body would come back, on the door's spot: you on foot, a walker or a car, at the radii
  // walksInto collides them at
  private doorTaken() {
    const { who: o, around: g } = this,
      { r } = this.gait;
    if (!g.riding && Math.hypot(o.x - g.you.x, o.z - g.you.z) < r + WALL_R_M) return true;
    for (const w of g.walkers) for (const p of w.list) if (Math.hypot(o.x - p.x, o.z - p.z) < r + w.r) return true;
    for (const c of g.cars) {
      const reach = bodyReach(c) + bodyRadius(c) + r;
      if (Math.abs(o.x - c.x) > reach || Math.abs(o.z - c.z) > reach) continue;
      if (gapToCar(c, o.x, o.z) < r) return true;
    }
    return false;
  }
}

const _on = { x: 0, z: 0 };
// w's step from (ox, oz) took their body into p's, `apart` m between their middles, and deeper than it was
function stepsInto(w: Point, ox: number, oz: number, p: Point, apart: number) {
  const d = Math.hypot(w.x - p.x, w.z - p.z);
  return d < apart && d < Math.hypot(ox - p.x, oz - p.z);
}
// how far (x, z) is from car c's body, the nearer of its capsule and its box (m); 0 inside the box
function gapToCar(c: CarBody, x: number, z: number) {
  nearestOnSpine(c, x, z, _on);
  const fx = Math.sin(c.h),
    fz = -Math.cos(c.h),
    dx = x - c.x,
    dz = z - c.z,
    along = Math.max(0, Math.abs(dx * fx + dz * fz) - c.T.lengthM / 2),
    across = Math.max(0, Math.abs(dz * fx - dx * fz) - c.T.widthM / 2);
  return Math.min(Math.hypot(x - _on.x, z - _on.z) - bodyRadius(c), Math.hypot(along, across));
}
