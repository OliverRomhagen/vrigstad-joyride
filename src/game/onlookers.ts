// The village watches the show: people near a police chase, your crash, your drift or your car flying past stop what
// they're doing and stare for a moment. It only calls the crowd's stare (pedestrians.ts), which turns them to face
// you. Nothing here rolls, but a stare holds a person's idle time, so the crowd's own later rolls (pedestrians.ts)
// come later and the world's shared random stream shifts after a show, as cash rain already makes it do.

import { outOfChase, type PoliceCar } from './police';

type Point = { x: number; z: number };

export const CHASE_SEEN_M = 20, // people this close to a police car chasing you stop and stare (m)
  CHASE_STARE_S = 2.5, // how long they stare at a chase going by (s)
  CRASH_SEEN_MS = 6, // a crash at least this hard (m/s of impact) is worth a look; a scrape isn't
  CRASH_GAP_S = 1, // one look per crash: hits closer together than this (s) are the same crash, scraping along
  DRIFT_SEEN_S = 0.8, // a drift held this long (s) draws a look; a flick of the tail doesn't
  FAST_SEEN_MS = 25, // your car passing at this speed or more (m/s, 90 km/h) draws a look
  CHASE_MOVING_MS = 5, // a police car slower than this (m/s) draws no looks: one waiting outside a safehouse, stuck or busting you isn't a show
  CHASE_NEAR_YOU_M = 60, // nor one further than this from you (m): its onlookers would turn to stare at someone they can't see
  LOOK_EVERY_S = 0.5; // how often a chase, a drift or a fast pass draws new looks (s): each draws at most one per this
const CRASH_SEEN_M = 30, // a crash is loud: people this far from your car turn to look (m)
  CRASH_STARE_S = 3, // and stare this long (s)
  SHOW_SEEN_M = 15, // people this close to a drift or a fast pass stop and stare (m)
  SHOW_STARE_S = 2; // how long they stare at a drift or a fast pass (s)

/** What the onlookers read and call. The getters are read every step. */
export interface OnlookerDeps {
  readonly started: boolean; // nobody watches before Start
  readonly stars: number;
  readonly you: Point; // where you are, on foot or in your car
  readonly police: readonly PoliceCar[];
  readonly yourCar: { x: number; z: number; v: number; drift: number } | null; // the car you drive, null on foot
  stare(o: Point, r: number, s: number): void; // the crowd's: everyone within r m of o stares at you for s seconds
}

/** People who stop and stare at the show you put on. */
export class Onlookers {
  private readonly g: OnlookerDeps;
  private clockS = 0;
  private chaseLookAt = -Infinity;
  private showLookAt = -Infinity;
  private crashLookAt = -Infinity;
  private driftS = 0; // how long your car has been drifting (s)

  constructor(g: OnlookerDeps) {
    this.g = g;
  }

  /** One step: a chase and your driving draw looks, each at most once every LOOK_EVERY_S. */
  update = (dt: number) => {
    const g = this.g;
    this.clockS += dt;
    const car = g.yourCar;
    this.driftS = car && car.drift !== 0 ? this.driftS + dt : 0;
    if (!g.started) return;
    if (g.stars > 0 && this.clockS - this.chaseLookAt >= LOOK_EVERY_S) this.watchChase();
    if (car && this.clockS - this.showLookAt >= LOOK_EVERY_S) this.watchDriving(car);
  };

  /** Everyone near a police car that is chasing you, moving and near you stares at it. */
  private watchChase() {
    const g = this.g;
    this.chaseLookAt = this.clockS;
    const { you } = g;
    for (const p of g.police)
      if (
        !outOfChase(p) &&
        Math.abs(p.v) >= CHASE_MOVING_MS &&
        Math.hypot(p.x - you.x, p.z - you.z) <= CHASE_NEAR_YOU_M
      )
        g.stare(p, CHASE_SEEN_M, CHASE_STARE_S);
  }

  /** A held drift or a fast pass draws a look from everyone near your car. */
  private watchDriving(car: Point & { v: number }) {
    if (this.driftS < DRIFT_SEEN_S && Math.abs(car.v) < FAST_SEEN_MS) return;
    this.showLookAt = this.clockS;
    this.g.stare(car, SHOW_SEEN_M, SHOW_STARE_S);
  }

  /** Your car crashed at `at`, as hard as `impactMs`: a hard one draws a look from everyone near, once per crash. */
  crashed = (at: Point, impactMs: number) => {
    if (!this.g.started || impactMs < CRASH_SEEN_MS || this.clockS - this.crashLookAt < CRASH_GAP_S) return;
    this.crashLookAt = this.clockS;
    this.g.stare(at, CRASH_SEEN_M, CRASH_STARE_S);
  };
}
