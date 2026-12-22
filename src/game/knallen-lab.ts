// ?lab=knallen: Knallen and Dragen on their round by day, and Draugr in the woods by night (knallen-round.ts). Steps both
// from the game's clock and says where they are, for the meshes, the console's `go knallen` and the test hook. Plain
// data, no three.js or DOM: render/knallen-meshes.ts draws them.

import type { Spot } from '#game/sim/walk-router';
import { LandUse, type WorldData } from '#world/data';
import type { RoadLine } from '#world/roads';
import { DAWN_H, type DayClock, DUSK_H, hourOf, sunHoursOf } from './day-cycle';
import {
  CAMP,
  DraugrStalker,
  DraugrState,
  KnallenActivity,
  KnallenRound,
  makeRoundPose,
  ROUND_STOPS,
  type RoundDeps,
  type RoundPose,
  type RoundStop,
  woodsAt,
} from './knallen-round';

const GAME_DAY = { rise: DAWN_H, set: DUSK_H } as const; // a clock of the game's own day: its dawn and dusk
const MEET_DAY_M = 4, // `go knallen` puts you this far south and east of him by day (m),
  MEET_NIGHT_M = 20; // and this far east of Draugr at night, inside the distance he watches from (m)

/** What the lab reads from the rest of the game. */
export interface KnallenLabDeps {
  data: Pick<WorldData, 'l'>;
  lines: readonly RoadLine[];
  collide(o: Spot, r: number): boolean;
  clock: Readonly<DayClock>;
  /** where the player is, or their car; null when nobody is out to be seen (in a safehouse) */
  you(): Spot | null;
  /** whether the player is on foot, so they can catch Draugr; from a car they can only chase him */
  onFoot(): boolean;
  walkOffset: RoundDeps['walkOffset'];
}

/** What the test hook shows: where they are, what they're doing, and the day's stops. */
export interface KnallenReport {
  activity: RoundPose['activity'];
  stop: RoundStop | null;
  night: boolean;
  knallen: Spot;
  draugr: { state: DraugrState; x: number; z: number; caught: boolean };
  stops: RoundStop[];
}

/** Knallen's round and Draugr's night, stepped with the clock. */
export class KnallenLab {
  readonly pose = makeRoundPose();
  readonly stalker: DraugrStalker;
  private readonly round: KnallenRound;
  private readonly g: KnallenLabDeps;
  private stops: RoundStop[] = [];

  constructor(g: KnallenLabDeps) {
    this.g = g;
    const forests = g.data.l.filter(w => w.k === LandUse.FOREST).map(w => w.p);
    this.round = new KnallenRound({ lines: g.lines, woods: forests, walkOffset: g.walkOffset });
    this.stalker = new DraugrStalker({ woods: woodsAt(forests, CAMP) ?? [], collide: g.collide });
  }

  /** One of the game's steps. */
  step(dt: number) {
    const { clock } = this.g,
      real = clock.real,
      // a clock of the game's own day (no `real`) has its dawn and dusk at fixed hours, and one round
      { rise, set } = real ? sunHoursOf(real) : GAME_DAY,
      key = real ? real.year * 1000 + real.day : 0,
      hour = hourOf(clock),
      day = this.round.dayOf(key, rise, set);
    this.stops = day.stops;
    this.round.poseAt(day, hour, this.pose);
    this.stalker.update(hour, rise, set, this.g.you(), this.g.onFoot(), dt);
  }

  /** Where to go to meet whoever is out now: beside Knallen by day, near Draugr at night, or back at the camp with Knallen
   *  once Draugr is caught and gone for the night; and a name for it. */
  meetAt(): Spot & { h: number; name: string } {
    const { pose } = this,
      d = this.stalker.draugr;
    // facing them: a heading looks along (sin h, −cos h)
    if (pose.night && d.state !== DraugrState.GONE)
      return { x: d.x + MEET_NIGHT_M, z: d.z, h: -Math.PI / 2, name: 'the woods, near Draugr' };
    const at =
      pose.activity === KnallenActivity.CAMP
        ? 'their camp'
        : pose.stop && pose.activity !== KnallenActivity.WALK
          ? ROUND_STOPS[pose.stop].name
          : 'the road';
    return { x: pose.x + MEET_DAY_M, z: pose.z + MEET_DAY_M, h: -Math.PI / 4, name: `Knallen, at ${at}` };
  }

  get report(): KnallenReport {
    const { pose } = this,
      d = this.stalker.draugr;
    return {
      activity: pose.activity,
      stop: pose.stop,
      night: pose.night,
      knallen: { x: pose.x, z: pose.z },
      draugr: { state: d.state, x: d.x, z: d.z, caught: d.state === DraugrState.GONE },
      stops: this.stops,
    };
  }
}
