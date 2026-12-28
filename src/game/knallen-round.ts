// Knallen's round (docs/plans/npc-drafts/knallen.md, "The round"): the pedlar and Dragen walk the village by day, from
// their camp at the edge of the woods to a few stops and back, and at night Knallen keeps the camp while Dragen, as
// Draugr, walks the woods alone. Plain data and rules, no three.js or DOM: render/knallen-meshes.ts draws them.
//
// The day is a timeline (sim/day-timeline.ts) worked out from the date: which stops, in which order, and the walks
// between them along the paths (sim/walk-router.ts), planned once a date. What is Knallen's own here is how he plans
// it: where he may stop, the ways he'd rather walk, and how he fills a day from sunrise to sunset; and Dragen at his
// side. Draugr answers to the player, so he alone keeps state of his own, from a stream of his own.

import { RUN_MS } from '#game/player';
import {
  besideAt,
  DayTimeline,
  type Keeping,
  keepingAt,
  pieceAt,
  placeAt,
  type Stay,
  type TimelinePiece,
} from '#game/sim/day-timeline';
import { type Linger, type LingerStyle, lingerAt, planLinger } from '#game/sim/linger';
import { SLIDE_TURNS, slideProbe } from '#game/sim/slide-step';
import { pointAlong, type Spot, type Walk, WalkRouter } from '#game/sim/walk-router';
import { RoadClass } from '#world/data';
import { wrap } from '#world/math';
import { pointInPolygon } from '#world/polygon';
import { makeRnd, type Rnd } from '#world/random';
import type { RoadLine } from '#world/roads';

/** Where Knallen can stop for the day: where the houses meet the woods, a few metres off a street, clear of the houses.
 * A luffare keeps to the edge of the village, not its square. */
const RoundStop = {
  GRANBACKEN: 'granbacken',
  SLATTSJOVAGEN: 'slattsjovagen',
  SLATTSJON: 'slattsjon',
  MARKNADSPLATSEN: 'marknadsplatsen',
  TALLASEN: 'tallasen',
  EVA_NYDAHLS_VAG: 'eva-nydahls-vag',
  INDUSTRIGATAN: 'industrigatan',
  SKROTEN: 'skroten',
} as const;
export type RoundStop = (typeof RoundStop)[keyof typeof RoundStop];

/** Each stop's spot and its name, as a player would say it. Found on the real map beside a street (tests/unit). */
export const ROUND_STOPS: Readonly<Record<RoundStop, Spot & { name: string }>> = {
  [RoundStop.GRANBACKEN]: { x: -230, z: -375, name: 'the top of Granbacksvägen' }, // the first houses past the camp
  [RoundStop.SLATTSJOVAGEN]: { x: -395, z: -231, name: 'Slättsjövägen, by the west woods' },
  [RoundStop.SLATTSJON]: { x: -463.2, z: -612, name: 'the camping at Slättsjön' },
  [RoundStop.MARKNADSPLATSEN]: { x: 58.3, z: -397.3, name: 'Marknadsplatsen' },
  [RoundStop.TALLASEN]: { x: 432.7, z: 278.9, name: 'Tallåsen' },
  [RoundStop.EVA_NYDAHLS_VAG]: { x: 284, z: 434, name: 'Eva Nydahls väg' }, // the houses below Tallåsen's woods
  [RoundStop.INDUSTRIGATAN]: { x: 541, z: 150, name: 'the end of Industrigatan' },
  [RoundStop.SKROTEN]: { x: -438.3, z: 1033.7, name: "Skroten's gate" }, // outside, where he trades with Plåt-Pelle
};
const STOP_IDS = Object.values(RoundStop);

/** Their camp, deep in the woods west of Granbacken, a few metres off a path: out of sight of every home, as
 * allemansrätten asks of a camp (found on the real map: tests/unit, "camps deep in the woods"). */
export const CAMP: Readonly<Spot> = { x: -340, z: -525 };

/** What Knallen is doing. */
export const KnallenActivity = {
  CAMP: 'camp', // at the camp: the night, and the morning before he breaks it
  WALK: 'walk', // on the way to a stop or home
  STOP: 'stop', // at a stop, selling
} as const;
export type KnallenActivity = (typeof KnallenActivity)[keyof typeof KnallenActivity];

export const WALK_MS = 1.1; // a man under a pack taller than he is (m/s)
export const MIN_WALK_MS = 0.9; // the slowest he ambles to fill a long day; below about 0.8 he looks lost (m/s)
export const BREAK_CAMP_H = 0.5; // he sets off this long after sunrise (h),
export const EARLIEST_START_H = 7; // and never before this hour: a midsummer sun is up before four
// A stop is a short one, so they're on the move most of the day: the game keeps real time, and a player who finds them
// standing for an hour has seen one piece of their round all session. They walk stop after stop until the day is full.
const STOP_MIN_H = 0.1, // 6 min: long enough to set the shop out and sell a little,
  STOP_SPREAD_H = 0.04; // and up to 8 or so (h)
// the longest a stop is stretched to fill the day (h), 9 min: what a long day has over slows the walks instead
export const STOP_MAX_H = 0.15;
const MIN_LEG_M = 400; // the next stop is at least this far (m) in a straight line, where one is: short legs mean more standing
const RECENT_STOPS = 2; // and isn't one of the last this many they stood at
/** How Dragen keeps by Knallen by day. */
const DRAGEN_KEEPS: Readonly<Keeping> = {
  behindM: 2.2, // a step behind as they walk (m),
  asideM: 0.9, // and to his right, away from the road (m): beside him where they stand, and falling back to the step
  // behind over the first metres of a walk and catching up over the last, so he never jumps
  swingM: 3.5, // his side swings round over this much of the walk (m), so even arriving at the camp from the far side,
  // to sit facing the village, he comes round Knallen at a walk
};

// At a stop neither stands frozen (docs/plans/npc-drafts/knallen.md, "At a stop"; sim/linger.ts): Knallen keeps his spot
// by the goods and looks about him, now up the street, now down it, turning the way he'll go before he sets off; Dragen
// looks about beside him, then wanders his side of the pitch, stopping a while here and there, and is back beside him
// before they go on.
const KNALLEN_LINGERS: Readonly<LingerStyle> = {
  look: { everyS: 5, spreadS: 9, rad: 0.7 }, // another way every 5 to 14 s, up to 40° either side of the way he stands
  roam: null,
  turnS: 1.2,
};
const DRAGEN_LINGERS: Readonly<LingerStyle> = {
  look: { everyS: 6, spreadS: 8, rad: 0.7 },
  roam: {
    minM: 2, // spots 2 to 3.3 m from Knallen: inside the 3.5 m he keeps from him by day,
    spreadM: 1.3,
    sideRad: Math.PI / 2, // about his right, which is mostly away from the road; canStand keeps him off it where not,
    arcRad: 0.87, // within 50° of it, so a way between two keeps 2 m × cos 50° from Knallen: never through him
    ms: 0.6, // an amble (m/s)
    pauseS: 5, // he stands 5 to 15 s at each, looking about
    pauseSpreadS: 10,
    lookRad: 0.7,
    homeS: 20, // and is beside Knallen the first and last of a stop, where the walks start and end with him (s)
  },
  turnS: 1.2,
};
// a stop's two streams, Knallen's and Dragen's, are the date's key × this, plus twice its piece's index and 0 or 1: far
// more than a midsummer day's hundred or so pieces, so no two stops share one; and the date's own stream, which picks the
// stops, isn't shifted by them
const STOP_STREAMS = 4096;

// The camp's layout (cast/knallen.ts, "At the camp"): the two seats side by side, the fire before them, all facing the
// village, their backs to the woods.
const CENTRE: Readonly<Spot> = { x: -4, z: 35 }; // Torget: the village's middle
/** The way the camp faces, over the fire to the village (rad, a heading). */
export const CAMP_H = Math.atan2(CENTRE.x - CAMP.x, -(CENTRE.z - CAMP.z));
const FIRE_AHEAD_M = 1.3; // the fire's middle before the seats (m)
const campSpot = (right: number, ahead: number): Readonly<Spot> => ({
  x: CAMP.x + Math.cos(CAMP_H) * right + Math.sin(CAMP_H) * ahead,
  z: CAMP.z + Math.sin(CAMP_H) * right - Math.cos(CAMP_H) * ahead,
});
/** Knallen's crate, where he sits at the camp and sets off from. */
export const KNALLEN_AT_CAMP = campSpot(-DRAGEN_KEEPS.asideM / 2, 0);
/** Dragen's chopping block, at Knallen's right: where Draugr leaves from at dusk and comes back to before dawn, so the
 * one turns into the other in place. */
export const DRAGEN_AT_CAMP = campSpot(DRAGEN_KEEPS.asideM / 2, 0);
/** The fireplace before them. */
export const FIRE_AT_CAMP = campSpot(0, FIRE_AHEAD_M);
// Knallen on his crate, over the fire to the village, with Dragen's seat (Draugr's, DRAGEN_AT_CAMP) at his right
const AT_CAMP = { at: KNALLEN_AT_CAMP, h: CAMP_H };
const CAMP_ALL_DAY: TimelinePiece = { fromH: 0, toH: 24, stay: AT_CAMP, walk: null }; // at night, and on no day

/** What Knallen is doing through a piece of his day: at a stop (or the camp), or walking. */
interface RoundStep {
  activity: KnallenActivity;
  stop: RoundStop | null; // at a stop, or walking to it; null for the camp
  linger?: { knallen: Linger; dragen: Linger }; // how they pass a stop
}

/** A piece of the day's timeline. */
type Piece = TimelinePiece & RoundStep;

/** A date's round: its stops, in order, and its timeline from sunrise to sunset. */
export interface DayRound {
  key: number; // year × 1000 + day: the date it's for
  stops: RoundStop[];
  pieces: Piece[];
  rise: number;
  set: number;
}

/** Where Knallen and Dragen are, and what they're doing, at an hour. */
export interface RoundPose {
  x: number;
  z: number;
  /** heading (rad): 0 looks north (−z), π/2 east */
  h: number;
  activity: KnallenActivity;
  /** the stop he is at or walking to; null at the camp or on the way home */
  stop: RoundStop | null;
  /** metres walked, for the renderer's steps */
  walked: number;
  /** the sun is down: Knallen keeps the camp, and Dragen is out as Draugr */
  night: boolean;
  dragen: { x: number; z: number; h: number };
}

/** A pose to write into. */
export const makeRoundPose = (): RoundPose => ({
  x: CAMP.x,
  z: CAMP.z,
  h: 0,
  activity: KnallenActivity.CAMP,
  stop: null,
  walked: 0,
  night: false,
  dragen: { x: CAMP.x, z: CAMP.z, h: 0 },
});

/** What the round reads from the world. */
export interface RoundDeps {
  lines: readonly RoadLine[];
  /** the mapped woods' outlines (flat [x, z, …]), whose paths they keep to */
  woods: readonly number[][];
  /** how far from the centreline of road `ri` a walker keeps on its `side` (WalkRouterDeps) */
  walkOffset(ri: number, side: -1 | 1): number;
  /** whether Dragen can stand at (x, z) as he wanders about a stop, from the map as drawn only (LingerStay); anywhere,
   * without it */
  canStand?(x: number, z: number): boolean;
}

// What a metre of each way costs them as they choose it, so they keep to the woods and the edges of the village: a path
// in the woods is a fifth of a metre, a street one and a half, the main roads three, and anything in the middle of the
// village four times more. Their pace on it is the same: only the choice changes.
const IN_WOODS_COST = 0.2;
const ROAD_COST: Readonly<Record<RoadClass, number>> = {
  [RoadClass.PRIMARY]: 3,
  [RoadClass.SECONDARY]: 3,
  [RoadClass.STREET]: 1.5,
  [RoadClass.SERVICE]: 1.2,
  [RoadClass.TRACK]: 1,
  [RoadClass.PATH]: 1,
};
const CENTRE_R_M = 300, // the village round Torget that they keep out of (m)
  CENTRE_COST = 4;

/** Plans each date's round once, and says where the two are at an hour of it. */
export class KnallenRound {
  private readonly router: WalkRouter;
  private readonly canStand: RoundDeps['canStand'];
  private day: DayRound | null = null;

  constructor(g: RoundDeps) {
    this.canStand = g.canStand?.bind(g);
    this.router = new WalkRouter({ lines: g.lines, walkOffset: g.walkOffset, costOf: pedlarsCost(g.woods) });
  }

  /** The round of the date `key` (year × 1000 + day), whose sun rises and sets at `rise` and `set` (h). */
  dayOf(key: number, rise: number, set: number): DayRound {
    if (this.day?.key === key && this.day.rise === rise && this.day.set === set) return this.day;
    this.day = this.plan(key, rise, set, makeRnd(key));
    return this.day;
  }

  /** Where they are at `hour` (local, 0 to 24) on round `day`, into `out`. */
  poseAt(day: DayRound, hour: number, out: RoundPose): RoundPose {
    out.night = hour < day.rise || hour >= day.set;
    const { pieces } = day,
      i = pieceAt(pieces, hour),
      piece = pieces[i];
    if (!piece || out.night) {
      out.activity = KnallenActivity.CAMP;
      out.stop = null;
      placeAt(CAMP_ALL_DAY, hour, out);
      besideAt(AT_CAMP, DRAGEN_KEEPS, out.dragen);
      return out;
    }
    out.activity = piece.activity;
    out.stop = piece.stop;
    placeAt(piece, hour, out);
    if (piece.linger) {
      const t = (hour - piece.fromH) * 3600;
      lingerAt(piece.linger.knallen, t, out);
      lingerAt(piece.linger.dragen, t, out.dragen);
    } else if (piece.stay) besideAt(piece.stay, DRAGEN_KEEPS, out.dragen);
    else keepingAt(piece.walk, out.walked, DRAGEN_KEEPS, standH(pieces[i - 1]), standH(pieces[i + 1]), out.dragen);
    return out;
  }

  // The day: from the camp, a walk and a short stop in turn, each next stop drawn from the date's stream, until one more
  // wouldn't leave time to walk home by sunset. What the last leaves over stretches the stops, then slows the walks,
  // and what is still left he spends at the camp before he sets off.
  private plan(key: number, rise: number, set: number, rnd: Rnd): DayRound {
    const start = Math.max(rise + BREAK_CAMP_H, EARLIEST_START_H),
      hoursOf = (w: Walk) => w.len / WALK_MS / 3600,
      walkBetween = (a: Spot, b: Spot) => this.router.walkBetween(a, b),
      legs: { stop: RoundStop; walk: Walk; stopH: number }[] = [],
      recent: RoundStop[] = [];
    let at: Spot = KNALLEN_AT_CAMP,
      h = start;
    for (;;) {
      const fresh = STOP_IDS.filter(id => !recent.includes(id)),
        far = fresh.filter(id => dist(at, ROUND_STOPS[id]) >= MIN_LEG_M),
        pool = far.length ? far : fresh,
        stop = pool[Math.floor(rnd() * pool.length)],
        stopH = STOP_MIN_H + rnd() * STOP_SPREAD_H,
        walk = walkBetween(at, ROUND_STOPS[stop]);
      if (h + hoursOf(walk) + stopH + hoursOf(walkBetween(ROUND_STOPS[stop], KNALLEN_AT_CAMP)) > set) break;
      legs.push({ stop, walk, stopH });
      h += hoursOf(walk) + stopH;
      at = ROUND_STOPS[stop];
      recent.push(stop);
      if (recent.length > RECENT_STOPS) recent.shift();
    }
    const camp: RoundStep = { activity: KnallenActivity.CAMP, stop: null };
    if (!legs.length)
      // a day too short for even one stop: he keeps the camp
      return {
        key,
        stops: [],
        pieces: new DayTimeline<RoundStep>().stay(24, KNALLEN_AT_CAMP, camp, CAMP_H).pieces,
        rise,
        set,
      };
    const home = walkBetween(at, KNALLEN_AT_CAMP),
      walkH = legs.reduce((sum, l) => sum + hoursOf(l.walk), hoursOf(home));
    let slack = set - h - hoursOf(home);
    // the stops stretched first, each by the same share of what it has left to STOP_MAX_H
    const stopRoom = legs.reduce((sum, l) => sum + STOP_MAX_H - l.stopH, 0),
      stretch = stopRoom > 0 ? Math.min(1, slack / stopRoom) : 0;
    for (const l of legs) l.stopH += (STOP_MAX_H - l.stopH) * stretch;
    slack -= stopRoom * stretch;
    // then the walks slowed, all by the same share, down to MIN_WALK_MS
    const walkRoom = walkH * (WALK_MS / MIN_WALK_MS - 1),
      slow = walkRoom > 0 ? 1 + Math.min(slack, walkRoom) / walkH : 1;
    slack -= Math.min(slack, walkRoom);
    // the camp until he sets off; then a walk and a stop in turn, each stop faced the way he came; the last walk ends at
    // the camp as the sun sets
    const day = new DayTimeline<RoundStep>();
    day.stay(start + slack, KNALLEN_AT_CAMP, camp, CAMP_H);
    for (const l of legs) {
      day.walk(l.walk, hoursOf(l.walk) * slow, { activity: KnallenActivity.WALK, stop: l.stop });
      day.stayFor(l.stopH, ROUND_STOPS[l.stop], { activity: KnallenActivity.STOP, stop: l.stop });
    }
    day.walk(home, hoursOf(home) * slow, { activity: KnallenActivity.WALK, stop: null });
    day.stay(24, KNALLEN_AT_CAMP, camp, CAMP_H);
    day.pieces.forEach((p, i) => {
      const goes = day.pieces[i + 1]?.walk;
      if (p.activity === KnallenActivity.STOP && p.stay && goes)
        p.linger = lingerOf(key, i, p.stay, (p.toH - p.fromH) * 3600, goes, this.canStand);
    });
    return { key, stops: legs.map(l => l.stop), pieces: day.pieces, rise, set };
  }
}

// how Knallen and Dragen pass `stay`, the day's piece `i`, of `stayS` seconds, before the walk `goes` (STOP_STREAMS)
function lingerOf(key: number, i: number, stay: Stay, stayS: number, goes: Walk, canStand: RoundDeps['canStand']) {
  const { at, h } = stay,
    leaveH = pointAlong(goes, 0, { x: 0, z: 0, h }).h,
    beside = besideAt(stay, DRAGEN_KEEPS, { x: 0, z: 0, h: 0 });
  return {
    knallen: planLinger(
      makeRnd(key * STOP_STREAMS + 2 * i),
      { around: at, home: at, h, leaveH, stayS },
      KNALLEN_LINGERS,
    ),
    // back beside him, Dragen turns the way they'll go too, as the walk has him facing (keepingAt)
    dragen: planLinger(
      makeRnd(key * STOP_STREAMS + 2 * i + 1),
      { around: at, home: beside, h, leaveH, stayS, canStand },
      DRAGEN_LINGERS,
    ),
  };
}

// the way they face standing through `piece`: over the fire to the village at the camp, and at a stop as they came
const standH = (piece: Piece | undefined) => piece?.stay?.h ?? CAMP_H;

/** What a metre of a way costs a pedlar (ROAD_COST and the rest): through the woods, round the village. */
function pedlarsCost(woods: readonly number[][]) {
  const boxes = woods.map(boxOf),
    inWoods = (x: number, z: number) =>
      woods.some((w, i) => {
        const [x0, z0, x1, z1] = boxes[i];
        return x >= x0 && x <= x1 && z >= z0 && z <= z1 && pointInPolygon(w, x, z);
      });
  return (c: RoadClass, x: number, z: number) =>
    (inWoods(x, z) ? IN_WOODS_COST : ROAD_COST[c]) *
    (Math.hypot(x - CENTRE.x, z - CENTRE.z) < CENTRE_R_M ? CENTRE_COST : 1);
}

// the box round a flat [x, z, …] outline: [x0, z0, x1, z1]
function boxOf(p: readonly number[]): [number, number, number, number] {
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 2) {
    b[0] = Math.min(b[0], p[i]);
    b[1] = Math.min(b[1], p[i + 1]);
    b[2] = Math.max(b[2], p[i]);
    b[3] = Math.max(b[3], p[i + 1]);
  }
  return b;
}

const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- Draugr: Dragen after dark, in the woods ----------
// From the ai-programmer agent's design. He skulks: wandering the woods by the camp in creeps and freezes, and seeing
// the player he stops dead and stares, then sidles round them at the same distance, still staring, and stops to stare
// again; when they go, he follows at a distance, in fits and starts. Come close and he startles, then bolts: faster
// than you at first, tiring as he runs, so a player who keeps up the chase catches him (on foot, not in a car) after
// some fifteen seconds, and he's gone for the rest of the night. Chase him into the treeline and he's sooner caught.
// Knallen's lantern is the safe place: Draugr leaves its light at dusk and never comes back into it before dawn, so
// whoever stands by Knallen at night sees him only at the edge of it. Out of the woods
// he never goes: a player outside them sees him stop at the treeline and watch, which is the point. He never attacks in
// this version. Before sunrise he walks back to the camp, to where Dragen sits by day.
// His disguise (#2444, the design in #2442): once he has followed or watched you a while without you looking at him, he
// stands still as a copy of a tree near him, and between your looks creeps closer, always as himself: a tree never
// moves, so whatever you catch moving is him. Turn round mid-creep and he freezes and stares, as he does now. Walk at the
// tree and it turns back into him, and he bolts into the chase. He never changes while anyone can see him.

/** What Draugr is doing. */
export const DraugrState = {
  AWAY: 'away', // by day: he's Dragen, at Knallen's side
  WANDER: 'wander',
  WATCH: 'watch', // stopped dead, staring
  SKULK: 'skulk', // sidling round the player at the same distance, still staring, a few creeps at a time
  FOLLOW: 'follow',
  STARTLE: 'startle', // frozen a moment, facing the player who came too near: he's about to bolt
  FLEE: 'flee', // running from them, tiring as he goes
  GONE: 'gone', // caught: vanished for the rest of the night
  HOME: 'home', // back to the camp before sunrise
  DISGUISED: 'disguised', // standing still as a copy of a tree near him (`disguise`), while nobody looked
  SNEAK: 'sneak', // walking, as himself and unseen, to the next spot he hides at, nearer the player (`goal`)
} as const;
export type DraugrState = (typeof DraugrState)[keyof typeof DraugrState];

/** Draugr as plain data. */
export interface Draugr extends Spot {
  h: number;
  state: DraugrState;
  /** s left in a pause, or of not seeing the player */
  t: number;
  /** how fast he moved this step (m/s) */
  speed: number;
  /** metres walked, for the renderer's steps */
  walked: number;
  /** where he's wandering to */
  goal: Spot;
  /** s he has moved less than a fifth of his step */
  stuckS: number;
  /** whether he's in a creep (true) or frozen between two (false), and the s left of it: he skulks in fits and starts */
  creeping: boolean;
  creepS: number;
  /** s left staring before he sidles, or sidling before he stares again */
  stareS: number;
  /** which way he sidles round the player: 1 sunwise as seen from above, −1 the other */
  side: 1 | -1;
  /** his wind, 0 to 1: full, he outruns you; spent, you catch him. It falls as he flees and comes back as he rests */
  wind: number;
  /** the heading he flees along, picked again every FLEE_REPICK_S */
  fleeH: number;
  /** the tree he stands as, an index into `DraugrDeps.trees`' triples; −1 when he's himself */
  disguise: number;
}

/** What Draugr reads from the world. */
export interface DraugrDeps {
  /** the woods he walks: a polygon, flat [x, z, ...] */
  woods: number[];
  collide(o: Spot, r: number): boolean; // pushes o out of solids, the trunks included; true when it hit one
  /** His disguise, left out where the deps don't give it (he then never hides): every tree drawn, flat
   *  [x, z, scale, ...], the woods' among them, */
  trees?: readonly number[];
  /** whether any player can see (x, z) now (senses.ts's seenByAny over their cameras), */
  seen?(x: number, z: number): boolean;
  /** whether he may stand as a tree at (x, z): off roads and paths, out of the water, clear of houses, */
  canHide?(x: number, z: number): boolean;
  /** whether tree `i` still stands: a tree a car snapped lies on the ground, and is no tree to copy nor one to keep
   *  clear of, */
  standing?(i: number): boolean;
  /** and whether he may copy tree `i`, standing: one whose crown hides his scarf would leave him no tell. Every
   *  standing tree, copyable or not, is a trunk he keeps TREE_GAP_M from */
  copyable?(i: number): boolean;
}

const SEE_M = 40; // he sees the player this far off, in every direction: he's the hunter (m)
const LOSE_S = 10; // and stops watching after this long without (s)
const FOLLOW_FROM_M = 26; // he follows a player who goes further than this (m),
const FOLLOW_TO_M = 20; // up to this far (m)
export const TOO_NEAR_M = 12; // and startles at one nearer than this (m)
const WANDER_MS = 0.9,
  FOLLOW_MS = 1.3,
  SKULK_MS = 0.8, // creeping: about two-thirds of the time, so a little slower than these on the whole
  HOME_MS = 1.0; // his speeds (m/s)
// The chase, for a player who runs at 8 m/s (player.ts, RUN_MS): fresh, he's a little faster than that; spent, a little
// slower, so the player who keeps after him for some fifteen seconds closes the gap, and one who walks never does.
const STARTLE_S = 0.35, // he freezes this long, facing you, before he bolts: the moment you see coming (s)
  STARTLE_SPREAD_S = 0.1; // give or take this much
const FLEE_FRESH_MS = RUN_MS * 1.1, // his speed with his wind full (m/s)
  FLEE_TIRED_MS = RUN_MS * 0.85; // and spent (m/s): it must stay under the run, or nobody catches him
const TIRE_S = 8, // a flight spends his wind in this long (s),
  RECOVER_S = 20; // and it comes back in this long at rest (s): a second chase soon after starts him tired
const CATCH_M = 1.2; // a player on foot this near catches him: their reach, his width and a hand (m),
export const CATCH_GRACE_S = 1; // once they've been on foot this long: not by jumping out of a car beside him (s)
export const FLEE_SAFE_M = 30; // he stops running this far from them, and turns to stare again (m)
const FLEE_REPICK_S = 0.25, // he picks the way he flees this often (s),
  FLEE_PROBE_M = 5, // trying this far ahead (m)
  FLEE_PROBES = 8; // along this many headings round him
const CREEP_S = 1,
  CREEP_SPREAD_S = 1.5, // a creep lasts 1 to 2.5 s,
  FREEZE_S = 0.5,
  FREEZE_SPREAD_S = 1.3; // and the freeze after it 0.5 to 1.8 s
const STARE_S = 2,
  STARE_SPREAD_S = 2.5, // he stares 2 to 4.5 s before he sidles,
  SIDLE_S = 3,
  SIDLE_SPREAD_S = 4, // and sidles 3 to 7 s before he stares again,
  SIDE_SWAP = 0.35, // turning back the way he came this share of the time
  SIDLE_KEEP = 0.3; // pulling towards the distance he started at by this share of what he's off it, a step
const WANDER_REACH_M = 40, // the next spot he wanders to is at most this far (m),
  WANDER_TRIES = 8,
  PAUSE_S = 3,
  PAUSE_SPREAD_S = 5; // and he pauses 3 to 8 s at each
/** The ring Knallen's lantern lights round the camp at night (m): a safe place, which Draugr never comes into. */
export const LANTERN_SAFE_M = 9;
const LEAVE_LIGHT_MS = 1.2, // how fast he slinks out of it at dusk (m/s),
  EXIT_PAST_M = 4; // to a spot this far past its edge (m)
export const HOME_BEFORE_RISE_H = 1 / 3; // he heads back to the camp this long before sunrise (h)
const FAR_M = 250; // with the player further than this, he stands where he is: nobody sees him (m)
const DRAUGR_R_M = 0.35; // how wide he collides (m)
const FLEE_TURN_RAD_S = 12; // he turns his back on you in a blink as he bolts (rad/s)
const TURN_RAD_S = 3,
  STUCK_S = 2,
  ARRIVED_M = 1;
// His disguise: first guesses, for systems-designer to own
const VIEW_CHECK_S = 0.2; // how often he asks whether anyone sees him (s): a ray or two per player
export const CHANGE_UNSEEN_S = 0.8; // he turns into a tree once nobody has looked at him for this long (s): a glance away will do,
const CREEP_UNSEEN_S = 1.5; // and creeps on to the next one after this long unlooked at as a tree (s)
export const HIDE_STEP_M = 6; // each creep is at most this long, towards the player (m),
export const HIDE_NEAREST_M = TOO_NEAR_M + 1; // but he hides no nearer than this, so the creep there doesn't startle him (m)
const STEP_SLACK_M = 1e-6; // a creep's length is checked give or take this: a full step's end can come out a hair over (m)
export const DISGUISED_NEAR_M = 8; // a player nearer than this to the tree startles him out of it: he bolts (m)
const COPY_REACH_M = 15; // he copies the nearest tree within this (m),
const TREE_GAP_M = 1.5; // and stands as one no nearer than this to another trunk (m): one tree too many, in a gap
const HIDE_RINGS_M = [2, 4] as const, // where his spot won't do, he tries rings this far round it (m),
  HIDE_RING_TRIES = 8; // this many spots on each
export const DISGUISE_COOLDOWN_S = 20; // after a bolt, he stays himself this long (s): one round of it at a time
const SNEAK_MS = 1.6; // his creep from tree to tree, unseen (m/s)
const CREEP_GAIN_M = 0.5; // each creep brings him at least this much nearer the player (m),
// and he walks on to within this of the spot he picked (m): well under CREEP_GAIN_M, so stopping short keeps him nearer
const SNEAK_ARRIVED_M = 0.25;
const TREE_CELL_M = 10; // the cells he finds trees in (m)

const _probe = { x: 0, z: 0 };
const _near = { i: -1, d: 0 };

/** Draugr in the woods: hidden by day, stalking by night. */
export class DraugrStalker {
  readonly draugr: Draugr = {
    x: DRAGEN_AT_CAMP.x,
    z: DRAGEN_AT_CAMP.z,
    h: 0,
    state: DraugrState.AWAY,
    t: 0,
    speed: 0,
    walked: 0,
    goal: { x: DRAGEN_AT_CAMP.x, z: DRAGEN_AT_CAMP.z },
    stuckS: 0,
    creeping: true,
    creepS: 0,
    stareS: 0,
    side: 1,
    wind: 1,
    fleeH: 0,
    disguise: -1,
  };
  private sidleAtM = 0; // the distance he keeps from the player while he sidles (m)
  private onFootS = 0; // how long the player has been on foot (s)
  private readonly g: DraugrDeps;
  private readonly rnd = makeRnd(1913); // his own stream (AGENTS.md, rule 5)
  // his disguise: whether anyone saw him at the last check, and how long nobody has (s), the s to the next check, and
  // the s left before he may hide again after a bolt
  private isSeen = true;
  private unseenS = 0;
  private checkS = 0;
  private cooldownS = 0;
  // where his creep set off from, and whether it is one (a first hide may go any way): he hides at its end only nearer
  private readonly sneakFrom = { x: 0, z: 0 };
  private isCreep = false;
  private readonly cells: TreeCells | null;
  // the trees he may copy: standing, and copyable
  private readonly copyable = (i: number) =>
    (!this.g.standing || this.g.standing(i)) && (!this.g.copyable || this.g.copyable(i));

  constructor(g: DraugrDeps) {
    this.g = g;
    this.cells = g.trees && g.seen ? treeCells(g.trees, g.woods) : null;
  }

  /** One step: `hour` is the clock's, `rise` and `set` the sun's that day (h), `player` where they are, or null when
   * there's nobody out to see (in a house, or caught), and `onFoot` whether they could catch him (not from a car). */
  update(hour: number, rise: number, set: number, player: Spot | null, onFoot: boolean, dt: number) {
    const d = this.draugr,
      out = hour >= set || hour < rise,
      home = out && hour < rise && hour >= rise - HOME_BEFORE_RISE_H;
    d.speed = 0;
    this.onFootS = onFoot ? this.onFootS + dt : 0;
    this.cooldownS = Math.max(0, this.cooldownS - dt);
    if (!out) {
      // daybreak: a tree someone still watches stays one till nobody looks, and never bolts, as he'd be out beside
      // Dragen at the camp; then it is gone, as he is
      if (d.state === DraugrState.DISGUISED) {
        this.look(dt);
        if (this.isSeen || !this.nobodyLooks()) return;
      }
      this.reset(DraugrState.AWAY);
      return;
    }
    if (d.state === DraugrState.AWAY) this.reset(DraugrState.WANDER); // dusk: he leaves the camp
    if (d.state === DraugrState.GONE) return; // caught: nowhere till daybreak
    if (d.state !== DraugrState.FLEE) d.wind = Math.min(1, d.wind + dt / RECOVER_S);
    this.look(dt);
    // a chase runs its course first: he heads home once it ends, 30 m off; a tree waits till nobody looks, but still
    // bolts from a player who walks up to it
    if (home && d.state === DraugrState.DISGUISED) {
      if (player && Math.hypot(player.x - d.x, player.z - d.z) < DISGUISED_NEAR_M) {
        this.bolt();
        return;
      }
      if (this.isSeen || !this.nobodyLooks()) return;
    }
    if (home && d.state !== DraugrState.STARTLE && d.state !== DraugrState.FLEE) {
      d.disguise = -1;
      d.state = DraugrState.HOME;
      this.walkTo(DRAGEN_AT_CAMP, HOME_MS, dt, false);
      return;
    }
    if (inLight(d.x, d.z)) {
      // at dusk, from his seat by Knallen: out of the lantern's light first, before anything else, to a spot past its
      // edge, and another if a tree is in the way
      if (inLight(d.goal.x, d.goal.z) || d.stuckS > STUCK_S / 2) this.pickExit();
      this.walkTo(d.goal, LEAVE_LIGHT_MS, dt, true);
      return;
    }
    const playerDistM = player ? Math.hypot(player.x - d.x, player.z - d.z) : Infinity;
    if (playerDistM > FAR_M) {
      d.state = DraugrState.WANDER;
      d.disguise = -1; // far past anyone's sight
      return;
    }
    if (d.state === DraugrState.HOME) d.state = DraugrState.WANDER; // a clock set back to the night: out again
    const p = player as Spot; // playerDistM is finite only with a player
    switch (d.state) {
      case DraugrState.WANDER:
        if (playerDistM < SEE_M) this.watch();
        else this.wander(dt);
        break;
      case DraugrState.WATCH:
      case DraugrState.SKULK:
        this.face(p, dt);
        if (playerDistM < TOO_NEAR_M) this.startle();
        else if (playerDistM <= SEE_M && this.mayHide()) this.hide(p, false);
        else if (playerDistM > SEE_M) {
          d.t -= dt;
          if (d.t <= 0) this.reset(DraugrState.WANDER);
        } else if (playerDistM > FOLLOW_FROM_M) d.state = DraugrState.FOLLOW;
        else {
          d.t = LOSE_S;
          d.stareS -= dt;
          if (d.stareS <= 0) this.stareOrSidle(playerDistM);
          else if (d.state === DraugrState.SKULK) this.sidle(p, playerDistM, dt);
        }
        break;
      case DraugrState.FOLLOW:
        if (playerDistM < TOO_NEAR_M) this.startle();
        else if (playerDistM <= SEE_M && this.mayHide()) this.hide(p, false);
        else if (playerDistM <= FOLLOW_TO_M || playerDistM > SEE_M) this.watch();
        else if (this.creep(dt)) this.walkTo(p, FOLLOW_MS, dt, true);
        else this.face(p, dt); // frozen mid-creep, looking at you
        break;
      case DraugrState.DISGUISED:
        if (playerDistM < DISGUISED_NEAR_M) this.bolt();
        else if (playerDistM > SEE_M) {
          d.t -= dt; // you went: once you're long gone, and nobody looks, he steps out and wanders again
          if (d.t <= 0 && !this.isSeen && this.nobodyLooks()) {
            d.disguise = -1;
            this.reset(DraugrState.WANDER);
          }
        } else {
          d.t = LOSE_S;
          if (this.unseenS >= CREEP_UNSEEN_S && playerDistM > HIDE_NEAREST_M + 1) this.hide(p, true);
        }
        break;
      case DraugrState.SNEAK:
        d.t -= dt;
        if (playerDistM < TOO_NEAR_M) this.startle();
        else if (this.isSeen)
          this.watch(); // caught mid-creep: he freezes and stares
        else if (Math.hypot(d.goal.x - d.x, d.goal.z - d.z) < SNEAK_ARRIVED_M || d.stuckS > STUCK_S || d.t <= 0) {
          if (!this.nobodyLooks()) this.watch();
          else if (!this.creptNearer(p) || !this.disguiseAt(p)) {
            this.unseenS = 0; // the spot won't do after all: he watches, and looks for another next time unseen
            this.watch();
          }
        } else this.walkTo(d.goal, SNEAK_MS, dt, true);
        break;
      case DraugrState.STARTLE:
      case DraugrState.FLEE:
        if (this.onFootS >= CATCH_GRACE_S && playerDistM < CATCH_M) {
          d.state = DraugrState.GONE;
          break;
        }
        if (d.state === DraugrState.STARTLE) {
          this.face(p, dt);
          d.t -= dt;
          if (d.t <= 0) {
            d.state = DraugrState.FLEE;
            d.t = 0;
          }
        } else if (playerDistM >= FLEE_SAFE_M) this.watch();
        else this.flee(p, dt);
        break;
    }
  }

  // whether anyone sees him, asked every VIEW_CHECK_S while it matters: while he watches, follows or hides
  private look(dt: number) {
    const d = this.draugr,
      { seen } = this.g;
    if (!this.cells || !seen || !HIDING_STATES.has(d.state)) {
      this.isSeen = true; // so nothing counts as unseen once it matters again
      this.unseenS = 0;
      this.checkS = 0;
      return;
    }
    this.checkS -= dt;
    if (this.checkS <= 0) {
      this.checkS = VIEW_CHECK_S;
      this.isSeen = seen(d.x, d.z);
    }
    this.unseenS = this.isSeen ? 0 : this.unseenS + dt;
  }

  // whether anyone sees him, asked afresh just before he changes: the last check can be VIEW_CHECK_S old, and a camera
  // that swung onto him since would see the change
  private nobodyLooks() {
    const d = this.draugr;
    this.isSeen = this.g.seen ? this.g.seen(d.x, d.z) : true;
    this.checkS = VIEW_CHECK_S;
    if (this.isSeen) this.unseenS = 0;
    return !this.isSeen;
  }

  // walked at: the tree turns back into him in front of you, the one change anyone sees, and he bolts
  private bolt() {
    this.draugr.disguise = -1;
    this.cooldownS = DISGUISE_COOLDOWN_S;
    this.startle();
  }

  // whether he may turn into a tree now: nobody has looked at him for a while, and he isn't just out of one
  private mayHide() {
    return this.cells !== null && this.cooldownS <= 0 && this.unseenS >= CHANGE_UNSEEN_S;
  }

  // to a tree: where he stands, if it will do and `onward` is false, or else at a spot nearby, `onward` one a creep
  // nearer the player, walked to as himself
  private hide(p: Spot, onward: boolean) {
    const d = this.draugr,
      gap = Math.hypot(p.x - d.x, p.z - d.z),
      step = onward ? Math.min(HIDE_STEP_M, gap - HIDE_NEAREST_M) : 0,
      cx = d.x + ((p.x - d.x) / gap) * step,
      cz = d.z + ((p.z - d.z) / gap) * step;
    if (!this.nobodyLooks()) return;
    if (!onward && this.disguiseAt(p)) return;
    if (!this.hideSpotNear(cx, cz, p, onward ? gap : Infinity)) {
      this.unseenS = 0; // nowhere will do: he goes on as he was, and tries again after the next while unlooked at
      return;
    }
    d.disguise = -1;
    d.state = DraugrState.SNEAK;
    d.stuckS = 0;
    // as long as the walk takes, and STUCK_S more: sliding along something by the goal is no stop, and never arrives
    d.t = Math.hypot(d.goal.x - d.x, d.goal.z - d.z) / SNEAK_MS + STUCK_S;
    this.sneakFrom.x = d.x;
    this.sneakFrom.z = d.z;
    this.isCreep = onward;
  }

  // whether where his creep ended is nearer the player than where it set off, as the goal was: stuck short of it, or a
  // player who moved, can leave him where he was, and a tree there would be the one he left
  private creptNearer(p: Spot) {
    const d = this.draugr;
    return !this.isCreep || dist(this.sneakFrom, p) - dist(d, p) >= CREEP_GAIN_M - SNEAK_ARRIVED_M;
  }

  // a spot to hide at near (cx, cz), into his goal: the spot itself first, then rings round it. A creep (`fromM`, the
  // player's distance from him now, finite) takes him at least a metre and at most HIDE_STEP_M, and only nearer them,
  // never sideways or back: a ring spot off a full step's end would otherwise be a longer one
  private hideSpotNear(cx: number, cz: number, p: Spot, fromM: number) {
    const d = this.draugr,
      creep = fromM < Infinity,
      walk = (x: number, z: number) => Math.hypot(x - d.x, z - d.z),
      fits = (x: number, z: number) =>
        !(
          creep &&
          (walk(x, z) < ARRIVED_M ||
            walk(x, z) > HIDE_STEP_M + STEP_SLACK_M ||
            Math.hypot(x - p.x, z - p.z) > fromM - CREEP_GAIN_M)
        ) && this.canHideAt(x, z, p) >= 0;
    if (fits(cx, cz)) {
      d.goal.x = cx;
      d.goal.z = cz;
      return true;
    }
    for (const r of HIDE_RINGS_M)
      for (let k = 0; k < HIDE_RING_TRIES; k++) {
        const a = d.h + (k / HIDE_RING_TRIES) * Math.PI * 2,
          x = cx + Math.sin(a) * r,
          z = cz - Math.cos(a) * r;
        if (!fits(x, z)) continue;
        d.goal.x = x;
        d.goal.z = z;
        return true;
      }
    return false;
  }

  // he becomes the tree nearest him, if where he stands will do; false if it won't
  private disguiseAt(p: Spot) {
    const d = this.draugr,
      tree = this.canHideAt(d.x, d.z, p);
    if (tree < 0) return false;
    d.disguise = tree;
    d.state = DraugrState.DISGUISED;
    d.t = LOSE_S;
    this.unseenS = 0;
    return true;
  }

  // the tree he'd copy standing at (x, z), or −1 where he can't hide: in the woods, out of the light, off paths and
  // roads, in a gap between trunks, with a tree to copy in reach and the player no nearer than HIDE_NEAREST_M
  private canHideAt(x: number, z: number, p: Spot): number {
    const { cells, g } = this;
    if (!cells || !g.trees || Math.hypot(p.x - x, p.z - z) < HIDE_NEAREST_M) return -1;
    if (!pointInPolygon(g.woods, x, z) || inLight(x, z) || (g.canHide && !g.canHide(x, z))) return -1;
    nearestTree(cells, g.trees, x, z, TREE_GAP_M, g.standing, _near);
    if (_near.i >= 0 && _near.d < TREE_GAP_M) return -1; // inside another tree, copyable or not
    nearestTree(cells, g.trees, x, z, COPY_REACH_M, this.copyable, _near);
    return _near.i;
  }

  private startle() {
    const d = this.draugr;
    d.state = DraugrState.STARTLE;
    d.t = STARTLE_S + (this.rnd() * 2 - 1) * STARTLE_SPREAD_S;
  }

  // a stride away from `p`, as fast as his wind lets him: along the heading through the woods, out of the light, that
  // leads furthest from them, picked again every FLEE_REPICK_S, so the treeline turns him rather than stops him
  private flee(p: Spot, dt: number) {
    const d = this.draugr;
    d.t -= dt;
    if (d.t <= 0) {
      d.t = FLEE_REPICK_S;
      const away = Math.atan2(d.x - p.x, -(d.z - p.z));
      let best = -Infinity;
      d.fleeH = away;
      for (let i = 0; i < FLEE_PROBES; i++) {
        const h = away + (i / FLEE_PROBES) * Math.PI * 2,
          x = d.x + Math.sin(h) * FLEE_PROBE_M,
          z = d.z - Math.cos(h) * FLEE_PROBE_M;
        if (!pointInPolygon(this.g.woods, x, z) || inLight(x, z)) continue;
        const gap = Math.hypot(x - p.x, z - p.z);
        if (gap > best) {
          best = gap;
          d.fleeH = h;
        }
      }
    }
    const speed = FLEE_TIRED_MS + (FLEE_FRESH_MS - FLEE_TIRED_MS) * d.wind;
    d.wind = Math.max(0, d.wind - dt / TIRE_S);
    d.h = wrap(d.h + wrap(d.fleeH - d.h) * Math.min(1, dt * FLEE_TURN_RAD_S));
    this.step(d.fleeH, speed * dt, dt, true);
  }

  private reset(state: DraugrState) {
    const d = this.draugr;
    d.state = state;
    d.t = 0;
    d.stuckS = 0;
    d.disguise = -1;
    if (state === DraugrState.AWAY) {
      d.x = d.goal.x = DRAGEN_AT_CAMP.x;
      d.z = d.goal.z = DRAGEN_AT_CAMP.z;
    }
  }

  private watch() {
    const d = this.draugr;
    d.state = DraugrState.WATCH;
    d.t = LOSE_S;
    d.stareS = STARE_S + this.rnd() * STARE_SPREAD_S;
  }

  // from staring to sidling round the player, now this way and now that, or back to staring
  private stareOrSidle(playerDistM: number) {
    const d = this.draugr;
    if (d.state === DraugrState.SKULK) {
      this.watch();
      return;
    }
    d.state = DraugrState.SKULK;
    d.stareS = SIDLE_S + this.rnd() * SIDLE_SPREAD_S;
    if (this.rnd() < SIDE_SWAP) d.side = d.side === 1 ? -1 : 1;
    this.sidleAtM = playerDistM;
    d.creeping = true;
    d.creepS = CREEP_S + this.rnd() * CREEP_SPREAD_S;
  }

  // a creep sideways round the player, facing them, holding the distance he started at; blocked, he goes the other way
  private sidle(p: Spot, playerDistM: number, dt: number) {
    const d = this.draugr;
    if (!this.creep(dt)) return;
    const ux = (d.x - p.x) / playerDistM,
      uz = (d.z - p.z) / playerDistM,
      pull = (this.sidleAtM - playerDistM) * SIDLE_KEEP,
      // the tangent round the player, (−uz, ux) turned by side, with a pull back to the distance he keeps
      tx = -uz * d.side + ux * pull,
      tz = ux * d.side + uz * pull;
    this.step(Math.atan2(tx, -tz), SKULK_MS * dt, dt, true);
    if (d.stuckS > STUCK_S / 2) {
      d.side = d.side === 1 ? -1 : 1;
      d.stuckS = 0;
    }
  }

  // the fits and starts of his skulking: true while he's in a creep, false while he's frozen between two
  private creep(dt: number): boolean {
    const d = this.draugr;
    d.creepS -= dt;
    if (d.creepS <= 0) {
      d.creeping = !d.creeping;
      d.creepS = d.creeping ? CREEP_S + this.rnd() * CREEP_SPREAD_S : FREEZE_S + this.rnd() * FREEZE_SPREAD_S;
    }
    return d.creeping;
  }

  // to a spot in the woods within reach, pausing at each
  private wander(dt: number) {
    const d = this.draugr;
    if (d.t > 0) {
      d.t -= dt;
      return;
    }
    if (Math.hypot(d.goal.x - d.x, d.goal.z - d.z) < ARRIVED_M || d.stuckS > STUCK_S) {
      this.pickGoal();
      d.t = PAUSE_S + this.rnd() * PAUSE_SPREAD_S;
      d.stuckS = 0;
      return;
    }
    if (this.creep(dt)) this.walkTo(d.goal, WANDER_MS, dt, true);
  }

  // a spot just past the lantern's light, in the woods, the way he leaves it
  private pickExit() {
    const d = this.draugr;
    d.stuckS = 0;
    for (let i = 0; i < WANDER_TRIES; i++) {
      const a = this.rnd() * Math.PI * 2,
        x = CAMP.x + Math.sin(a) * (LANTERN_SAFE_M + EXIT_PAST_M),
        z = CAMP.z - Math.cos(a) * (LANTERN_SAFE_M + EXIT_PAST_M);
      // the last try taken anyway, so a camp outside any mapped woods can't keep him in the light
      if (!pointInPolygon(this.g.woods, x, z) && i < WANDER_TRIES - 1) continue;
      d.goal.x = x;
      d.goal.z = z;
      return;
    }
  }

  private pickGoal() {
    const d = this.draugr;
    for (let i = 0; i < WANDER_TRIES; i++) {
      const a = this.rnd() * Math.PI * 2,
        r = WANDER_REACH_M * Math.sqrt(this.rnd()),
        x = d.x + Math.sin(a) * r,
        z = d.z - Math.cos(a) * r;
      if (!pointInPolygon(this.g.woods, x, z) || inLight(x, z)) continue;
      d.goal.x = x;
      d.goal.z = z;
      return;
    }
  }

  private face(p: Spot, dt: number) {
    const d = this.draugr;
    d.h = wrap(d.h + wrap(Math.atan2(p.x - d.x, -(p.z - d.z)) - d.h) * Math.min(1, dt * TURN_RAD_S));
  }

  // a step towards `to`; in the woods only when `woods`, else anywhere he can stand
  private walkTo(to: Spot, speed: number, dt: number, woods: boolean) {
    const d = this.draugr,
      dx = to.x - d.x,
      dz = to.z - d.z,
      far = Math.hypot(dx, dz);
    if (far < 0.05) return;
    const want = Math.atan2(dx, -dz);
    d.h = wrap(d.h + wrap(want - d.h) * Math.min(1, dt * TURN_RAD_S));
    this.step(want, Math.min(speed * dt, far), dt, woods);
  }

  // a step of `len` m along heading `a`, or turned a little where that's blocked
  private step(a: number, len: number, dt: number, woods: boolean) {
    const d = this.draugr,
      ox = d.x,
      oz = d.z,
      // kept in the woods once in them; one who isn't (a clock set back on his walk home) may step anywhere, back in
      keepIn = woods && pointInPolygon(this.g.woods, ox, oz),
      // and out of the lantern's light once out of it: only his walk home before dawn goes back in
      keepOut = woods && !inLight(ox, oz);
    for (const turn of SLIDE_TURNS) {
      slideProbe(_probe, ox, oz, a, turn, len);
      if (!allowed(_probe, keepIn, keepOut, this.g.woods)) continue;
      this.g.collide(_probe, DRAUGR_R_M);
      if (!allowed(_probe, keepIn, keepOut, this.g.woods)) continue; // pushed out of the woods, or into the light
      d.x = _probe.x;
      d.z = _probe.z;
      break;
    }
    const moved = Math.hypot(d.x - ox, d.z - oz);
    d.stuckS = moved < len * 0.2 ? d.stuckS + dt : 0;
    d.speed = moved / dt;
    d.walked += moved;
  }
}

/** The mapped woods (flat [x, z, ...] outlines) that hold `at`, or null. */
export function woodsAt(woods: readonly number[][], at: Spot): number[] | null {
  return woods.find(p => pointInPolygon(p, at.x, at.z)) ?? null;
}

// the states in which he may hide, or is hiding: those in which he has seen the player and keeps an eye on them
const HIDING_STATES: ReadonlySet<DraugrState> = new Set([
  DraugrState.WATCH,
  DraugrState.SKULK,
  DraugrState.FOLLOW,
  DraugrState.DISGUISED,
  DraugrState.SNEAK,
]);

/** The trees of his woods by TREE_CELL_M cell, made once: indices into the trees' triples. */
interface TreeCells {
  x0: number;
  z0: number;
  cols: number;
  rows: number;
  cells: number[][];
}

// the trees in (and just round) the woods' outline, by cell, so the nearest is found without looking at every tree
function treeCells(trees: readonly number[], woods: readonly number[]): TreeCells {
  const [bx0, bz0, bx1, bz1] = boxOf(woods),
    x0 = bx0 - COPY_REACH_M,
    z0 = bz0 - COPY_REACH_M,
    cols = Math.max(1, Math.ceil((bx1 - bx0 + 2 * COPY_REACH_M) / TREE_CELL_M)),
    rows = Math.max(1, Math.ceil((bz1 - bz0 + 2 * COPY_REACH_M) / TREE_CELL_M)),
    cells: number[][] = Array.from({ length: cols * rows }, () => []);
  for (let i = 0; i * 3 < trees.length; i++) {
    const cx = Math.floor((trees[i * 3] - x0) / TREE_CELL_M),
      cz = Math.floor((trees[i * 3 + 1] - z0) / TREE_CELL_M);
    if (cx >= 0 && cz >= 0 && cx < cols && cz < rows) cells[cz * cols + cx].push(i);
  }
  return { x0, z0, cols, rows, cells };
}

// the tree nearest (x, z) within `reachM` that passes `pick`, into `out` (its index, or −1, and its distance, m); ties to the lower index
function nearestTree(
  c: TreeCells,
  trees: readonly number[],
  x: number,
  z: number,
  reachM: number,
  pick: ((i: number) => boolean) | undefined,
  out: { i: number; d: number },
) {
  out.i = -1;
  out.d = Infinity;
  const ax = Math.max(0, Math.floor((x - reachM - c.x0) / TREE_CELL_M)),
    bx = Math.min(c.cols - 1, Math.floor((x + reachM - c.x0) / TREE_CELL_M)),
    az = Math.max(0, Math.floor((z - reachM - c.z0) / TREE_CELL_M)),
    bz = Math.min(c.rows - 1, Math.floor((z + reachM - c.z0) / TREE_CELL_M));
  for (let cz = az; cz <= bz; cz++)
    for (let cx = ax; cx <= bx; cx++)
      for (const i of c.cells[cz * c.cols + cx]) {
        const d = Math.hypot(trees[i * 3] - x, trees[i * 3 + 1] - z);
        if (d <= reachM && (d < out.d || (d === out.d && i < out.i)) && (!pick || pick(i))) {
          out.i = i;
          out.d = d;
        }
      }
}

/** Whether (x, z) is in the ring Knallen's lantern lights round the camp at night. */
const inLight = (x: number, z: number) => Math.hypot(x - CAMP.x, z - CAMP.z) < LANTERN_SAFE_M;

// whether Draugr may step to `at`: into the woods when he's kept in them, and not into the light when he's kept out of it
const allowed = (at: Spot, keepIn: boolean, keepOut: boolean, woods: number[]) =>
  (!keepIn || pointInPolygon(woods, at.x, at.z)) && (!keepOut || !inLight(at.x, at.z));
