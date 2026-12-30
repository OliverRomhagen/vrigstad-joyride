// The wanted level and the police: stars, police cars that chase you, losing them, lying low and getting caught.
// Moved from src/game/main.ts (#177); main.ts passes in car spawning, removal and the driving model, the roads, the seeded rolls and what the HUD shows. No three.js or DOM here.
import { clamp, wrap } from '#world/math';
import type { RoadNetwork, Point as RoadPoint } from '#world/roads';
import { buildRoadGraph, nearestOnGraph, planRoute, type RoadGraph, RouteMode } from '#world/route';
import { DRIVING, NO_FLAT } from './cars';
import { command, int } from './command-args';
import type { Commands } from './commands';
import { RUN_OVER_MIN_MS, wrecked } from './health';
import { EVADE_DIST_M, EVADE_S } from './sim/evade';
import { RadioEvent, withRadio } from './sim/police-radio';
import { advanceOnRoute, offRouteDistM, routeLength, steerPoint } from './sim/police-route';
import { alertPoliceEyes, fillPoliceEye, newPoliceEyes, type PoliceEyes, stepPoliceEyes } from './sim/police-sight';
import { type ClearLine, type Noises, newEye, newSightTarget, SightPose } from './sim/senses';

/** The most stars you can have: each star sends one police car. */
export const MAX_STARS = 3;
const SPAWN_MIN_M = 200,
  SPAWN_MAX_M = 480,
  SPAWN_TRIES = 60; // a police car starts on a road this far from you (m); after this many misses, on the nearest road point tried past the ring, else the farthest inside it (ringMiss)
// past any distance in the 2.6 km world (m), so a point beyond the spawn ring always beats one inside it, which is closer to you
const INSIDE_RING_MISS_M = 1e5;
/** How badly a road point `d` m from you misses the spawn ring, smaller being better: one beyond it by how far past it is, so its car arrives sooner than one from across the map, and one inside it only after every point beyond, the farthest from you first. */
const ringMiss = (d: number) => (d >= SPAWN_MAX_M ? d - SPAWN_MAX_M : INSIDE_RING_MISS_M + SPAWN_MIN_M - d);

// stay EVADE_DIST_M from every police car for EVADE_S to lose them (sim/evade.ts); the stars show it after EVADE_SHOW_S
export { EVADE_DIST_M, EVADE_S };
export const EVADE_SHOW_S = 2;
const BUST_DIST_M = 7.5,
  BUST_SPEED_MS = 2.5,
  BUST_S = 1.6; // a police car this close for this long (s) gets you Gripen!, when you're this slow (m/s) or on foot (#676: running never gets you caught otherwise)
// chasing: full throttle when you're within FULL_ANGLE of straight ahead, stop next to you, back out after being stuck
const FULL_ANGLE = 1.1,
  TURN_THROTTLE = 0.45,
  STEER_GAIN = 2.2; // rad; throttle while turning towards you; steer per rad off course
const STOP_M = 9, // next to you: brakes inside this (m); a slow car facing you creeps on to PULL_UP_M
  PULL_UP_M = 7, // under BUST_DIST_M, so a car that arrives slowly doesn't stop just out of reach
  STUCK_MS = 0.8,
  STUCK_S = 1.1,
  REVERSE_S = 1.3,
  FOOT_MARGIN_MS = 0.5,
  FOOT_BRAKE_SLACK_M = 0.5; // stops this close (m); slower than this (m/s) for this long (s) counts as stuck; then reverses this long (s); on foot the car stays this far (m/s) under the run-over speed at contact, and brakes this much (m) earlier than it must
/** How far from a police car's origin it touches a person on foot head-on (m): `bodyReach` of the xc70-police (half its 4.905 m length plus its 0.035 m bull bar) and `PERSON_RADIUS_M` 0.4, rounded up. */
export const FOOT_REACH_M = 2.9;

// when the safehouse timer ends the police drive off, and a car is removed once it is this far from you (m) or has been leaving this long (s), e.g. stuck
const LEAVE_GONE_M = 260,
  LEAVE_MAX_S = 30;

/** Further than this from where it believes you are, a working police car drives the roads to you instead of straight at you; within it, it makes straight for you as before (the last stretch). */
export const ROAD_FOLLOW_M = 60;
const REPLAN_S = 1.5, // at most one re-plan per car per this many seconds
  REPLAN_MOVE_M = 25, // re-plan early if the aim moved at least this far since the plan (m)
  OFF_ROUTE_M = 18, // or if the car is at least this far off its planned line (m)
  ROAD_NEAR_M = 30, // off-road and no road this near: no route to take (m)
  LOOK_AHEAD_M = 12, // how far along the planned line the car steers (m)
  DETOUR_RATIO = 1.6, // road way this much longer than the straight line, with nothing solid between, is cut across
  DETOUR_DROP_RATIO = 1.4, // a car already cutting across keeps to it down to this ratio, so it doesn't flip at 1.6
  // a car that has left the road for the straight line stays straight until this far out, and one on the route holds it
  // until this far in; the band stops it flipping between the two each step
  ROAD_FOLLOW_BAND_M = 10;

/** A police car's road route to where it believes you are, and the throttle on re-planning it. */
interface ChasePlan {
  line: RoadPoint[]; // [from, ...road vertices, aim]; empty when there is no route to take
  toX: number; // the aim point this line was planned to
  toZ: number;
  cooldown: number; // seconds until the next re-plan is allowed
  seg: number; // index of the next unreached vertex on line
  onRoute: boolean; // last step steered along line (for the ROAD_FOLLOW_M hysteresis)
  cut: boolean; // the open-shortcut verdict, judged once per re-plan: the walk over the building grid is too dear per step
}

type Point = { x: number; z: number };
/** A police car, as the chase sees it. `rev` > 0 while it backs out, steering `revSteer`; `stuck` is how long it has been stuck (s); `dmg` is its damage (health.ts). */
export interface PoliceCar extends Point {
  h: number;
  vh: number; // its line of travel (Car.vh), which leaves h in a slide
  flat?: number; // a burst tyre (Car.flat): fotanglar or a shot put the car out of the chase
  v: number;
  rev: number;
  stuck: number;
  revSteer: number;
  dmg: number;
}

/** A police car out of the chase: wrecked, or on a burst tyre, which it pulls over for rather than limp after you. */
export const outOfChase = (c: Pick<PoliceCar, 'dmg' | 'flat'>) =>
  wrecked(c) || (c.flat !== undefined && c.flat !== NO_FLAT);

/**
 * What the police need to see you rather than know where you are (#1124; the lab `heist`, #1722). Without it they always
 * know where you are, as before.
 */
export interface WantedSight {
  /** how lit the ground at (x, z) is, 0 dark … 1 day (lightAt in light-at.ts) */
  lightAt(x: number, z: number): number;
  /** the clock's darkness (lightLevel's, 0 day … 1 full dark, never ?lights='s), for the police cars' headlights */
  readonly dark: number;
  /** the line-of-sight ray: required, so sight can't go through walls by leaving it out */
  clearLine: ClearLine;
  /** the step's noises, once something raises them */
  noises?: Pick<Noises, 'clearestHeard' | 'newestSerial'>;
  /** the road or terrain at (x, z) (m): what a police car's eye and you stand on */
  groundAt(x: number, z: number): number;
  /** how high above that ground you are (m): on a roof or in the air on foot, a car's jump when you drive */
  readonly targetLift: number;
}

// what a police car looks from and at, filled for each car each step
const _eye = newEye(),
  _target = newSightTarget();

/** What the wanted level reads from the rest of the game. The getter is read when used, so main.ts can declare it later. */
export interface WantedDeps {
  roads: Pick<RoadNetwork, 'lines' | 'driveable'>;
  rnd(): number; // the seeded stream: police rolls are part of gameplay
  pick<T>(a: readonly T[]): T; // a random element, from the same stream
  isClear(x: number, z: number): boolean; // no car stands where a new one at (x, z) would (Fleet.isClear)
  spawnCar(x: number, z: number, h: number): PoliceCar; // adds a police car to the world
  removeCar(c: PoliceCar): void;
  drive(c: PoliceCar, throttle: number, steer: number, brake: boolean, dt: number): void; // the shared driving model
  toast(msg: string): void;
  drawStars(): void; // the HUD reads `stars` and redraws them
  showEvading(on: boolean): void; // the stars show that you're getting away
  caught(stars: number): void; // Gripen! with this many stars: back to Torget; the stars are already cleared
  readonly lyingLow: boolean; // inside a safehouse
  readonly god: boolean; // god mode: they chase you, but can't catch you
  readonly raggar?: number; // the Raggarpoäng of the car you drive, 0 on foot: the police recognise a loud car quicker
  readonly sight?: WantedSight; // the police see you instead of knowing where you are; without it they always know
  radio?(e: RadioEvent): string; // the police radio's line for this moment (sim/police-radio.ts); without it the police say nothing
  /** true when the straight line from (ax, az) to (bx, bz) crosses no solid wall or building; without it the open-shortcut rule is never taken */
  openLine?(ax: number, az: number, bx: number, bz: number): boolean;
}

/** The radio's moment for a star that brought the stars to `stars`: at three, every further star is the third's. */
export const starEvent = (stars: number): RadioEvent =>
  stars >= MAX_STARS ? RadioEvent.STAR_3 : stars === 2 ? RadioEvent.STAR_2 : RadioEvent.STAR_1;

/** The wanted level and the police cars that come with it. */
export class Wanted {
  stars = 0;
  readonly police: PoliceCar[] = [];
  evade = 0; // time out of reach of every police car (s)
  bust = 0; // time with a police car on you while you're slow or on foot (s); it drains when you get going
  private readonly eyesByCar = new WeakMap<PoliceCar, PoliceEyes>(); // with `sight`: what each police car perceives of you
  private readonly plans = new WeakMap<PoliceCar, ChasePlan>(); // each car's road route to where it believes you are
  private graph: RoadGraph | null = null; // the streets-only DRIVE graph, built the first time a car needs a route
  private readonly steerOut = { x: 0, z: 0 }; // steerPoint's result, reused so a frame allocates nothing
  private callIn = false; // a star was set: the next update tells every police car where you are, as the radio would
  // where the last call said the crime was, while `toldAt` is set (a witness's call, lab witnesses): what the radio tells
  // the police, in place of where you are
  private readonly told = { x: 0, z: 0 };
  private toldAt = false;
  hideLeft = 0; // time left lying low in a safehouse before the police give up (s)
  private readonly leaving: { car: PoliceCar; left: number }[] = []; // police that gave up and are driving away; `left` is the time before they're removed anyway (s)
  private readonly out = { thr: 0, steer: 0, reversing: false }; // steering()'s result, reused so a frame allocates nothing
  private readonly decoy = { x: 0, z: 0 }; // what the police chase while fooled (fool), in place of you
  private decoyS = 0; // time left that they chase it (s)
  private readonly g: WantedDeps;

  constructor(g: WantedDeps) {
    this.g = g;
  }

  /**
   * A star, with `msg` saying why; the radio answers it with the line for the stars reached, or for `radio` when given.
   * `at` is where a witness's call said it happened: with `sight`, the police are sent there rather than to you.
   */
  addStar(msg?: string, radio?: RadioEvent, at?: Point) {
    if (this.stars < MAX_STARS) this.stars++;
    this.evade = 0;
    this.callIn = true;
    this.toldAt = at !== undefined;
    if (at) {
      this.told.x = at.x;
      this.told.z = at.z;
    }
    this.recall();
    this.g.drawStars();
    if (msg) this.say(msg, radio ?? starEvent(this.stars));
  }

  /** Toasts `msg` with the radio's line for `e` after it; a moment with no message gets no line (police-radio.ts). */
  private say(msg: string, e: RadioEvent) {
    this.g.toast(withRadio(msg, this.g.radio?.(e)));
  }

  /**
   * A police car already on the road joins the chase, such as a patrol that saw you (the night heist, #1722). Join it
   * before the star it brings: the star then sends this car, not a new one from far off. A wreck never joins, nor does a
   * car that would make the chase more than one working car per star, the star it brings counted: says whether it joined.
   */
  // called through HeistLabDeps' Pick<Wanted, 'join'>, which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  join(c: PoliceCar): boolean {
    if (this.police.includes(c)) return true;
    if (outOfChase(c)) return false;
    let live = 0;
    for (const p of this.police) if (!outOfChase(p)) live++;
    if (live >= Math.min(MAX_STARS, this.stars + 1)) return false;
    this.police.push(c);
    return true;
  }

  clear() {
    this.resetStars();
    for (const p of this.police) this.g.removeCar(p);
    this.police.length = 0;
  }

  /** The police give up: the stars go, and their cars drive away instead of vanishing (a wreck stays where it is) until they're far from you. */
  private sendAway() {
    this.resetStars();
    for (const car of this.police) this.leaving.push({ car, left: LEAVE_MAX_S });
    this.police.length = 0;
  }

  /** Called when stars come back: working cars that were driving off join the chase again, up to one per star, before update() spawns new ones. */
  private recall() {
    let live = 0;
    for (const p of this.police) if (!outOfChase(p)) live++;
    for (let i = 0; i < this.leaving.length && live < this.stars; ) {
      const car = this.leaving[i].car;
      if (outOfChase(car)) i++;
      else {
        this.police.push(car);
        this.plans.delete(car); // its route is from before it drove off
        this.leaving.splice(i, 1);
        live++;
      }
    }
  }

  /**
   * For `seconds`, the police chase what stands at `at` (an afterimage of you, #1542), as they would you standing still,
   * instead of you. How near you they are still decides whether you get away or get caught.
   */
  fool(at: Point, seconds: number) {
    if (this.stars <= 0) return; // nobody to fool: no old decoy waiting for the next star
    this.decoy.x = at.x;
    this.decoy.z = at.z;
    this.decoyS = seconds;
  }

  /** Ends a fooling early: what the police chased can be seen through now (you vanished, then got into a car). */
  unfool() {
    this.decoyS = 0;
  }

  private resetStars() {
    this.decoyS = 0;
    this.toldAt = false;
    this.stars = 0;
    this.evade = 0;
    this.bust = 0;
    this.g.drawStars();
    this.g.showEvading(false);
  }

  /** Drives the police that gave up away from `target`, and removes each once it is far enough away to be out of sight. */
  private driveOff(dt: number, T: Point) {
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const l = this.leaving[i],
        c = l.car,
        dx = T.x - c.x,
        dz = T.z - c.z,
        far = Math.hypot(dx, dz) > LEAVE_GONE_M;
      l.left -= dt;
      if (far || (l.left <= 0 && !outOfChase(c))) {
        this.g.removeCar(c);
        this.leaving.splice(i, 1);
      } else if (outOfChase(c)) this.g.drive(c, 0, 0, false, dt);
      else {
        const { thr, steer } = this.steering(c, dt, wrap(Math.atan2(-dx, dz) - c.h), true);
        this.g.drive(c, thr, steer, false, dt);
      }
    }
  }

  /** Sets the wanted level, for the dev console: 0 clears it, fewer stars send the extra police cars away. */
  setStars(n: number) {
    n = clamp(Math.round(n), 0, MAX_STARS);
    if (n === 0) return this.clear();
    this.stars = n;
    this.evade = this.bust = 0;
    this.callIn = true;
    this.toldAt = false;
    let live = this.police.filter(p => !outOfChase(p)).length;
    for (let i = this.police.length - 1; i >= 0 && live > n; i--) {
      if (outOfChase(this.police[i])) continue;
      this.g.removeCar(this.police[i]);
      this.police.splice(i, 1);
      live--;
    }
    this.g.drawStars();
    this.g.showEvading(false);
  }

  /** The dev console's `stars <0-3>`. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      'stars',
      command({
        help: 'set the wanted level; 0 calls the police off',
        examples: ['stars 3', 'stars 0'],
        args: [int('stars', { min: 0, max: MAX_STARS })],
        run: ({ stars }) => {
          this.setStars(stars);
          return stars === 0 ? 'Not wanted.' : `Wanted: ${stars} star${stars > 1 ? 's' : ''}.`;
        },
      }),
    );
  }

  /** Starts the safehouse timer; it only runs while `lyingLow` and you have stars. */
  lieLow(secs: number) {
    this.hideLeft = secs;
  }

  /** One frame: tops up the police to one working car per star (a wreck is out of the chase), chases `target` (you, or the car you drive) and decides whether you got away or got caught.
   *  `onRoof`: you're up on a roof (#1526), out of their reach, so they wait under you and can't catch you until you come down.
   *  Returns whether you were wanted at the start of the frame. */
  update(dt: number, target: Point, speed: number, onFoot = false, onRoof = false): boolean {
    this.driveOff(dt, target);
    if (this.callIn) this.tellWhere(target);
    let live = 0;
    for (const p of this.police) if (!outOfChase(p)) live++;
    for (; live < this.stars; live++) this.spawn(target);
    if (this.stars <= 0) return false;
    // md: the nearest car, for evading; bustMd: the nearest that sees you, for a catch (with sight, one that lost you
    // can't catch you behind a hedge; without it, every car sees you and the two are the same)
    let md = 1e9,
      bustMd = 1e9;
    // how lit you stand: the same for every car, so asked once a step
    const light = this.g.sight?.lightAt(target.x, target.z) ?? 0;
    const fooled = this.decoyS > 0;
    this.decoyS = Math.max(0, this.decoyS - dt);
    for (const p of this.police) {
      // where it believes you are; fooled by a decoy, it steers for that instead, but brakes for you as ever, its eyes
      // keep working, and you're as far from it as you really are
      const seen = this.aim(p, dt, target, speed, light, onFoot),
        d = this.chase(p, dt, target, speed, onFoot, fooled ? this.decoy : seen, !fooled && seen === target);
      if (outOfChase(p)) continue;
      md = Math.min(md, d);
      if (seen === target) bustMd = Math.min(bustMd, d);
    }
    this.toldAt = false; // the call's spot was for the cars told now, and those sent this step: later ones start from you
    if (md > EVADE_DIST_M) {
      this.evade += dt;
      if (this.evade > EVADE_S) {
        this.clear();
        this.say('You lost them.', RadioEvent.LOST);
        return true; // lost: the safehouse timer mustn't clear them again
      }
    } else this.evade = 0;
    this.g.showEvading(this.evade > EVADE_SHOW_S);
    if (this.g.lyingLow) {
      this.hideLeft -= dt;
      if (this.hideLeft <= 0) {
        this.sendAway();
        this.say('The police gave up. The coast is clear.', RadioEvent.SAFEHOUSE_GAVE_UP);
      }
    } else if (!this.g.god && !onRoof && bustMd < BUST_DIST_M && (onFoot || speed < BUST_SPEED_MS)) {
      this.bust += dt;
      if (this.bust > BUST_S) {
        const n = this.stars;
        this.clear();
        this.g.caught(n);
      }
    } else this.bust = Math.max(0, this.bust - dt);
    return true;
  }

  /** What police car `c` perceives of you, once it has eyes (with `sight`): for the debug view. */
  // called through SenseDebugDeps' Pick<Wanted, 'eyesFor'> (sense-debug.ts), which fallow doesn't follow
  // fallow-ignore-next-line unused-class-member
  eyesFor(c: PoliceCar): Readonly<PoliceEyes> | undefined {
    return this.eyesByCar.get(c);
  }

  /** Every police car learns where you are now, or where the call said the crime was (a star was set). */
  private tellWhere(T: Point) {
    this.callIn = false;
    if (!this.g.sight) return;
    const at = this.toldAt ? this.told : T;
    for (const p of this.police) {
      const eyes = this.eyesOf(p, T);
      if (this.toldAt && eyes.noticed) continue; // a car that sees you keeps to you, not to where a call says it happened
      alertPoliceEyes(eyes, at.x, at.z);
    }
  }

  /** Car `c`'s eyes; a car without them yet was sent after you, so it starts out knowing where you are, or the call's spot. */
  private eyesOf(c: PoliceCar, T: Point) {
    let eyes = this.eyesByCar.get(c);
    if (!eyes) {
      eyes = newPoliceEyes();
      const at = this.toldAt ? this.told : T;
      alertPoliceEyes(eyes, at.x, at.z);
      this.eyesByCar.set(c, eyes);
    }
    return eyes;
  }

  /**
   * Where police car `c` believes you are: with `sight`, you while it sees you, else where it last saw (or heard) you;
   * without it, always you. You move at `speed` (m/s), lit `light` (sight's lightAt where you stand).
   */
  private aim(c: PoliceCar, dt: number, T: Point, speed: number, light: number, onFoot: boolean): Point {
    const sight = this.g.sight;
    if (!sight || outOfChase(c)) return T;
    const eyes = this.eyesOf(c, T);
    fillPoliceEye(_eye, c, sight.groundAt(c.x, c.z));
    _target.x = T.x;
    _target.z = T.z;
    _target.baseY = sight.groundAt(T.x, T.z) + sight.targetLift;
    _target.pose = onFoot ? SightPose.STANDING : SightPose.IN_CAR;
    stepPoliceEyes(
      eyes,
      _eye,
      _target,
      speed,
      light,
      sight.dark,
      dt,
      sight.noises ?? null,
      sight.clearLine,
      this.g.raggar ?? 0,
    );
    return eyes.noticed ? T : eyes.mem;
  }

  private spawn(T: Point) {
    const { lines: R, driveable } = this.g.roads,
      g = this.g;
    let spot: [number, number] | null = null,
      miss = Infinity; // how badly `spot` misses the ring (ringMiss), while no point has been in it
    for (let t = 0; t < SPAWN_TRIES; t++) {
      const r = R[g.pick(driveable)],
        p = g.pick(r.p),
        d = Math.hypot(p[0] - T.x, p[1] - T.z),
        inRing = d > SPAWN_MIN_M && d < SPAWN_MAX_M,
        m = inRing ? 0 : ringMiss(d);
      if ((!inRing && m >= miss) || !g.isClear(p[0], p[1])) continue;
      spot = p;
      miss = m;
      if (inRing) break;
    }
    if (!spot) return; // a car on every point tried: the next update tries again
    this.police.push(this.g.spawnCar(spot[0], spot[1], Math.atan2(T.x - spot[0], -(T.z - spot[1]))));
  }

  /** Throttle and steering for a car whose wanted heading is `diff` rad off its own: ease off while turning round, and back out once stuck for STUCK_S (counted only when `canStick`). Shared by the chase and the drive-off. */
  private steering(c: PoliceCar, dt: number, diff: number, canStick: boolean) {
    const o = this.out;
    o.thr = Math.abs(diff) < FULL_ANGLE ? 1 : TURN_THROTTLE;
    o.steer = clamp(diff * STEER_GAIN, -1, 1);
    o.reversing = c.rev > 0;
    if (o.reversing) {
      c.rev -= dt;
      o.thr = -1;
      o.steer = c.revSteer;
    } else if (Math.abs(c.v) < STUCK_MS && canStick) {
      c.stuck += dt;
      if (c.stuck > STUCK_S) {
        c.stuck = 0;
        c.rev = REVERSE_S;
        c.revSteer = this.g.rnd() < 0.5 ? 1 : -1;
      }
    } else c.stuck = 0;
    return o;
  }

  /**
   * Drives one police car towards the target, moving at `tv` (m/s), or towards `aim` (where it believes you are: your
   * last known position, or a decoy), which it treats as someone standing still on foot, while still braking for the
   * target; returns its distance from the target (m). `seen`: it has you in sight (aim is you).
   */
  private chase(c: PoliceCar, dt: number, T: Point, tv: number, onFoot: boolean, aim: Point = T, seen = aim === T) {
    const d = Math.hypot(T.x - c.x, T.z - c.z),
      fooled = aim !== T,
      ad = Math.hypot(aim.x - c.x, aim.z - c.z);
    if (outOfChase(c)) {
      this.g.drive(c, 0, 0, false, dt);
      return d;
    } // a wreck only rolls to a stop: no chasing, and no stuck rolls from rnd()
    // far from where it believes you are it steers along the roads to that spot; close, reversed or with no road route
    // it steers straight at it, as before
    const steerAt = c.rev <= 0 ? (this.routeTarget(c, dt, aim, seen, ad) ?? aim) : aim,
      dx = steerAt.x - c.x,
      dz = steerAt.z - c.z;
    // the stuck test is counted only out of bust range
    const { thr, steer, reversing } = this.steering(
      c,
      dt,
      wrap(Math.atan2(dx, -dz) - c.h),
      (fooled ? ad : d) > BUST_DIST_M,
    );
    let throttle = thr,
      brake = false;
    if (!reversing) {
      // for you, and, fooled (aiming where it believes you are, or at a decoy), for that spot as for someone standing
      // still on foot
      const stop =
        this.stopping(c, d, tv, onFoot, !fooled && thr === 1) ?? (fooled ? this.stopping(c, ad, 0, true) : null);
      if (stop !== null) {
        brake = stop;
        throttle = 0;
      }
    }
    this.g.drive(c, throttle, steer, brake, dt);
    return d;
  }

  /**
   * The point on a car's planned road route to steer at, or null to steer straight at `aim`: straight when close and
   * seeing you, or when there is no road route to take (off-road with no road near, or `planRoute` gives none).
   * Re-plans at most once per REPLAN_S, and only when the aim has moved REPLAN_MOVE_M or the car has strayed
   * OFF_ROUTE_M from its planned line.
   */
  private routeTarget(
    c: PoliceCar,
    dt: number,
    aim: Point,
    seen: boolean,
    ad: number,
  ): { x: number; z: number } | null {
    let plan = this.plans.get(c);
    if (!plan) {
      // a random starting phase spreads the first Dijkstra of several cars over a step or two
      plan = { line: [], toX: 0, toZ: 0, cooldown: this.g.rnd() * REPLAN_S, seg: 1, onRoute: false, cut: false };
      this.plans.set(c, plan);
    }
    if (plan.cooldown > 0) plan.cooldown -= dt;
    // close and seeing you: leave the road for the last stretch; a car already on the route holds it through a band
    if (seen && ad <= (plan.onRoute ? ROAD_FOLLOW_M - ROAD_FOLLOW_BAND_M : ROAD_FOLLOW_M)) {
      plan.onRoute = false;
      return null;
    }
    if (
      plan.cooldown <= 0 &&
      (plan.line.length < 2 ||
        Math.hypot(aim.x - plan.toX, aim.z - plan.toZ) >= REPLAN_MOVE_M ||
        offRouteDistM(plan.line, c.x, c.z) >= OFF_ROUTE_M)
    )
      this.replan(c, plan, aim);
    if (plan.line.length < 2) {
      plan.onRoute = false;
      return null;
    }
    // the road way much longer than the straight line, with nothing solid between: cut across instead, all the way in,
    // so a car going for where it last saw you doesn't turn back to the road at ROAD_FOLLOW_M and stray off it again
    if (plan.cut) {
      plan.onRoute = false;
      return null;
    }
    plan.seg = advanceOnRoute(plan.line, plan.seg, c.x, c.z);
    steerPoint(plan.line, plan.seg, c.x, c.z, LOOK_AHEAD_M, this.steerOut);
    plan.onRoute = true;
    return this.steerOut;
  }

  /** Plans `plan`'s line from `c` to `aim` along the streets, leaving it empty when no road route reaches `aim`. */
  private replan(c: PoliceCar, plan: ChasePlan, aim: Point) {
    plan.cooldown = REPLAN_S;
    plan.toX = aim.x;
    plan.toZ = aim.z;
    plan.seg = 1;
    plan.line.length = 0;
    const wasCut = plan.cut;
    plan.cut = false;
    this.graph ??= buildRoadGraph(this.g.roads.lines, RouteMode.DRIVE);
    const from: RoadPoint = [c.x, c.z],
      near = nearestOnGraph(this.graph, from);
    if (!near || Math.hypot(c.x - near.x, c.z - near.z) > ROAD_NEAR_M) return;
    const to: RoadPoint = [aim.x, aim.z],
      roads = planRoute(this.graph, from, to);
    if (!roads?.length) return;
    plan.line.push(from, [near.x, near.z]); // onto the road beside it first, not across to the road piece's far vertex
    for (const p of roads) plan.line.push(p);
    plan.line.push(to);
    // judged here, where the car is at the line's start, so the whole line is what's left of it
    plan.cut =
      !!this.g.openLine &&
      routeLength(plan.line) >= (wasCut ? DETOUR_DROP_RATIO : DETOUR_RATIO) * Math.hypot(aim.x - c.x, aim.z - c.z) &&
      this.g.openLine(c.x, c.z, aim.x, aim.z);
  }

  /** Whether a police car `d` m from someone moving at `tv` must brake (true) or coast (false) to meet them safely; null to drive on. */
  private stopping(c: PoliceCar, d: number, tv: number, onFoot: boolean, facing = false): boolean | null {
    if (onFoot) {
      // it closes in at full speed, and brakes just early enough to be under the run-over limit when it touches you;
      // only your speed is known, not your heading, so it allows for you running straight at it while it brakes
      const safe = RUN_OVER_MIN_MS - FOOT_MARGIN_MS,
        stopping = (c.v * c.v - safe * safe) / (2 * DRIVING.BRAKE_MS2) + (tv * (c.v - safe)) / DRIVING.BRAKE_MS2;
      return c.v > safe && d - FOOT_REACH_M < stopping + FOOT_BRAKE_SLACK_M ? true : null;
    }
    // next to you: stop. A slow car facing you creeps on until it's near enough to catch you
    if (d >= STOP_M) return null;
    if (c.v > Math.max(1, tv)) return true;
    return facing && d >= PULL_UP_M ? null : false;
  }
}
