// Plåt-Pelle working his yard (#449): he walks between his post by the ring, the scrap heaps and the wrecks, throws plåt onto a
// heap now and then, and stops to say a line to you. When your car stands on the ring, or you have stars, or you're still in
// the yard after closing, he goes back to his post and stays there, facing you: the sale and the closing-time lines come
// from there, as before. When nobody has been about for a while, he goes into his hut and comes out with a cup of coffee;
// once the yard has closed and you're gone, he goes in for the night, as he lives there. Plain data and rules:
// render/skroten.ts draws him.
//
// His rules are written in the shape docs/plans/npc-behaviour.md proposes for every NPC, as Bulten's are (yard-dog.ts): a mode
// from an `as const` map, how long he has been in it and a countdown of its own. When the shared brain (#1118) is built,
// these modes become his table on it. His walk, his hut's door and his step through it are home-walk.ts's, which others
// who live behind a door share (#2677).
import type { Rnd } from '#world/random';
import { ARRIVE_M, type Bystanders, HomeWalk, HUT_DOOR, Leg, type Resident } from './home-walk';
import type { CarBody } from './sim/car-body';
import { HEAP_SIDE_PER_R, type Heap, HUT, OWNER_UV, yardToWorld } from './skroten-yard';
import { faceTowards, type Gait, type YardGround } from './yard-walk';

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
// His door opens out, towards the yard: it swings open as he walks up to it, and he steps through once it is open; it
// shuts behind him once he's in, or once he's walked clear of it (HUT_DOOR's timing)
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
export interface Owner extends Resident {
  mode: OwnerMode;
  /** seconds in this mode */
  modeS: number;
  /** he holds a cup of coffee */
  cup: boolean;
}

export interface YardOwnerDeps extends YardGround, Bystanders {
  rnd: Rnd; // his own stream (AGENTS.md, rule 5)
  heaps: readonly Heap[]; // the yard's scrap heaps, in its frame
  readonly you: Point; // where you are: on foot, or the car you drive
  readonly inCar: boolean;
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
  // each spot's two routes: through the middle of the yard, and straight there. Made once, so a walk allocates nothing
  private readonly routes: { via: readonly Point[]; direct: readonly Point[] }[];
  private readonly home: HomeWalk<Owner>;
  private spot = POST; // where he is going, or stands
  private waitS = 0; // the mode's own countdown (s)
  private freeS = 0; // how long nobody has needed him at his post (s)
  private chatS = 0; // until he may chat again (s)
  private listening = false; // stopped for you, facing you, until the countdown runs out
  private readonly gate: Point;
  private quietS = 0; // how long nobody has been about (s)
  private lookS = 0; // until he looks round again (s)
  private coffeeS = 0; // until his cup is empty (s)
  private visit: Visit = Visit.COFFEE; // why he is in his hut

  constructor(g: YardOwnerDeps) {
    this.g = g;
    const at = (u: number, v: number) => yardToWorld(u, v),
      middle = at(MIDDLE_UV.u, MIDDLE_UV.v),
      road = at(OWNER_UV.u, 0);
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
    this.routes = this.spots.map(s => ({ via: [middle, s], direct: [s] }));
    const door = this.spots[DOOR];
    this.home = new HomeWalk(this.owner, GAIT, { out: door, look: door.look }, HUT_DOOR, g, g);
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
    return this.home.body;
  }

  /** Pushes the circle `o` (radius r, m) out of his body, as Skroten's gate does: main.ts adds him to the buildings as a barrier.
   * True on contact. Never himself, whom his own walk collides. */
  collide(o: Point, r: number): boolean {
    return this.home.collide(o, r);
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
    // his door, from what he was doing before this step
    this.home.swing(dt, o.mode === OwnerMode.INSIDE, o.mode === OwnerMode.WALK && this.spot === DOOR);
    const spot = this.spots[this.spot];
    switch (o.mode) {
      case OwnerMode.INSIDE:
        this.inside(dt);
        break;
      case OwnerMode.WALK: {
        const leg = this.home.walk(dt, this.needed ? HURRY_MS : WALK_MS);
        if (leg === Leg.ARRIVED) this.arrive();
        else if (leg === Leg.STUCK) this.become(OwnerMode.IDLE, IDLE_S); // he gives this spot up
        break;
      }
      case OwnerMode.WORK:
        faceTowards(o, GAIT, spot.look, dt);
        if (this.waitS <= 0) this.become(OwnerMode.IDLE, IDLE_S);
        break;
      case OwnerMode.SERVE:
        faceTowards(o, GAIT, g.you, dt);
        if (this.freeS > LINGER_S) this.become(OwnerMode.IDLE, IDLE_S);
        break;
      default: {
        const near = !g.inCar && Math.hypot(g.you.x - o.x, g.you.z - o.z) < WATCH_M;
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

  // in his hut: stepping in, staying, and out again when he's done or needed, through the door once it's open
  private inside(dt: number) {
    const { owner: o, g } = this;
    if (this.home.leaving) {
      // he waits in his doorway while you, a walker or a car stand on its spot
      if (!this.home.stepOut(dt)) return;
      // over to his post, clear of the door, so it can shut behind him: he drinks his coffee there, watching the road
      if (this.needed) this.become(OwnerMode.IDLE, 0);
      else this.walkTo(POST);
      return;
    }
    if (this.home.stepIn(dt)) o.cup = false; // left inside, once he's through the door with it
    const done = this.visit === Visit.NIGHT ? g.isOpen : this.waitS <= 0;
    if (!done && !this.needed) return;
    // out with a cup once one is poured: the night's first comes once it opens, and a customer after closing gets none.
    // Called back out before he's through the door, he keeps the cup he had, and the empty one sends him in again later
    if (o.indoors >= 1) {
      o.cup = this.visit === Visit.NIGHT ? g.isOpen : this.visit === Visit.COFFEE && o.modeS >= POUR_S;
      if (o.cup) this.coffeeS = COFFEE_S + g.rnd() * COFFEE_SPREAD_S;
    }
    this.quietS = 0;
    this.home.leave(); // turned about inside, to step out facing the yard
    if (this.needed) this.spot = POST;
  }

  private walkTo(spot: number) {
    const { owner: o } = this,
      to = this.spots[spot],
      routes = this.routes[spot];
    this.listening = false;
    this.spot = spot;
    this.home.follow(Math.hypot(to.x - o.x, to.z - o.z) > DIRECT_M ? routes.via : routes.direct, spot === DOOR);
    this.become(OwnerMode.WALK, 0);
  }

  private arrive() {
    const { owner: o, g } = this,
      spot = this.spots[this.spot];
    if (this.spot === POST && this.needed) this.become(OwnerMode.SERVE, 0);
    else if (this.spot === DOOR) {
      this.visit = !g.isOpen ? Visit.NIGHT : o.cup ? Visit.CUP_BACK : Visit.COFFEE;
      this.home.faceDoor(); // squarely at the door, to step through it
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
