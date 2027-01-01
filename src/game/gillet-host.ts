// Galne Gunnar's day (#2677): he keeps the range's pavilion as the arena's gateway (sim/gateways.ts) through the guild's
// hours, and lives in the club's falu-red cottage behind it. At closing he walks out through the pavilion's doorway, round
// its back corner and over to the cottage, whose door swings open for him and shuts behind him; at opening he comes out
// and walks back to his spot. Away from it, his E and his ring are gone (gateways.ts asks hostIn). His walk, his door and
// his step through it are home-walk.ts's, as Plåt-Pelle's are. No rolls: what he does follows the clock alone.
//
// His rules are written in the shape docs/plans/npc-behaviour.md proposes for every NPC, as Pelle's are: a mode from an
// `as const` map, how long he has been in it and a countdown of its own.
import { wrap } from '#world/math';
import {
  ARRIVE_M,
  type Bystanders,
  type Doorway,
  HomeWalk,
  HUT_DOOR,
  Leg,
  OnStuck,
  type Resident,
  STUCK_MS,
} from './home-walk';
import { WALL_R_M } from './player';
import { arenaSite, GATEWAY_REACH_M, hostSpot } from './sim/gateways';
import { CLUBHOUSE, PAVILION, rangeAt } from './sim/shooting-range';
import { faceTowards, type Gait, turnTowards } from './yard-walk';

type Point = { x: number; z: number };

export const GilletHostMode = {
  /** at his spot in the pavilion, the gateway's host: looking at the doorway, or at you if you're near */
  POST: 'post',
  /** on his way home to the cottage, or back to his spot */
  WALK: 'walk',
  /** in the cottage, or stepping through its door: `indoors` says how far */
  INSIDE: 'inside',
  /** someone stood in his way: he faces them a moment, then walks on */
  WAIT: 'wait',
} as const;
export type GilletHostMode = (typeof GilletHostMode)[keyof typeof GilletHostMode];

/** Galne Gunnar as plain data: where he is, which way he faces, what he is doing, and how far in his cottage he is. */
export interface GilletHostState extends Resident {
  mode: GilletHostMode;
  /** seconds in this mode */
  modeS: number;
}

export interface GilletHostDeps extends Bystanders {
  /** pushes o out of walls; true when it hit one */
  collide(o: Point, r: number): boolean;
  /** inside the guild's hours (GILLET_HOURS) */
  readonly isOpen: boolean;
}

/** his walk: a man on parade, unhurried (m/s). render/gunnar.ts paces his stride by it */
export const GILLET_WALK_MS = 1.1;
// he turns as Pelle does; slim, his body is a little narrower than Pelle's
const GAIT: Gait = { r: 0.3, turnRadS: 4 };
/** how wide his body is to you and the cars, as a circle (m) */
export const GILLET_HOST_R_M = GAIT.r;
const WATCH_M = 6, // at his spot, he turns to you, on foot, from this close (m)
  WAIT_S = 2, // stopped by someone in his way, he waits this long before walking on (s)
  WAIT_WATCH_M = 8, // waiting, he faces you if it's you in his way, from this close; else on along his way (m)
  BLOCKED_S = 20, // blocked this long on one trip, or in the cottage's doorway, he is put where the trip ends (s),
  UNSEEN_M = 40, // but only while you are further off than this, on foot or in a car, so he never jumps where you see it (m)
  FACED_RAD = 0.05, // turned this near the cottage's door, he steps through it (rad)
  // he wakes, his walk run, within WAKE_M of you, and sleeps, where the clock says he is, past SLEEP_M: apart, so
  // standing about one distance doesn't flick him between the two
  WAKE_M = 150,
  SLEEP_M = 160;
// his way between the pavilion and the cottage (the range's frame, m): out of the pavilion's side doorway, a step clear
// of its wall, round its back corner, then straight to the cottage's door on its left-hand gable
const OUT_OF_DOOR_M = 0.8, // clear of the side wall, out of the doorway
  ROUND_CORNER_M = 1.25, // past the back wall, round its corner
  DOOR_OUT_M = 0.4, // where he stands at the cottage's door: on its step, clear of the wall
  DOOR_LOOK_M = 1; // the point inside the door he faces to go in

const PAVILION_SIDE = PAVILION.acrossM + PAVILION.widthM / 2, // the side wall with the doorway
  DOORWAY_DOWN = PAVILION.downM + (PAVILION.doorFromM + PAVILION.doorToM) / 2, // the doorway's middle
  COTTAGE_GABLE = CLUBHOUSE.acrossM + CLUBHOUSE.widthM / 2; // the gable with the door, centred on it

/** The cottage's door as he meets it: the spot on its step, and inside (world, m). render/gunnar.ts steps him in from there. */
export const GILLET_DOORWAY: Doorway = {
  out: rangeAt(COTTAGE_GABLE + DOOR_OUT_M, CLUBHOUSE.downM),
  look: rangeAt(COTTAGE_GABLE - DOOR_LOOK_M, CLUBHOUSE.downM),
};
const THROUGH_DOORWAY = rangeAt(PAVILION_SIDE + OUT_OF_DOOR_M, DOORWAY_DOWN),
  ROUND_CORNER = rangeAt(PAVILION_SIDE + OUT_OF_DOOR_M, PAVILION.downM - PAVILION.depthM / 2 - ROUND_CORNER_M);
/** where he stands as the arena's host, facing the way the gateway does (world, m, rad) */
const ARENA = arenaSite(),
  POST = hostSpot(ARENA),
  // with you on his spot, or anywhere in its ring, which reaches GATEWAY_REACH_M past the ring's middle, he takes up his
  // post where you stop him, a body's width from you (m), and goes back onto the spot itself once you've left it
  TAKE_POST_M = GATEWAY_REACH_M + Math.hypot(ARENA.x - POST.x, ARENA.z - POST.z) + GAIT.r + WALL_R_M;
// his two routes, one the other reversed, so a turn back halfway walks back the way he came. Every waypoint holds
// (OnStuck.HOLD): skipping the doorway or the corner, either way, would cut through the pavilion's back corner; a trip
// blocked too long ends by BLOCKED_S instead
const HOME_ROUTE: readonly Point[] = [THROUGH_DOORWAY, ROUND_CORNER, GILLET_DOORWAY.out],
  POST_ROUTE: readonly Point[] = [ROUND_CORNER, THROUGH_DOORWAY, POST],
  TO_SPOT: readonly Point[] = [POST]; // from beside his spot, where he took his post, back onto it

/** Galne Gunnar's rules: his post in the pavilion through the day, his cottage through the night, and the walk between. */
export class GilletHost {
  readonly host: GilletHostState;
  private readonly g: GilletHostDeps;
  private readonly home: HomeWalk<GilletHostState>;
  private homeward = false; // the walk he's on goes home, not to his post
  private ontoSpot = false; // the walk he's on is the step from beside his spot back onto it
  private waitS = 0; // the mode's own countdown (s)
  private blockedS = 0; // how long this trip, or his step out of the cottage, has been held up (s)
  private asleep = false; // far from you: his walk isn't run
  private placed = false; // put where the clock says, on his first step: built before the hour is known for certain

  constructor(g: GilletHostDeps) {
    this.g = g;
    this.host = { x: POST.x, z: POST.z, h: POST.h, speed: 0, mode: GilletHostMode.POST, modeS: 0, indoors: 0, door: 0 };
    this.home = new HomeWalk(
      this.host,
      GAIT,
      GILLET_DOORWAY,
      HUT_DOOR,
      { inYard: () => true, collide: (o, r) => g.collide(o, r) },
      g,
      OnStuck.HOLD,
    );
    // where the clock says already for the scene behind the start menu, which is drawn before his first step
    this.settle();
  }

  /** At his post as the gateway's host, or stepping onto it from beside it: E on him and his ring are there only then. */
  get atPost() {
    const o = this.host;
    return (
      o.mode === GilletHostMode.POST ||
      (o.mode === GilletHostMode.WALK && this.home.target === POST && this.fromPost() < TAKE_POST_M)
    );
  }

  /** Where his body stands, or null while he is in the cottage or stepping through its door. */
  get body(): GilletHostState | null {
    return this.home.body;
  }

  /** Pushes the circle `o` (radius r, m) out of his body: main.ts adds him to the buildings as a barrier. True on contact. */
  collide(o: Point, r: number): boolean {
    return this.home.collide(o, r);
  }

  update(dt: number) {
    const { host: o, g } = this;
    o.modeS += dt;
    o.speed = 0;
    this.waitS -= dt;
    // where the clock says from the first step, near you too: a page that starts by the range at night finds him in
    // the cottage, rather than built at his post and walking out of the pavilion in front of you. A `time` line run at
    // Start (?cmd=, ?mode=) has set the hour by then
    if (!this.placed) {
      this.placed = true;
      this.settle();
    }
    const fromYou = Math.hypot(g.you.x - o.x, g.you.z - o.z);
    this.asleep = fromYou > (this.asleep ? WAKE_M : SLEEP_M);
    if (this.asleep) {
      this.settle();
      return;
    }
    // the hours turned while he was on his way: back the way he came, from where he is on it
    if ((o.mode === GilletHostMode.WALK || o.mode === GilletHostMode.WAIT) && this.homeward === g.isOpen)
      this.setOff(!this.homeward, this.ontoSpot ? 0 : HOME_ROUTE.length - 1 - this.home.waypoint);
    // his door, from what he was doing before this step
    this.home.swing(dt, o.mode === GilletHostMode.INSIDE, o.mode === GilletHostMode.WALK);
    switch (o.mode) {
      case GilletHostMode.POST:
        faceTowards(o, GAIT, this.watching() ? g.you : THROUGH_DOORWAY, dt);
        if (!g.isOpen) this.setOff(true, 0);
        // he took his post beside his spot, you on it: back onto it once you're off
        else if (
          this.fromPost() > ARRIVE_M &&
          (g.riding || Math.hypot(g.you.x - POST.x, g.you.z - POST.z) > TAKE_POST_M)
        )
          this.setOffTo(TO_SPOT);
        break;
      case GilletHostMode.WALK: {
        const leg = this.home.walk(dt, GILLET_WALK_MS);
        if (o.speed < STUCK_MS) this.blockedS += dt;
        if (leg === Leg.ARRIVED) this.arrive();
        else if (leg === Leg.STUCK) {
          // you stand on his spot: he takes it up where he is, in its ring, beside you
          if (this.home.target === POST && this.fromPost() < TAKE_POST_M) this.become(GilletHostMode.POST);
          else this.become(GilletHostMode.WAIT, WAIT_S);
        }
        break;
      }
      case GilletHostMode.WAIT:
        this.blockedS += dt;
        faceTowards(o, GAIT, !g.riding && fromYou < WAIT_WATCH_M ? g.you : this.home.target, dt);
        if (this.waitS <= 0) this.become(GilletHostMode.WALK); // on to the same waypoint: he never gives the trip up
        break;
      case GilletHostMode.INSIDE:
        if (this.home.leaving) {
          if (o.door >= 1) this.blockedS += dt;
          if (this.home.stepOut(dt)) this.setOff(false, 0);
        } else if (o.indoors > 0 || this.facingDoor(dt)) {
          this.home.stepIn(dt);
          if (g.isOpen) this.leave();
        } else if (g.isOpen) this.setOff(false, 0); // it opened again before he was in
        break;
    }
    // held up too long, by a car parked on his way or someone at his door: put where the trip ends. Not while you're
    // near, on foot or in the car that may be what holds him up, nor near where the trip ends: he would vanish or appear
    // in plain view, so he waits on instead
    const end = this.tripEnd();
    if (Math.min(fromYou, Math.hypot(g.you.x - end.x, g.you.z - end.z)) < UNSEEN_M) this.blockedS = 0;
    else if (this.blockedS > BLOCKED_S) this.settle(true);
  }

  private fromPost() {
    return Math.hypot(POST.x - this.host.x, POST.z - this.host.z);
  }

  private watching() {
    const { g, host: o } = this;
    return !g.riding && Math.hypot(g.you.x - o.x, g.you.z - o.z) < WATCH_M;
  }

  // turns him towards the cottage's door, a step at a time; true once he faces it, to step through
  private facingDoor(dt: number) {
    const o = this.host,
      { look } = GILLET_DOORWAY,
      want = Math.atan2(look.x - o.x, -(look.z - o.z));
    if (Math.abs(wrap(want - o.h)) <= FACED_RAD) return true;
    turnTowards(o, GAIT, want, dt);
    return false;
  }

  // out again once it opens, turned about inside to face the grounds
  private leave() {
    this.home.leave();
    this.blockedS = 0;
  }

  private setOff(homeward: boolean, from: number) {
    this.homeward = homeward;
    this.ontoSpot = false;
    this.home.follow(homeward ? HOME_ROUTE : POST_ROUTE, homeward, from);
    this.blockedS = 0;
    this.become(GilletHostMode.WALK);
  }

  private setOffTo(route: readonly Point[]) {
    this.homeward = false;
    this.ontoSpot = true;
    this.home.follow(route, false);
    this.blockedS = 0;
    this.become(GilletHostMode.WALK);
  }

  // at the trip's end: home, the door to step through, which he turns to first; else his post
  private arrive() {
    if (this.homeward) this.become(GilletHostMode.INSIDE);
    else this.become(GilletHostMode.POST);
  }

  // where the clock says he is: on his spot, or in the cottage with its door shut. Far from you, nobody sees him get there;
  // `held`, he was held up too long on his way, and is put there all the same
  private settle(held = false) {
    const { host: o, g } = this,
      settled = g.isOpen
        ? o.mode === GilletHostMode.POST && this.fromPost() <= ARRIVE_M
        : o.mode === GilletHostMode.INSIDE && !this.home.leaving && o.indoors >= 1 && o.door === 0;
    this.blockedS = 0;
    if (settled && !held) return;
    const p = this.tripEnd();
    o.x = p.x;
    o.z = p.z;
    this.home.settle(!g.isOpen);
    if (g.isOpen) {
      o.h = POST.h;
      this.become(GilletHostMode.POST);
    } else {
      this.home.faceDoor();
      this.become(GilletHostMode.INSIDE);
    }
  }

  // where the clock sends him: his post while the club is open, the cottage step while it's shut
  private tripEnd(): Point {
    return this.g.isOpen ? POST : GILLET_DOORWAY.out;
  }

  private become(mode: GilletHostMode, waitS = 0) {
    this.host.mode = mode;
    this.host.modeS = 0;
    this.waitS = waitS;
  }
}
