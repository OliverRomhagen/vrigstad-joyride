// Knallen's round (docs/plans/npc-drafts/knallen.md, "The round"): the pedlar and Dragen walk the village by day, from
// their camp at the edge of the woods to a few stops and back, and at night Knallen keeps the camp while Dragen, as
// Draugr, walks the woods alone. Plain data and rules, no three.js or DOM: render/knallen-meshes.ts draws them.
//
// The day is a timeline worked out from the date: which stops, in which order, and the walks between them along the
// paths (#1232's walking routes), planned once a date. Where the two are is then a function of the hour, so every player
// on the same day finds them in the same place, as one village needs (docs/multiplayer.md), and `time 16:30` just puts
// them where they'd be. Draugr answers to the player, so he alone keeps state of his own, from a stream of his own.
import { ROAD_WIDTH_M, RoadClass } from '#world/data';
import { wrap } from '#world/math';
import { pointInPolygon } from '#world/polygon';
import { makeRnd, type Rnd } from '#world/random';
import { nodeKey, type Point, type RoadLine } from '#world/roads';
import { buildRoadGraph, planRoute, type RoadGraph, RouteMode } from '#world/route';

/** A spot on the ground (m). */
export type Spot = { x: number; z: number };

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

/** Their camp, just inside the woods north-west of the village, 9 m off the road: where a luffare sleeps. */
export const CAMP: Readonly<Spot> = { x: -152, z: -348 };

/** What Knallen is doing. */
export const KnallenActivity = {
  CAMP: 'camp', // at the camp: the night, and the morning before he breaks it
  WALK: 'walk', // on the way to a stop or home
  STOP: 'stop', // at a stop, selling
} as const;
export type KnallenActivity = (typeof KnallenActivity)[keyof typeof KnallenActivity];

export const WALK_MS = 1.1; // a man under a pack taller than he is (m/s)
const BREAK_CAMP_H = 0.5; // he sets off this long after sunrise (h),
export const EARLIEST_START_H = 7; // and never before this hour: a midsummer sun is up before four
const MAX_STOPS = 3;
const MIN_STOP_H = 0.5; // a stop shorter than this isn't worth setting the shop out for (h)
const VERGE_M = 1.2; // how far off the carriageway's edge they walk (m), on a street or bigger; on a track or a path, its middle
const DRAGEN_BEHIND_M = 2.2; // by day Dragen walks this far behind Knallen (m),
const DRAGEN_ASIDE_M = 0.9; // and this far to his right, away from the road (m): beside him where they stand, and
// falling back to the step behind over the first metres of a walk and catching up over the last, so he never jumps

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
export const KNALLEN_AT_CAMP = campSpot(-DRAGEN_ASIDE_M / 2, 0);
/** Dragen's chopping block, at Knallen's right: where Draugr leaves from at dusk and comes back to before dawn, so the
 * one turns into the other in place. */
export const DRAGEN_AT_CAMP = campSpot(DRAGEN_ASIDE_M / 2, 0);
/** The fireplace before them. */
export const FIRE_AT_CAMP = campSpot(0, FIRE_AHEAD_M);

/** One walk of the day: its points from the stop it leaves to the one it reaches, and the distance along them (m). */
interface Walk {
  pts: Point[];
  cum: number[];
  len: number;
}

/** A piece of the day's timeline, from `fromH` to `toH`: at a stop (or the camp), or walking. */
interface Piece {
  fromH: number;
  toH: number;
  activity: KnallenActivity;
  stop: RoundStop | null; // at a stop, or walking to it; null for the camp
  walk: Walk | null;
}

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

const MITRE_MIN_COS = 0.5; // a corner's offset grows by 1 / cos(half its turn), up to twice the verge at a hairpin

/** The key of the road piece from `from` to `to`, as roadClassesOf files it: the one place its format is written. */
const pieceKey = (from: Point, to: Point) => `${nodeKey(from)}|${nodeKey(to)}`;

/** The class of each road piece, by the keys of its two ends, both ways round: which road a route's segment runs on. */
export function roadClassesOf(lines: readonly RoadLine[]): Map<string, RoadClass> {
  const out = new Map<string, RoadClass>();
  for (const r of lines)
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1],
        b = r.p[i];
      // a piece two roads share takes the bigger (a lower class), whose verge is the wider
      for (const k of [pieceKey(a, b), pieceKey(b, a)])
        out.set(k, Math.min(out.get(k) ?? RoadClass.PATH, r.c) as RoadClass);
    }
  return out;
}

/** A route's road vertices moved to the right of the way they're walked, past the carriageway's edge, by the widest
 * street on either side of each: along the mitre of its two segments' right-hand normals, as far as keeps both
 * segments that far off their centrelines, and no more than twice that at a hairpin. `classes` is roadClassesOf's. */
export function toVerge(route: readonly Point[], classes: ReadonlyMap<string, RoadClass>): Point[] {
  const segs = route.slice(1).map((p, i) => {
    const q = route[i],
      dx = p[0] - q[0],
      dz = p[1] - q[1],
      len = Math.hypot(dx, dz) || 1,
      c = classes.get(pieceKey(q, p)) ?? RoadClass.PATH;
    // right of the way walked: with x east and z south, (−dz, dx) turns a heading a quarter clockwise
    return { nx: -dz / len, nz: dx / len, m: c <= RoadClass.SERVICE ? ROAD_WIDTH_M[c] / 2 + VERGE_M : 0 };
  });
  return route.map((p, i) => {
    const a = segs[i - 1] ?? segs[i],
      b = segs[i] ?? segs[i - 1];
    if (!a || !b) return p;
    const m = Math.max(a.m, b.m),
      bx = a.nx + b.nx,
      bz = a.nz + b.nz,
      bl = Math.hypot(bx, bz);
    if (!m || bl < 1e-6) return p;
    // the mitre: along the bisector, m / cos(half the turn), which is bl / 2
    const k = m / Math.max(bl / 2, MITRE_MIN_COS) / bl;
    return [p[0] + bx * k, p[1] + bz * k];
  });
}

/** Plans each date's round once, and says where the two are at an hour of it. */
export class KnallenRound {
  private readonly g: RoundDeps;
  private graph: RoadGraph | null = null; // built the first time a round is planned
  private day: DayRound | null = null;
  private readonly walks = new Map<string, Walk>(); // a walk between two spots, planned once whatever the date
  private classes: Map<string, RoadClass> | null = null; // each road piece's class, by its two ends: made with the graph

  constructor(g: RoundDeps) {
    this.g = g;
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
    let piece: Piece | undefined;
    for (const p of day.pieces) if (hour >= p.fromH && hour < p.toH) piece = p;
    if (!piece || out.night) {
      this.stand(out, KNALLEN_AT_CAMP, KnallenActivity.CAMP, null, CAMP_H);
      return out;
    }
    const { walk } = piece;
    if (!walk) {
      this.stand(
        out,
        piece.stop ? ROUND_STOPS[piece.stop] : KNALLEN_AT_CAMP,
        piece.activity,
        piece.stop,
        standHeading(day, piece),
      );
      return out;
    }
    const s = ((hour - piece.fromH) / (piece.toH - piece.fromH)) * walk.len;
    pointAlong(walk, s, out);
    out.activity = KnallenActivity.WALK;
    out.stop = piece.stop;
    out.walked = s;
    // Dragen a step behind on the same way, so he follows round corners, and to its outside; beside him where the walk
    // starts and ends, where they stand
    const behind = pointAlong(walk, s - Math.min(DRAGEN_BEHIND_M, s, walk.len - s), _behind),
      // his side turns from the way they stood to the way they walk over the first metres, and to the way they'll
      // stand over the last, so he never swings across in a step
      i = day.pieces.indexOf(piece),
      from = Math.min(1, s / DRAGEN_BEHIND_M),
      to = Math.min(1, (walk.len - s) / DRAGEN_BEHIND_M),
      startH = standHeading(day, day.pieces[i - 1]),
      endH = standHeading(day, day.pieces[i + 1]),
      side = wrap(behind.h + wrap(startH - behind.h) * (1 - from) + wrap(endH - behind.h) * (1 - to));
    out.dragen.x = behind.x + Math.cos(side) * DRAGEN_ASIDE_M;
    out.dragen.z = behind.z + Math.sin(side) * DRAGEN_ASIDE_M;
    out.dragen.h = behind.h;
    return out;
  }

  // Knallen standing at `at`, facing `h`, with Dragen at his right
  private stand(out: RoundPose, at: Spot, activity: KnallenActivity, stop: RoundStop | null, h: number) {
    out.x = at.x;
    out.z = at.z;
    out.h = h;
    out.activity = activity;
    out.stop = stop;
    out.walked = 0;
    out.dragen.x = at.x + Math.cos(h) * DRAGEN_ASIDE_M;
    out.dragen.z = at.z + Math.sin(h) * DRAGEN_ASIDE_M;
    out.dragen.h = h;
  }

  private plan(key: number, rise: number, set: number, rnd: Rnd): DayRound {
    const start = Math.max(rise + BREAK_CAMP_H, EARLIEST_START_H),
      // the day's stops: shuffled by the date, then walked nearest first, so the round doesn't cross itself
      shuffled = STOP_IDS.map(id => ({ id, r: rnd() }))
        .sort((a, b) => a.r - b.r)
        .map(s => s.id);
    for (let n = Math.min(MAX_STOPS, shuffled.length); n > 0; n--) {
      const stops = nearestFirst(shuffled.slice(0, n)),
        spots: Spot[] = [KNALLEN_AT_CAMP, ...stops.map(id => ROUND_STOPS[id]), KNALLEN_AT_CAMP],
        walks = spots.slice(1).map((to, i) => this.walkBetween(spots[i], to)),
        walkH = walks.reduce((sum, w) => sum + w.len, 0) / WALK_MS / 3600,
        stopH = (set - start - walkH) / n;
      if (stopH < MIN_STOP_H) continue;
      // the camp until he sets off; then a walk and a stop in turn; the last walk ends at the camp as the sun sets
      const pieces: Piece[] = [{ fromH: 0, toH: start, activity: KnallenActivity.CAMP, stop: null, walk: null }];
      let h = start;
      walks.forEach((walk, i) => {
        const toH = h + walk.len / WALK_MS / 3600,
          stop = stops[i] ?? null;
        pieces.push({ fromH: h, toH, activity: KnallenActivity.WALK, stop, walk });
        h = toH;
        if (stop) {
          pieces.push({ fromH: h, toH: h + stopH, activity: KnallenActivity.STOP, stop, walk: null });
          h += stopH;
        }
      });
      pieces.push({ fromH: h, toH: 24, activity: KnallenActivity.CAMP, stop: null, walk: null });
      return { key, stops, pieces, rise, set };
    }
    // a day too short for even one stop: he keeps the camp
    return {
      key,
      stops: [],
      pieces: [{ fromH: 0, toH: 24, activity: KnallenActivity.CAMP, stop: null, walk: null }],
      rise,
      set,
    };
  }

  // the way from `a` to `b` along the paths, kept to the verge: straight from `a` onto the nearest road and from the last
  // road vertex to `b`, which stay where they are, so the walk meets the stops exactly
  private walkBetween(a: Spot, b: Spot): Walk {
    const k = `${a.x},${a.z}>${b.x},${b.z}`,
      known = this.walks.get(k);
    if (known) return known;
    this.classes ??= roadClassesOf(this.g.lines);
    this.graph ??= pedlarsGraph(buildRoadGraph(this.g.lines, RouteMode.WALK), this.classes, this.g.woods);
    const route = planRoute(this.graph, [a.x, a.z], [b.x, b.z]) ?? [],
      pts: Point[] = [[a.x, a.z], ...toVerge(route, this.classes), [b.x, b.z]],
      cum = [0];
    for (let i = 1; i < pts.length; i++)
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const walk = { pts, cum, len: cum[cum.length - 1] };
    this.walks.set(k, walk);
    return walk;
  }
}

/** `graph` with each way weighed by what it costs a pedlar (ROAD_COST and the rest): through the woods, round the
 * village. `classes` is roadClassesOf's. */
function pedlarsGraph(
  graph: RoadGraph,
  classes: ReadonlyMap<string, RoadClass>,
  woods: readonly number[][],
): RoadGraph {
  const boxes = woods.map(boxOf),
    inWoods = (x: number, z: number) =>
      woods.some((w, i) => {
        const [x0, z0, x1, z1] = boxes[i];
        return x >= x0 && x <= x1 && z >= z0 && z <= z1 && pointInPolygon(w, x, z);
      }),
    { pos } = graph,
    adj = graph.adj.map((ways, a) =>
      ways.map(({ to, w }) => {
        const mx = (pos[a][0] + pos[to][0]) / 2,
          mz = (pos[a][1] + pos[to][1]) / 2,
          road = classes.get(pieceKey(pos[a], pos[to])) ?? RoadClass.PATH,
          cost =
            (inWoods(mx, mz) ? IN_WOODS_COST : ROAD_COST[road]) *
            (Math.hypot(mx - CENTRE.x, mz - CENTRE.z) < CENTRE_R_M ? CENTRE_COST : 1);
        return { to, w: w * cost };
      }),
    );
  return { pos, adj, segs: graph.segs };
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

const _behind = { x: 0, z: 0, h: 0 },
  _arrived = { x: 0, z: 0, h: 0 }; // arrivalHeading's own, so it can't move a point being worked out

// the point `s` metres along `walk`, and the heading there, into `out`
function pointAlong(walk: Walk, s: number, out: { x: number; z: number; h: number }) {
  const { pts, cum } = walk;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < s) i++;
  const [ax, az] = pts[i - 1],
    [bx, bz] = pts[Math.min(i, pts.length - 1)],
    seg = cum[i] - cum[i - 1],
    t = seg > 0 ? Math.min(1, Math.max(0, (s - cum[i - 1]) / seg)) : 1;
  out.x = ax + (bx - ax) * t;
  out.z = az + (bz - az) * t;
  if (bx !== ax || bz !== az) out.h = Math.atan2(bx - ax, -(bz - az));
  return out;
}

// the heading he arrived at a stop with, along the end of the walk before it, so he stands as he came
function arrivalHeading(day: DayRound, piece: Piece): number {
  const before = day.pieces[day.pieces.indexOf(piece) - 1];
  return before?.walk ? pointAlong(before.walk, before.walk.len, _arrived).h : 0;
}

// the way he faces standing through `piece`: over the fire to the village at the camp, with Dragen's seat (Draugr's,
// DRAGEN_AT_CAMP) at his right, and at a stop as he came
function standHeading(day: DayRound, piece: Piece | undefined): number {
  return piece?.stop && !piece.walk ? arrivalHeading(day, piece) : CAMP_H;
}

// `ids` in the order a man walking from the camp to the nearest one not yet visited takes them
function nearestFirst(ids: RoundStop[]): RoundStop[] {
  const left = [...ids],
    out: RoundStop[] = [];
  let at: Spot = CAMP;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++)
      if (dist(at, ROUND_STOPS[left[i]]) < dist(at, ROUND_STOPS[left[best]])) best = i;
    const [id] = left.splice(best, 1);
    out.push(id);
    at = ROUND_STOPS[id];
  }
  return out;
}

const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- Draugr: Dragen after dark, in the woods ----------
// From the ai-programmer agent's design. He skulks: wandering the woods by the camp in creeps and freezes, and seeing
// the player he stops dead and stares, then sidles round them at the same distance, still staring, and stops to stare
// again; when they go, he follows at a distance, in fits and starts; when they come close, he backs away, facing them.
// Knallen's lantern is the safe place: Draugr leaves its light at dusk and never comes back into it before dawn, so
// whoever stands by Knallen at night sees him only at the edge of it. Out of the woods
// he never goes: a player outside them sees him stop at the treeline and watch, which is the point. He never attacks in
// this first version. Before sunrise he walks back to the camp, to where Dragen sits by day.

/** What Draugr is doing. */
export const DraugrState = {
  AWAY: 'away', // by day: he's Dragen, at Knallen's side
  WANDER: 'wander',
  WATCH: 'watch', // stopped dead, staring
  SKULK: 'skulk', // sidling round the player at the same distance, still staring, a few creeps at a time
  FOLLOW: 'follow',
  WITHDRAW: 'withdraw',
  HOME: 'home', // back to the camp before sunrise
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
}

/** What Draugr reads from the world. */
export interface DraugrDeps {
  /** the woods he walks: a polygon, flat [x, z, ...] */
  woods: number[];
  collide(o: Spot, r: number): boolean; // pushes o out of solids, the trunks included; true when it hit one
}

const SEE_M = 40; // he sees the player this far off, in every direction: he's the hunter (m)
const LOSE_S = 10; // and stops watching after this long without (s)
const FOLLOW_FROM_M = 26; // he follows a player who goes further than this (m),
const FOLLOW_TO_M = 20; // up to this far (m)
export const TOO_NEAR_M = 12; // and backs away from one nearer than this (m),
const BACK_TO_M = 25; // to this far (m)
const WANDER_MS = 0.9,
  FOLLOW_MS = 1.3,
  SKULK_MS = 0.8, // creeping: about two-thirds of the time, so a little slower than these on the whole
  WITHDRAW_MS = 2.2,
  HOME_MS = 1.0; // his speeds (m/s)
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
const TURN_RAD_S = 3,
  STUCK_S = 2,
  ARRIVED_M = 1;
const SLIDE_TURNS = [0, 0.6, -0.6, 1.2, -1.2] as const;

const _probe = { x: 0, z: 0 };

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
  };
  private sidleAtM = 0; // the distance he keeps from the player while he sidles (m)
  private readonly g: DraugrDeps;
  private readonly rnd = makeRnd(1913); // his own stream (AGENTS.md, rule 5)

  constructor(g: DraugrDeps) {
    this.g = g;
  }

  /** One step: `hour` is the clock's, `rise` and `set` the sun's that day (h), `player` where they are, or null when
   * there's nobody out to see (in a house, or caught). */
  update(hour: number, rise: number, set: number, player: Spot | null, dt: number) {
    const d = this.draugr,
      out = hour >= set || hour < rise,
      home = out && hour < rise && hour >= rise - HOME_BEFORE_RISE_H;
    d.speed = 0;
    if (!out) {
      this.reset(DraugrState.AWAY);
      return;
    }
    if (d.state === DraugrState.AWAY) this.reset(DraugrState.WANDER); // dusk: he leaves the camp
    if (home) {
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
        if (playerDistM < TOO_NEAR_M) d.state = DraugrState.WITHDRAW;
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
        if (playerDistM < TOO_NEAR_M) d.state = DraugrState.WITHDRAW;
        else if (playerDistM <= FOLLOW_TO_M || playerDistM > SEE_M) this.watch();
        else if (this.creep(dt)) this.walkTo(p, FOLLOW_MS, dt, true);
        else this.face(p, dt); // frozen mid-creep, looking at you
        break;
      case DraugrState.WITHDRAW:
        if (playerDistM >= BACK_TO_M) this.watch();
        else this.backAway(p, dt);
        break;
    }
  }

  private reset(state: DraugrState) {
    const d = this.draugr;
    d.state = state;
    d.t = 0;
    d.stuckS = 0;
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

  // a step straight away from `p`, still facing them
  private backAway(p: Spot, dt: number) {
    const d = this.draugr;
    this.face(p, dt);
    this.step(Math.atan2(d.x - p.x, -(d.z - p.z)), WITHDRAW_MS * dt, dt, true);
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
      const s = len * Math.cos(turn);
      _probe.x = ox + Math.sin(a + turn) * s;
      _probe.z = oz - Math.cos(a + turn) * s;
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

/** Whether (x, z) is in the ring Knallen's lantern lights round the camp at night. */
const inLight = (x: number, z: number) => Math.hypot(x - CAMP.x, z - CAMP.z) < LANTERN_SAFE_M;

// whether Draugr may step to `at`: into the woods when he's kept in them, and not into the light when he's kept out of it
const allowed = (at: Spot, keepIn: boolean, keepOut: boolean, woods: number[]) =>
  (!keepIn || pointInPolygon(woods, at.x, at.z)) && (!keepOut || !inLight(at.x, at.z));
