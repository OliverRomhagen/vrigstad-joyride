// Plåt-Pelle working his yard (#449): he walks between his post by the ring, the scrap heaps and the wrecks, throws plåt onto a
// heap now and then, and stops to say a line to you. When your car stands on the ring, or you have stars, or you're still in
// the yard after closing, he goes back to his post and stays there, facing you: the sale and the closing-time lines come
// from there, as before. When nobody has been about for a while, he goes into his hut and comes out with a cup of coffee;
// once the yard has closed and you're gone, he goes in for the night, as he lives there. Plain data and rules:
// render/skroten.ts draws him.
//
// His rules are written in the shape docs/plans/npc-behaviour.md proposes for every NPC, as Bulten's are (yard-dog.ts): a mode
// from an `as const` map, how long he has been in it and a countdown of its own. When the shared brain (#1118) is built,
// these modes become his table on it.
import type { Rnd } from '#world/random';
import { WALL_R_M } from './player';
import { bodyRadius, bodyReach, type CarBody, nearestOnSpine } from './sim/car-body';
import { HEAP_SIDE_PER_R, type Heap, HUT, OWNER_UV, yardToWorld } from './skroten-yard';
import { faceTowards, type Gait, stepTowards, type Walker, type YardGround } from './yard-walk';

export const OwnerMode = {
  /** standing at a spot, looking about, or at you if you're near */
  IDLE: 'idle',
  WALK: 'walk',
  /** at a heap, throwing plåt onto it: render/skroten.ts times each throw by `modeS` */
  WORK: 'work',
  /** at his post, facing you: your car on the ring, your stars, or you in the yard after closing */
  SERVE: 'serve',
  /** in his hut, or stepping through its door: `indoors` says how far */
  INSIDE: 'inside',
} as const;
export type OwnerMode = (typeof OwnerMode)[keyof typeof OwnerMode];

const WALK_MS = 1, // a heavy man's plod about his yard (m/s)
  HURRY_MS = 1.6; // back to his post for a customer: a brisk walk, never a run (m/s)
// he turns slowly, about in under a second. His body is as wide as his gait, as the box he stood as was (0.7 m)
const GAIT: Gait = { r: 0.35, turnRadS: 4 };
/** how wide his body is to you and the cars, as a circle (m) */
export const OWNER_R_M = GAIT.r;
const IDLE_S = 3, // stands at a spot this long,
  IDLE_SPREAD_S = 5; // and up to this much more (s)
const WORK_S = 5, // works at a heap this long,
  WORK_SPREAD_S = 4; // and up to this much more (s)
const ARRIVE_M = 0.3; // close enough to a spot to call it reached (m)
const STUCK_MS = 0.15, // walking slower than this (m/s): something is in his way, such as a fence he slides along, you or a car,
  STUCK_S = 2; // and for this long, he gives up on that spot (s)
const LINGER_S = 10; // once the customer is gone, he stays at his post this long before going back to work (s)
const LISTEN_S = 6; // you spoke to him: he stops where he is and faces you this long, then goes back to work (s)
// a break: once nobody has been about for this long (s), you, a villager or a car going by, he goes in for a coffee
const QUIET_S = 45,
  AROUND_M = 12, // about: in the yard, or this close to its gate (m)
  AROUND_EVERY_S = 0.5, // he looks round this often (s)
  MOVING_MS = 0.5; // a car going faster than this is going by; slower, it is parked (m/s)
const BREW_S = 20, // he is in this long making it,
  BREW_SPREAD_S = 20, // and up to this much more (s)
  POUR_S = 8, // called out sooner than this, he comes without a cup (s)
  COFFEE_S = 60, // the cup lasts him this long,
  COFFEE_SPREAD_S = 30, // and up to this much more (s)
  PUT_AWAY_S = 3, // in again this long to leave the empty cup (s)
  CUP_STAND_S = 10; // with a cup he stands about longer at a spot, to drink it, and up to IDLE_SPREAD_S more (s)
const THROUGH_S = 1.2; // he takes this long to step through his hut's door (s)
// His door opens out, towards the yard: it swings open as he walks up to it, and he steps through once it is open; it
// shuts behind him once he's in, or once he's walked clear of it
const DOOR_SWING_S = 0.5, // to swing open or shut (s)
  DOOR_OPEN_M = 2.5, // he opens it from this far out, on his way to it (m),
  DOOR_CLEAR_M = 1.2; // and it stays open while he's this close to it (m): its swing would hit him
const DOOR_OUT_M = 0.5; // he stands this far out from his hut's door, clear of its wall (m)
const DIRECT_M = 6; // a walk shorter than this goes straight, not through the middle of the yard (m)
const WATCH_M = 14; // he turns to watch you, on foot, from this close, between jobs (m)
const CHAT_M = 8, // from this close he has a word with you, between jobs (m),
  CHAT_GAP_S = 40; // at most this often (s)
// Heaps he works at: those within this of the yard's middle (m). The one behind the workshop is too far from his post.
const HEAP_REACH_M = 32,
  HEAP_STAND_M = 0.8; // he stands this far off a heap's edge (m)
// A heap's turned square (skroten-yard.ts) reaches out to its corners: 1.13 r.
const HEAP_CORNER_PER_R = HEAP_SIDE_PER_R / Math.SQRT2;

/**
 * He goes from spot to spot through the middle of the yard, an open patch between his post, the heaps and the rows of cars, so
 * a straight walk never cuts through a row of wrecks or the cars for sale (yard frame, m).
 */
const MIDDLE_UV = { u: -4, v: 15 } as const;
/** The end of the front row of wrecks (skroten-yard.ts's WRECK_ROWS), where he stands looking them over: where, and what at. */
const WRECKS_UV = { u: -4.5, v: 22, lookU: -9, lookV: 22 } as const;

type Point = { x: number; z: number };
/** A spot in the yard he walks to, in world metres, and what he faces there. */
interface Spot extends Point {
  look: Point;
  work: boolean;
}
const POST = 0, // his spot by the ring, first in the list,
  DOOR = 1; // then his hut's door, where he goes in and comes out

/** Why he went into his hut. */
const Visit = {
  COFFEE: 0, // to make a cup, and out with it
  CUP_BACK: 1, // to leave the empty cup
  NIGHT: 2, // for the night, out again when it opens
} as const;
type Visit = (typeof Visit)[keyof typeof Visit];

/** Where he stands at his hut's door, in the yard's frame, and the door he faces there: on the hut's end towards the ring
 * (render/skroten.ts draws the door there). */
export const HUT_DOOR_UV = {
  u: HUT.u + HUT.w / 2 + DOOR_OUT_M,
  v: HUT.v + 0.3,
  lookU: HUT.u,
  lookV: HUT.v + 0.3,
} as const;

/** Plåt-Pelle as plain data: where he is and which way he faces (as Bulten's), and what he is doing. */
export interface Owner extends Walker {
  mode: OwnerMode;
  /** seconds in this mode */
  modeS: number;
  /** he holds a cup of coffee */
  cup: boolean;
  /** 0 out in the yard, 1 in his hut, between in its door: from the spot at the door, through it */
  indoors: number;
  /** how far his hut's door is open, 0 shut to 1 */
  door: number;
}

export interface YardOwnerDeps extends YardGround {
  rnd: Rnd; // his own stream (AGENTS.md, rule 5)
  heaps: readonly Heap[]; // the yard's scrap heaps, in its frame
  readonly you: Point; // where you are: on foot, or what you ride
  readonly riding: boolean;
  readonly stars: number;
  readonly isOpen: boolean; // inside Skroten's hours
  readonly carOnRing: boolean; // the car you drive stands on the ring
  readonly canSpeak: boolean; // no other line is showing
  readonly crowd: readonly Point[]; // the villagers on foot
  readonly cars: readonly (CarBody & { v: number })[]; // every car, and how fast it goes (m/s)
  // the villagers, the cats and Bulten, each list with the radius it collides with (m): he stops for them as for you, or he
  // would shove one into a fence
  readonly walkers: readonly { readonly list: readonly Point[]; readonly r: number }[];
  chat(): void; // he says his next line
}

/** Plåt-Pelle's rules: walking the yard, working, and coming to his post for you. */
export class YardOwner {
  readonly owner: Owner;
  private readonly g: YardOwnerDeps;
  private readonly spots: Spot[];
  private readonly middle: Point;
  private spot = POST; // where he is going, or stands
  private viaMiddle = false; // still on his way to the middle, before the spot
  private waitS = 0; // the mode's own countdown (s)
  private stuckS = 0;
  private freeS = 0; // how long nobody has needed him at his post (s)
  private chatS = 0; // until he may chat again (s)
  private listening = false; // stopped for you, facing you, until the countdown runs out
  private readonly gate: Point;
  private quietS = 0; // how long nobody has been about (s)
  private lookS = 0; // until he looks round again (s)
  private coffeeS = 0; // until his cup is empty (s)
  private visit: Visit = Visit.COFFEE; // why he is in his hut
  private leaving = false; // stepping out of his hut

  constructor(g: YardOwnerDeps) {
    this.g = g;
    const at = (u: number, v: number) => yardToWorld(u, v),
      middle = at(MIDDLE_UV.u, MIDDLE_UV.v),
      road = at(OWNER_UV.u, 0);
    this.middle = middle;
    this.gate = at(0, 0);
    this.spots = [
      { ...at(OWNER_UV.u, OWNER_UV.v), look: road, work: false },
      { ...at(HUT_DOOR_UV.u, HUT_DOOR_UV.v), look: at(HUT_DOOR_UV.lookU, HUT_DOOR_UV.lookV), work: false },
      { ...at(WRECKS_UV.u, WRECKS_UV.v), look: at(WRECKS_UV.lookU, WRECKS_UV.lookV), work: false },
    ];
    for (const h of g.heaps) {
      const du = MIDDLE_UV.u - h.u,
        dv = MIDDLE_UV.v - h.v,
        d = Math.hypot(du, dv);
      if (d > HEAP_REACH_M) continue;
      const off = h.r * HEAP_CORNER_PER_R + HEAP_STAND_M;
      this.spots.push({ ...at(h.u + (du / d) * off, h.v + (dv / d) * off), look: at(h.u, h.v), work: true });
    }
    const post = this.spots[POST];
    this.owner = {
      x: post.x,
      z: post.z,
      h: Math.atan2(post.look.x - post.x, -(post.look.z - post.z)),
      speed: 0,
      mode: OwnerMode.IDLE,
      modeS: 0,
      cup: false,
      indoors: 0,
      door: 0,
    };
    this.waitS = IDLE_S;
  }

  /** You spoke to him (E): he stops walking or working, and turns to you for a moment. At his post for a customer, he
   * is facing you already. */
  listen() {
    if (this.owner.mode === OwnerMode.SERVE || this.owner.mode === OwnerMode.INSIDE) return;
    this.become(OwnerMode.IDLE, LISTEN_S);
    this.listening = true;
    this.chatS = CHAT_GAP_S; // you have his line already: no second one of his own on top of it
  }

  /** Where his body stands in the yard, or null while he is in his hut or stepping through its door, out of the way. */
  get body(): Owner | null {
    return this.owner.indoors > 0 ? null : this.owner;
  }

  /** Pushes the circle `o` (radius r, m) out of his body, as Skroten's gate does: main.ts adds him to the buildings as a barrier.
   * True on contact. Never himself, whom his own walk collides. */
  collide(o: Point, r: number): boolean {
    const b = this.body;
    if (!b || o === b) return false;
    const dx = o.x - b.x,
      dz = o.z - b.z,
      apart = r + OWNER_R_M;
    if (Math.abs(dx) >= apart || Math.abs(dz) >= apart) return false;
    const d = Math.hypot(dx, dz);
    if (d >= apart) return false;
    // dead on his middle: out the way he faces
    const nx = d > 1e-6 ? dx / d : Math.sin(b.h),
      nz = d > 1e-6 ? dz / d : -Math.cos(b.h);
    o.x = b.x + nx * apart;
    o.z = b.z + nz * apart;
    return true;
  }

  private get atPost() {
    const post = this.spots[POST];
    return Math.hypot(this.owner.x - post.x, this.owner.z - post.z) < ARRIVE_M;
  }

  /** Someone needs him at his post: your car on the ring, your stars, or you in the yard after closing. */
  private get needed() {
    const { g } = this;
    return g.carOnRing || g.stars > 0 || (!g.isOpen && g.inYard(g.you.x, g.you.z));
  }

  // someone is in the yard or by its gate: you, a villager, or a car going by
  private someoneAround() {
    const { g } = this,
      near = (p: Point) => Math.hypot(p.x - this.gate.x, p.z - this.gate.z) < AROUND_M || g.inYard(p.x, p.z);
    if (near(g.you)) return true;
    for (const p of g.crowd) if (near(p)) return true;
    for (const c of g.cars) if (Math.abs(c.v) > MOVING_MS && near(c)) return true;
    return false;
  }

  update(dt: number) {
    const { owner: o, g } = this;
    o.modeS += dt;
    this.chatS = Math.max(0, this.chatS - dt);
    o.speed = 0;
    this.waitS -= dt;
    this.lookS -= dt;
    if (this.lookS <= 0) {
      this.lookS = AROUND_EVERY_S;
      if (this.someoneAround()) this.quietS = 0;
    }
    this.quietS += dt;
    if (o.cup) this.coffeeS -= dt;
    if (this.needed) {
      this.freeS = 0;
      if (this.spot !== POST && o.mode !== OwnerMode.INSIDE) this.walkTo(POST);
    } else this.freeS += dt;
    o.door = Math.min(1, Math.max(0, o.door + ((this.doorWanted() ? 1 : -1) * dt) / DOOR_SWING_S));
    const spot = this.spots[this.spot];
    switch (o.mode) {
      case OwnerMode.INSIDE:
        this.inside(dt);
        break;
      case OwnerMode.WALK:
        this.walk(dt);
        break;
      case OwnerMode.WORK:
        faceTowards(o, GAIT, spot.look, dt);
        if (this.waitS <= 0) this.become(OwnerMode.IDLE, IDLE_S);
        break;
      case OwnerMode.SERVE:
        faceTowards(o, GAIT, g.you, dt);
        if (this.freeS > LINGER_S) this.become(OwnerMode.IDLE, IDLE_S);
        break;
      default: {
        const near = !g.riding && Math.hypot(g.you.x - o.x, g.you.z - o.z) < WATCH_M;
        if (this.waitS <= 0) this.listening = false;
        faceTowards(o, GAIT, near || this.listening ? g.you : spot.look, dt);
        // needed, he serves only at his post: stopped on his way there (you spoke to him, or he was stuck), he sets off
        // again once he's done
        if (this.needed && this.atPost) this.become(OwnerMode.SERVE, 0);
        else if (this.needed) {
          if (this.waitS <= 0) this.walkTo(POST);
        } else if (near && this.chatS === 0 && g.canSpeak && Math.hypot(g.you.x - o.x, g.you.z - o.z) < CHAT_M) {
          g.chat();
          this.chatS = CHAT_GAP_S;
          this.waitS = Math.max(this.waitS, IDLE_S); // a word takes a moment
        } else if (this.waitS <= 0) this.walkTo(this.nextSpot());
      }
    }
  }

  // where he goes next, free: in for the night once it has closed, in with an empty cup, in for a coffee once it has been
  // quiet a while, else any spot but the one he stands at and his door
  private nextSpot() {
    const { g, owner: o } = this;
    if (!g.isOpen || (o.cup ? this.coffeeS <= 0 : this.quietS >= QUIET_S)) return DOOR;
    for (;;) {
      const pick = Math.floor(g.rnd() * this.spots.length);
      if (pick !== this.spot && pick !== DOOR) return pick;
    }
  }

  // his door is open while he's in it, about to step out, walking up to it, or close by it
  private doorWanted() {
    const { owner: o } = this;
    if (o.mode === OwnerMode.INSIDE) return this.leaving || o.indoors < 1;
    const door = this.spots[DOOR],
      d = Math.hypot(door.x - o.x, door.z - o.z);
    return d < DOOR_CLEAR_M || (o.mode === OwnerMode.WALK && this.spot === DOOR && !this.viaMiddle && d < DOOR_OPEN_M);
  }

  // in his hut: stepping in, staying, and out again when he's done or needed, through the door once it's open
  private inside(dt: number) {
    const { owner: o, g } = this,
      open = o.door >= 1;
    if (this.leaving) {
      if (!open) return; // waiting for his door to swing open
      // his body comes back as he's through, so he waits in the doorway while you, a walker or a car stand on its spot
      if (o.indoors - dt / THROUGH_S <= 0 && this.doorTaken()) return;
      o.indoors = Math.max(0, o.indoors - dt / THROUGH_S);
      if (o.indoors > 0) return;
      this.leaving = false;
      // over to his post, clear of the door, so it can shut behind him: he drinks his coffee there, watching the road
      if (this.needed) this.become(OwnerMode.IDLE, 0);
      else this.walkTo(POST);
      return;
    }
    if (open || o.indoors >= 1) o.indoors = Math.min(1, o.indoors + dt / THROUGH_S);
    if (o.indoors >= 1) o.cup = false; // left inside, once he's through the door with it
    const done = this.visit === Visit.NIGHT ? g.isOpen : this.waitS <= 0;
    if (!done && !this.needed) return;
    // out with a cup once one is poured: the night's first comes once it opens, and a customer after closing gets none.
    // Called back out before he's through the door, he keeps the cup he had, and the empty one sends him in again later
    if (o.indoors >= 1) {
      o.cup = this.visit === Visit.NIGHT ? g.isOpen : this.visit === Visit.COFFEE && o.modeS >= POUR_S;
      if (o.cup) this.coffeeS = COFFEE_S + g.rnd() * COFFEE_SPREAD_S;
    }
    this.quietS = 0;
    this.leaving = true;
    // turned about inside, to step out facing the yard
    const door = this.spots[DOOR];
    o.h = Math.atan2(door.x - door.look.x, -(door.z - door.look.z));
    if (this.needed) this.spot = POST;
  }

  private walkTo(spot: number) {
    const { owner: o } = this,
      to = this.spots[spot];
    this.listening = false;
    this.spot = spot;
    this.viaMiddle = Math.hypot(to.x - o.x, to.z - o.z) > DIRECT_M;
    this.stuckS = 0;
    this.become(OwnerMode.WALK, 0);
  }

  private walk(dt: number) {
    const { owner: o } = this,
      to = this.viaMiddle ? this.middle : this.spots[this.spot],
      left = Math.hypot(to.x - o.x, to.z - o.z);
    if (left < ARRIVE_M) {
      if (this.viaMiddle) this.viaMiddle = false;
      else this.arrive();
      return;
    }
    const ox = o.x,
      oz = o.z;
    stepTowards(o, this.g, GAIT, to.x, to.z, this.needed ? HURRY_MS : WALK_MS, dt, left);
    // you or a car in his way: he stands, as at a fence, rather than shove you into one, or a car off its spot
    if (this.walksInto(ox, oz)) {
      o.x = ox;
      o.z = oz;
      o.speed = 0;
    }
    this.stuckS = o.speed < STUCK_MS ? this.stuckS + dt : 0;
    // something stands in his way: on to the spot from here if it was the middle, else he gives this spot up
    if (this.stuckS > STUCK_S) {
      this.stuckS = 0;
      if (this.viaMiddle) this.viaMiddle = false;
      else this.become(OwnerMode.IDLE, IDLE_S);
    }
  }

  // his step from (ox, oz) took him into someone, as each is collided: you on foot at WALL_R_M, as loop.ts does; the
  // villagers, the cats and Bulten at theirs; a car as drive() pushes it (its capsule, pushBodyOut) and as the Rapier car is
  // (a box as long and wide as it, rapier-drive.ts). A step away is never stopped, so one who walked or parked into him
  // doesn't hold him fast
  private walksInto(ox: number, oz: number) {
    const { owner: o, g } = this;
    if (!g.riding && stepsInto(o, ox, oz, g.you, WALL_R_M)) return true;
    for (const w of g.walkers) for (const p of w.list) if (stepsInto(o, ox, oz, p, w.r)) return true;
    for (const c of g.cars) {
      const reach = bodyReach(c) + bodyRadius(c) + OWNER_R_M; // the box's corners too
      if (Math.abs(o.x - c.x) > reach || Math.abs(o.z - c.z) > reach) continue;
      const gap = gapToCar(c, o.x, o.z);
      if (gap < OWNER_R_M && gap < gapToCar(c, ox, oz)) return true;
    }
    return false;
  }

  // someone stands where his body would come back, on his door's spot: you on foot, a walker or a car, at the radii walksInto
  // collides them at
  private doorTaken() {
    const { owner: o, g } = this;
    if (!g.riding && Math.hypot(o.x - g.you.x, o.z - g.you.z) < OWNER_R_M + WALL_R_M) return true;
    for (const w of g.walkers)
      for (const p of w.list) if (Math.hypot(o.x - p.x, o.z - p.z) < OWNER_R_M + w.r) return true;
    for (const c of g.cars) {
      const reach = bodyReach(c) + bodyRadius(c) + OWNER_R_M;
      if (Math.abs(o.x - c.x) > reach || Math.abs(o.z - c.z) > reach) continue;
      if (gapToCar(c, o.x, o.z) < OWNER_R_M) return true;
    }
    return false;
  }

  private arrive() {
    const { owner: o, g } = this,
      spot = this.spots[this.spot];
    if (this.spot === POST && this.needed) this.become(OwnerMode.SERVE, 0);
    else if (this.spot === DOOR) {
      this.visit = !g.isOpen ? Visit.NIGHT : o.cup ? Visit.CUP_BACK : Visit.COFFEE;
      o.h = Math.atan2(spot.look.x - o.x, -(spot.look.z - o.z)); // squarely at the door, to step through it
      this.become(OwnerMode.INSIDE, this.visit === Visit.CUP_BACK ? PUT_AWAY_S : BREW_S + g.rnd() * BREW_SPREAD_S);
    } else if (spot.work && !o.cup)
      this.become(OwnerMode.WORK, WORK_S + g.rnd() * WORK_SPREAD_S); // a cup in his hand, he only stands about
    else this.become(OwnerMode.IDLE, (o.cup ? CUP_STAND_S : IDLE_S) + g.rnd() * IDLE_SPREAD_S);
  }

  private become(mode: OwnerMode, waitS: number) {
    this.owner.mode = mode;
    this.owner.modeS = 0;
    this.waitS = waitS;
  }
}

const _on = { x: 0, z: 0 };
// w's step from (ox, oz) took his body into p's, a circle of radius r, and deeper than it was
function stepsInto(w: Point, ox: number, oz: number, p: Point, r: number) {
  const apart = OWNER_R_M + r,
    d = Math.hypot(w.x - p.x, w.z - p.z);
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
