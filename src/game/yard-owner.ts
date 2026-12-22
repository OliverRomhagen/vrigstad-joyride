// Plåt-Pelle working his yard (#449): he walks between his post by the ring, the scrap heaps and the wrecks, throws plåt onto a
// heap now and then, and stops to say a line to you. When your car stands on the ring, or you have stars, or the yard has
// closed, he goes back to his post and stays there, facing you: the sale and the closing-time lines come from there, as
// before. Plain data and rules: render/skroten.ts draws him.
//
// His rules are written in the shape docs/plans/npc-behaviour.md proposes for every NPC, as Bulten's are (yard-dog.ts): a mode
// from an `as const` map, how long he has been in it and a countdown of its own. When the shared brain (#1118) is built,
// these modes become his table on it.
import type { Rnd } from '#world/random';
import { type Heap, OWNER_UV, yardToWorld } from './skroten-yard';
import { faceTowards, type Gait, stepTowards, type Walker, type YardGround } from './yard-walk';

export const OwnerMode = {
  /** standing at a spot, looking about, or at you if you're near */
  IDLE: 'idle',
  WALK: 'walk',
  /** at a heap, throwing plåt onto it: render/skroten.ts times each throw by `modeS` */
  WORK: 'work',
  /** at his post, facing you: your car on the ring, your stars, or closing time */
  SERVE: 'serve',
} as const;
export type OwnerMode = (typeof OwnerMode)[keyof typeof OwnerMode];

const WALK_MS = 1, // a heavy man's plod about his yard (m/s)
  HURRY_MS = 1.6; // back to his post for a customer: a brisk walk, never a run (m/s)
const GAIT: Gait = { r: 0.35, turnRadS: 4 }; // he turns slowly, about in under a second
const IDLE_S = 3, // stands at a spot this long,
  IDLE_SPREAD_S = 5; // and up to this much more (s)
const WORK_S = 5, // works at a heap this long,
  WORK_SPREAD_S = 4; // and up to this much more (s)
const ARRIVE_M = 0.3; // close enough to a spot to call it reached (m)
const STUCK_MS = 0.15, // walking slower than this (m/s): something is in his way, such as a fence he slides along (cars aren't),
  STUCK_S = 2; // and for this long, he gives up on that spot (s)
const LINGER_S = 10; // once the customer is gone, he stays at his post this long before going back to work (s)
const LISTEN_S = 6; // you spoke to him: he stops where he is and faces you this long, then goes back to work (s)
const WATCH_M = 14; // he turns to watch you, on foot, from this close, between jobs (m)
const CHAT_M = 8, // from this close he has a word with you, between jobs (m),
  CHAT_GAP_S = 40; // at most this often (s)
// Heaps he works at: those within this of the yard's middle (m). The one behind the workshop is too far from his post.
const HEAP_REACH_M = 32,
  HEAP_STAND_M = 0.8; // he stands this far off a heap's edge (m)
// A heap is laid out as two squares of 1.6 r, one turned 45° (skroten-yard.ts): its corners reach out 1.13 r.
const HEAP_CORNER_PER_R = 1.6 / Math.SQRT2;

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
const POST = 0; // his spot by the ring, first in the list

/** Plåt-Pelle as plain data: where he is and which way he faces (as Bulten's), and what he is doing. */
export interface Owner extends Walker {
  mode: OwnerMode;
  /** seconds in this mode */
  modeS: number;
}

export interface YardOwnerDeps extends YardGround {
  rnd: Rnd; // his own stream (AGENTS.md, rule 5)
  heaps: readonly Heap[]; // the yard's scrap heaps, in its frame
  readonly you: Point; // where you are: on foot, or the car you drive
  readonly inCar: boolean;
  readonly stars: number;
  readonly isOpen: boolean; // inside Skroten's hours
  readonly carOnRing: boolean; // the car you drive stands on the ring
  readonly canSpeak: boolean; // no other line is showing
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

  constructor(g: YardOwnerDeps) {
    this.g = g;
    const at = (u: number, v: number) => yardToWorld(u, v),
      middle = at(MIDDLE_UV.u, MIDDLE_UV.v),
      road = at(OWNER_UV.u, 0);
    this.middle = middle;
    this.spots = [
      { ...at(OWNER_UV.u, OWNER_UV.v), look: road, work: false },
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
    };
    this.waitS = IDLE_S;
  }

  /** You spoke to him (E): he stops walking or working, and turns to you for a moment. At his post for a customer, he
   * is facing you already. */
  listen() {
    if (this.owner.mode === OwnerMode.SERVE) return;
    this.become(OwnerMode.IDLE, LISTEN_S);
    this.listening = true;
    this.chatS = CHAT_GAP_S; // you have his line already: no second one of his own on top of it
  }

  private get atPost() {
    const post = this.spots[POST];
    return Math.hypot(this.owner.x - post.x, this.owner.z - post.z) < ARRIVE_M;
  }

  /** Someone needs him at his post: your car on the ring, your stars, or closing time. */
  private get needed() {
    const { g } = this;
    return g.carOnRing || g.stars > 0 || !g.isOpen;
  }

  update(dt: number) {
    const { owner: o, g } = this;
    o.modeS += dt;
    this.chatS = Math.max(0, this.chatS - dt);
    o.speed = 0;
    this.waitS -= dt;
    if (this.needed) {
      this.freeS = 0;
      if (this.spot !== POST) this.walkTo(POST);
    } else this.freeS += dt;
    const spot = this.spots[this.spot];
    switch (o.mode) {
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

  // any spot but the one he stands at
  private nextSpot() {
    const n = this.spots.length,
      pick = 1 + Math.floor(this.g.rnd() * (n - 1));
    return (this.spot + pick) % n;
  }

  private walkTo(spot: number) {
    this.listening = false;
    this.spot = spot;
    this.viaMiddle = true;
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
    stepTowards(o, this.g, GAIT, to.x, to.z, this.needed ? HURRY_MS : WALK_MS, dt, left);
    this.stuckS = o.speed < STUCK_MS ? this.stuckS + dt : 0;
    // something stands in his way: on to the spot from here if it was the middle, else he gives this spot up
    if (this.stuckS > STUCK_S) {
      this.stuckS = 0;
      if (this.viaMiddle) this.viaMiddle = false;
      else this.become(OwnerMode.IDLE, IDLE_S);
    }
  }

  private arrive() {
    const spot = this.spots[this.spot];
    if (this.spot === POST && this.needed) this.become(OwnerMode.SERVE, 0);
    else if (spot.work) this.become(OwnerMode.WORK, WORK_S + this.g.rnd() * WORK_SPREAD_S);
    else this.become(OwnerMode.IDLE, IDLE_S + this.g.rnd() * IDLE_SPREAD_S);
  }

  private become(mode: OwnerMode, waitS: number) {
    this.owner.mode = mode;
    this.owner.modeS = 0;
    this.waitS = waitS;
  }
}
