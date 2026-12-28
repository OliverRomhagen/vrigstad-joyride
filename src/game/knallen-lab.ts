// ?lab=knallen: Knallen and Dragen on their round by day, and Draugr in the woods by night (knallen-round.ts). Steps both
// from the game's clock and says where they are, for the meshes, the console's `go knallen` and the test hook. Plain
// data, no three.js or DOM: render/knallen-meshes.ts draws them.

import { type ClearLine, type PlayerView, seenByAny } from '#game/sim/senses';
import type { Spot } from '#game/sim/walk-router';
import { BuildingIndex } from '#world/buildings';
import { LandUse, RoadClass, type WorldData } from '#world/data';
import type { RoadNetwork } from '#world/roads';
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

const KERB_CLEAR_M = 0.3, // Dragen keeps this far off a carriageway's edge (m),
  STAND_R_M = 0.35, // and as wide as Draugr from a wall or a trunk (m)
  PATH_CLEAR_M = 1.5; // Draugr hides as a tree no nearer than this to the edge of any road or path (m)
// past this, in the dark of the woods, nobody counts as seeing him (m): far enough that a tree too many, its scarf
// lost in the dark, isn't something to pick out
const SEEN_FAR_M = 60;
/**
 * How far above Draugr's spot the line of sight to him ends (m): the top of the tallest tree drawn, a spruce of scale
 * 1.5 (`treeSpots`' largest in main.ts) stretched up to 1.15 (world-meshes.ts's `addTrees`), 12.5 m × 1.5 × 1.15. What
 * blocks the line stands on the ground (a rise, a house, a fence, a car), so it blocks every lower line too: when the
 * line to the top is blocked, the whole tree he stands as is out of sight. One to his chest could be blocked while the
 * crown shows above it, and the tree would vanish in full view. It is still one line, to the trunk: a house corner can
 * block it while the edge of the crown shows beside the corner.
 */
const TALLEST_TREE_M = 22;
// how far the widest crown drawn reaches out from its trunk (m): a spruce's lowest cone, 3.2 m (world-meshes.ts's
// `addTrees`), at the largest scale, 1.5; the view widens by it, so a crown at the edge of the screen counts as seen
const WIDEST_CROWN_M = 3.2 * 1.5;
const _stand = { x: 0, z: 0 },
  _seenAt = { x: 0, y: 0, z: 0 };

/** What the lab reads from the rest of the game. */
export interface KnallenLabDeps {
  data: Pick<WorldData, 'l' | 'b'>;
  roads: Pick<RoadNetwork, 'lines' | 'nearestRoad'>;
  collide(o: Spot, r: number): boolean;
  inWater(x: number, z: number): boolean;
  clock: Readonly<DayClock>;
  /** where the player is, or their car; null when nobody is out to be seen (in a safehouse) */
  you(): Spot | null;
  /** whether the player is on foot, so they can catch Draugr; from a car they can only chase him */
  onFoot(): boolean;
  walkOffset: RoundDeps['walkOffset'];
  /** every tree drawn, flat [x, z, scale, ...], for Draugr's disguise: he stands as a copy of one */
  trees: readonly number[];
  /** each player's camera, in a buffer made once (empty when nobody is out to see), for whether anyone sees Draugr */
  views(): readonly Readonly<PlayerView>[];
  /** the line of sight from a camera to `TALLEST_TREE_M` above Draugr's spot, past the houses, roofs, hedges, board
   *  fences, cars and the ground; not the trees, which aren't in the physics world (police-sight.ts's physicsClearLine) */
  clearLine: ClearLine;
  /** the road or terrain under a spot (m), no roof or deck: what the line to the top of Draugr's tree rises from */
  groundAt(x: number, z: number): number;
  /** whether tree `i` of `trees` still stands, not snapped by a car */
  treeStanding(i: number): boolean;
  /** whether Draugr may copy tree `i` of `trees`: one with his scarf in sight under its crown
   *  (render/draugr-disguise.ts's showsScarf) */
  treeCopyable(i: number): boolean;
}

/** What the test hook shows: where they are, what they're doing, and the day's stops. */
export interface KnallenReport {
  activity: RoundPose['activity'];
  stop: RoundStop | null;
  night: boolean;
  knallen: Spot;
  /** `seen`: whether anyone's camera sees him now, by the same test his disguise asks (asked afresh on each read) */
  draugr: { state: DraugrState; x: number; z: number; caught: boolean; disguised: boolean; seen: boolean };
  stops: RoundStop[];
}

/** Knallen's round and Draugr's night, stepped with the clock. */
export class KnallenLab {
  readonly pose = makeRoundPose();
  readonly stalker: DraugrStalker;
  private readonly round: KnallenRound;
  private readonly g: KnallenLabDeps;
  private stops: RoundStop[] = [];
  private houses: BuildingIndex | null = null; // the map's own, as drawn: made the first time Dragen roams

  constructor(g: KnallenLabDeps) {
    this.g = g;
    const forests = g.data.l.filter(w => w.k === LandUse.FOREST).map(w => w.p);
    this.round = new KnallenRound({
      lines: g.roads.lines,
      woods: forests,
      walkOffset: g.walkOffset,
      canStand: (x, z) => this.canStand(x, z),
    });
    this.stalker = new DraugrStalker({
      woods: woodsAt(forests, CAMP) ?? [],
      collide: g.collide,
      trees: g.trees,
      seen: (x, z) => this.seenAt(x, z),
      canHide: (x, z) => this.canStand(x, z) && !(this.g.roads.nearestRoad(x, z).d < PATH_CLEAR_M),
      standing: g.treeStanding,
      copyable: g.treeCopyable,
    });
  }

  // whether Dragen can stand at (x, z) as he wanders about a stop: off the carriageway, out of the water, clear of the
  // houses. Only from the map as it's drawn, the same for every player all day: not the game's own collision, whose
  // houses can be built and whose trees snapped, or players would see him roam differently
  private canStand(x: number, z: number) {
    const { roads } = this.g,
      near = roads.nearestRoad(x, z); // its distance is from the road's edge
    if (near.ri >= 0 && roads.lines[near.ri].c <= RoadClass.SERVICE && near.d < KERB_CLEAR_M) return false;
    this.houses ??= new BuildingIndex(this.g.data);
    _stand.x = x;
    _stand.z = z;
    return !this.g.inWater(x, z) && !this.houses.collide(_stand, STAND_R_M);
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

  // whether anyone's camera sees (x, z) now: in their view, near enough in the dark, and with a clear line to it
  private seenAt(x: number, z: number) {
    _seenAt.x = x;
    _seenAt.y = this.g.groundAt(x, z) + TALLEST_TREE_M;
    _seenAt.z = z;
    return seenByAny(this.g.views(), _seenAt, SEEN_FAR_M, this.g.clearLine, WIDEST_CROWN_M);
  }

  get report(): KnallenReport {
    const { pose } = this,
      d = this.stalker.draugr;
    return {
      activity: pose.activity,
      stop: pose.stop,
      night: pose.night,
      knallen: { x: pose.x, z: pose.z },
      draugr: {
        state: d.state,
        x: d.x,
        z: d.z,
        caught: d.state === DraugrState.GONE,
        disguised: d.disguise >= 0,
        seen: this.seenAt(d.x, d.z),
      },
      stops: this.stops,
    };
  }
}
