// Knallen's round (docs/plans/npc-drafts/knallen.md, "The round"): the pedlar and Dragen walk the village by day, from
// their camp at the edge of the woods to a few stops and back, and at night Knallen keeps the camp while Dragen, as
// Draugr, walks the woods alone. Plain data and rules, no three.js or DOM: render/knallen-meshes.ts draws them.
//
// The day is a timeline worked out from the date: which stops, in which order, and the walks between them along the
// paths (#1232's walking routes), planned once a date. Where the two are is then a function of the hour, so every player
// on the same day finds them in the same place, as one village needs (docs/multiplayer.md), and `time 16:30` just puts
// them where they'd be. Draugr answers to the player, so he alone keeps state of his own, from a stream of his own.

import { RUN_MS } from '#game/player';
import { RoadClass } from '#world/data';
import { wrap } from '#world/math';
import { pointInPolygon } from '#world/polygon';
import { makeRnd, type Rnd } from '#world/random';
import { nodeKey, type Point, type RoadLine } from '#world/roads';
import { buildRoadGraph, nearestOnGraph, planRoute, type RoadGraph, RouteMode } from '#world/route';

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
  STOP_SPREAD_H = 0.07; // and up to 10 min (h)
export const STOP_MAX_H = 0.2; // the longest a stop is stretched to fill the day (h)
const MIN_LEG_M = 400; // the next stop is at least this far (m) in a straight line, where one is: short legs mean more standing
const RECENT_STOPS = 2; // and isn't one of the last this many they stood at
const DRAGEN_BEHIND_M = 2.2; // by day Dragen walks this far behind Knallen (m),
const DRAGEN_ASIDE_M = 0.9; // and this far to his right, away from the road (m): beside him where they stand, and
// falling back to the step behind over the first metres of a walk and catching up over the last, so he never jumps
const DRAGEN_SWING_M = 3.5; // his side swings round over this much of the walk (m), so even arriving at the camp from
// the far side, to sit facing the village, he comes round Knallen at a walk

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

/** A way on the paths before it's moved to the walking line, with the road piece each segment of it runs on. */
interface Way {
  pts: Point[];
  pieces: (RoadPiece | undefined)[];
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
  /** Dragen, with `walked` his own metres along the walk, for his steps: none while he waits to fall in behind */
  dragen: { x: number; z: number; h: number; walked: number };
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
  dragen: { x: CAMP.x, z: CAMP.z, h: 0, walked: 0 },
});

/** What the round reads from the world. */
export interface RoundDeps {
  lines: readonly RoadLine[];
  /** the mapped woods' outlines (flat [x, z, …]), whose paths they keep to */
  woods: readonly number[][];
  /** how far from the centreline of road `ri` (an index into `lines`) a walker keeps on its `side` (−1 left, 1 right of
   * the way it's drawn): the pavement's middle where there is one, as the crowd walks (m) */
  walkOffset(ri: number, side: -1 | 1): number;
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

const SAME_POINT_M = 0.05; // a point this close to the one before it on a walk is the same point (m)
const MITRE_MIN_COS = 0.5; // a corner's offset grows by 1 / cos(half its turn), up to twice the walking line at a hairpin

/** The key of the road piece from `from` to `to`, as roadPiecesOf files it: the one place its format is written. */
const pieceKey = (from: Point, to: Point) => `${nodeKey(from)}|${nodeKey(to)}`;

/** A road piece as a walk runs along it: its class, its road (an index into the lines) and whether the walk runs the way
 * the road is drawn. */
export interface RoadPiece {
  c: RoadClass;
  ri: number;
  forward: boolean;
}

/** Each road piece, by the keys of its two ends, both ways round: which road a route's segment runs on, and which way. */
function roadPiecesOf(lines: readonly RoadLine[]): Map<string, RoadPiece> {
  const out = new Map<string, RoadPiece>();
  lines.forEach((r, ri) => {
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1],
        b = r.p[i],
        known = out.get(pieceKey(a, b));
      // a piece two roads share takes the bigger (a lower class), whose pavement is the further out
      if (known && known.c <= r.c) continue;
      out.set(pieceKey(a, b), { c: r.c, ri, forward: true });
      out.set(pieceKey(b, a), { c: r.c, ri, forward: false });
    }
  });
  return out;
}

/** A walk's points moved to the right of the way they're walked, to the walking line the crowd keeps on a street or a
 * service road (`walkOffset`), along the mitre of each corner's two right-hand normals, as far as keeps both segments
 * that far off their centrelines, and no more than twice that at a hairpin; on a track or a path, its middle.
 * `pieces[i]` is the road segment i runs on (roadPiecesOf's), undefined off the roads. A corner whose offset would
 * double back on a tight bend is dropped. */
export function toVerge(
  route: readonly Point[],
  pieces: readonly (RoadPiece | undefined)[],
  walkOffset: RoundDeps['walkOffset'],
): Point[] {
  const segs = route.slice(1).map((p, i) => {
    const q = route[i],
      dx = p[0] - q[0],
      dz = p[1] - q[1],
      len = Math.hypot(dx, dz) || 1,
      piece = pieces[i];
    // right of the way walked: with x east and z south, (−dz, dx) turns a heading a quarter clockwise; on the road's
    // own sides that's its right when the walk runs the way it's drawn, its left when not
    return {
      nx: -dz / len,
      nz: dx / len,
      m: piece && piece.c <= RoadClass.SERVICE ? walkOffset(piece.ri, piece.forward ? 1 : -1) : 0,
    };
  });
  const moved = route.map((p, i): Point => {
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
  // a corner whose moved segment runs against the road's own: the offset line looping back on a tight bend
  const out: Point[] = moved.slice(0, 1);
  for (let i = 1; i < moved.length; i++) {
    const last = out[out.length - 1],
      along =
        (moved[i][0] - last[0]) * (route[i][0] - route[i - 1][0]) +
        (moved[i][1] - last[1]) * (route[i][1] - route[i - 1][1]);
    if (along > 0) out.push(moved[i]);
  }
  return out;
}

/** Plans each date's round once, and says where the two are at an hour of it. */
export class KnallenRound {
  private readonly g: RoundDeps;
  private graph: RoadGraph | null = null; // built the first time a round is planned
  private day: DayRound | null = null;
  private readonly walks = new Map<string, Walk>(); // a walk between two spots, planned once whatever the date
  private readonly ways = new Map<string, Way>(); // a way on the paths between two spots, routed one way round only
  private pieces: Map<string, RoadPiece> | null = null; // each road piece, by its two ends: made with the graph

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
    const { pieces } = day;
    let i = -1;
    for (let j = 0; j < pieces.length; j++) if (hour >= pieces[j].fromH && hour < pieces[j].toH) i = j;
    const piece = pieces[i];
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
        standHeading(day, i),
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
    const dragenS = s - Math.min(DRAGEN_BEHIND_M, s, walk.len - s),
      behind = pointAlong(walk, dragenS, _behind),
      // his side turns from the way they stood to the way they walk over the first metres, and to the way they'll
      // stand over the last, so he never swings across in a step
      from = Math.min(1, s / DRAGEN_SWING_M),
      to = Math.min(1, (walk.len - s) / DRAGEN_SWING_M),
      startH = standHeading(day, i - 1),
      endH = standHeading(day, i + 1),
      side = wrap(behind.h + wrap(startH - behind.h) * (1 - from) + wrap(endH - behind.h) * (1 - to));
    out.dragen.x = behind.x + Math.cos(side) * DRAGEN_ASIDE_M;
    out.dragen.z = behind.z + Math.sin(side) * DRAGEN_ASIDE_M;
    out.dragen.h = behind.h;
    out.dragen.walked = dragenS;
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
    out.dragen.walked = 0;
  }

  // The day: from the camp, a walk and a short stop in turn, each next stop drawn from the date's stream, until one more
  // wouldn't leave time to walk home by sunset. What the last leaves over stretches the stops, then slows the walks,
  // and what is still left he spends at the camp before he sets off.
  private plan(key: number, rise: number, set: number, rnd: Rnd): DayRound {
    const start = Math.max(rise + BREAK_CAMP_H, EARLIEST_START_H),
      hoursOf = (w: Walk) => w.len / WALK_MS / 3600,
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
        walk = this.walkBetween(at, ROUND_STOPS[stop]);
      if (h + hoursOf(walk) + stopH + hoursOf(this.walkBetween(ROUND_STOPS[stop], KNALLEN_AT_CAMP)) > set) break;
      legs.push({ stop, walk, stopH });
      h += hoursOf(walk) + stopH;
      at = ROUND_STOPS[stop];
      recent.push(stop);
      if (recent.length > RECENT_STOPS) recent.shift();
    }
    if (!legs.length)
      // a day too short for even one stop: he keeps the camp
      return {
        key,
        stops: [],
        pieces: [{ fromH: 0, toH: 24, activity: KnallenActivity.CAMP, stop: null, walk: null }],
        rise,
        set,
      };
    const home = this.walkBetween(at, KNALLEN_AT_CAMP),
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
    // the camp until he sets off; then a walk and a stop in turn; the last walk ends at the camp as the sun sets
    const setOff = start + slack,
      pieces: Piece[] = [{ fromH: 0, toH: setOff, activity: KnallenActivity.CAMP, stop: null, walk: null }];
    h = setOff;
    const walkPiece = (walk: Walk, stop: RoundStop | null) => {
      const toH = h + hoursOf(walk) * slow;
      pieces.push({ fromH: h, toH, activity: KnallenActivity.WALK, stop, walk });
      h = toH;
    };
    for (const l of legs) {
      walkPiece(l.walk, l.stop);
      pieces.push({ fromH: h, toH: h + l.stopH, activity: KnallenActivity.STOP, stop: l.stop, walk: null });
      h += l.stopH;
    }
    walkPiece(home, null);
    pieces.push({ fromH: h, toH: 24, activity: KnallenActivity.CAMP, stop: null, walk: null });
    return { key, stops: legs.map(l => l.stop), pieces, rise, set };
  }

  // the way from `a` to `b` along the paths, kept to the walking line: from `a` to the nearest point on the paths, along
  // them, and off them at the point nearest `b`, so only the last steps to a stop or the camp leave the path, and the walk
  // meets the stops exactly.
  private walkBetween(a: Spot, b: Spot): Walk {
    const k = `${a.x},${a.z}>${b.x},${b.z}`,
      known = this.walks.get(k);
    if (known) return known;
    const way = this.wayBetween(a, b),
      pts: Point[] = [[a.x, a.z], ...toVerge(way.pts, way.pieces, this.g.walkOffset), [b.x, b.z]],
      cum = [0];
    for (let i = 1; i < pts.length; i++)
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const walk: Walk = { pts, cum, len: cum[cum.length - 1] };
    this.walks.set(k, walk);
    return walk;
  }

  // the way between two spots, routed always from the one whose key sorts first and reversed for the other way: routing
  // isn't the same both ways round, and which way a round met a pair first depends on the days it planned before, so a
  // player who started yesterday and one who starts today would see different walks
  private wayBetween(a: Spot, b: Spot): Way {
    const ka = `${a.x},${a.z}`,
      kb = `${b.x},${b.z}`,
      ahead = ka < kb,
      key = ahead ? `${ka}>${kb}` : `${kb}>${ka}`;
    let way = this.ways.get(key);
    if (!way) {
      way = ahead ? this.onPaths(a, b) : this.onPaths(b, a);
      this.ways.set(key, way);
    }
    return ahead
      ? way
      : { pts: [...way.pts].reverse(), pieces: [...way.pieces].reverse().map(p => p && { ...p, forward: !p.forward }) };
  }

  // the points of the way from `a` to `b` on the paths, from the foot of `a` to the foot of `b`, and the road piece each
  // segment runs on; empty when no path leads there, and the walk goes straight
  private onPaths(a: Spot, b: Spot): Way {
    this.pieces ??= roadPiecesOf(this.g.lines);
    this.graph ??= pedlarsGraph(buildRoadGraph(this.g.lines, RouteMode.WALK), this.pieces, this.g.woods);
    const g = this.graph,
      route = planRoute(g, [a.x, a.z], [b.x, b.z]),
      fa = nearestOnGraph(g, [a.x, a.z]),
      fb = nearestOnGraph(g, [b.x, b.z]);
    if (!route || !fa || !fb) return { pts: [], pieces: [] };
    const pieceOf = (p: Point, q: Point) => this.pieces?.get(pieceKey(p, q)),
      // a foot onto the piece it lies on, then along it to the route's first vertex, which is one of its ends
      endOf = (f: typeof fa, v: Point | undefined) =>
        v && nodeKey(v) === nodeKey(g.pos[f.a])
          ? g.pos[f.b]
          : v && nodeKey(v) === nodeKey(g.pos[f.b])
            ? g.pos[f.a]
            : null;
    const pts: Point[] = [],
      pieces: (RoadPiece | undefined)[] = [];
    const add = (p: Point, piece: RoadPiece | undefined) => {
      const last = pts[pts.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < SAME_POINT_M) return;
      if (last) pieces.push(piece);
      pts.push(p);
    };
    if (!route.length) {
      // both on one piece: along it from one foot to the other
      add([fa.x, fa.z], undefined);
      add([fb.x, fb.z], pieceOf(fa.t <= fb.t ? g.pos[fa.a] : g.pos[fa.b], fa.t <= fb.t ? g.pos[fa.b] : g.pos[fa.a]));
      return { pts, pieces };
    }
    const first = route[0],
      last = route[route.length - 1],
      behindFirst = endOf(fa, first), // the far end of a's piece, which the walk along it comes from
      pastLast = endOf(fb, last);
    if (behindFirst) add([fa.x, fa.z], undefined);
    add(first, behindFirst ? pieceOf(behindFirst, first) : undefined);
    for (let i = 1; i < route.length; i++) add(route[i], pieceOf(route[i - 1], route[i]));
    if (pastLast) add([fb.x, fb.z], pieceOf(last, pastLast));
    return { pts, pieces };
  }
}

/** `graph` with each way weighed by what it costs a pedlar (ROAD_COST and the rest): through the woods, round the
 * village. `pieces` is roadPiecesOf's. */
function pedlarsGraph(graph: RoadGraph, pieces: ReadonlyMap<string, RoadPiece>, woods: readonly number[][]): RoadGraph {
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
          road = pieces.get(pieceKey(pos[a], pos[to]))?.c ?? RoadClass.PATH,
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

// the way he faces standing through the day's piece `i`: over the fire to the village at the camp, with Dragen's seat
// (Draugr's, DRAGEN_AT_CAMP) at his right, and at a stop as he came, along the end of the walk before it
function standHeading(day: DayRound, i: number): number {
  const piece = day.pieces[i],
    before = day.pieces[i - 1];
  if (!piece?.stop || piece.walk) return CAMP_H;
  return before?.walk ? pointAlong(before.walk, before.walk.len, _arrived).h : 0;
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
    wind: 1,
    fleeH: 0,
  };
  private sidleAtM = 0; // the distance he keeps from the player while he sidles (m)
  private onFootS = 0; // how long the player has been on foot (s)
  private readonly g: DraugrDeps;
  private readonly rnd = makeRnd(1913); // his own stream (AGENTS.md, rule 5)

  constructor(g: DraugrDeps) {
    this.g = g;
  }

  /** One step: `hour` is the clock's, `rise` and `set` the sun's that day (h), `player` where they are, or null when
   * there's nobody out to see (in a house, or caught), and `onFoot` whether they could catch him (not from a car). */
  update(hour: number, rise: number, set: number, player: Spot | null, onFoot: boolean, dt: number) {
    const d = this.draugr,
      out = hour >= set || hour < rise,
      home = out && hour < rise && hour >= rise - HOME_BEFORE_RISE_H;
    d.speed = 0;
    this.onFootS = onFoot ? this.onFootS + dt : 0;
    if (!out) {
      this.reset(DraugrState.AWAY);
      return;
    }
    if (d.state === DraugrState.AWAY) this.reset(DraugrState.WANDER); // dusk: he leaves the camp
    if (d.state === DraugrState.GONE) return; // caught: nowhere till daybreak
    if (d.state !== DraugrState.FLEE) d.wind = Math.min(1, d.wind + dt / RECOVER_S);
    // a chase runs its course first: he heads home once it ends, 30 m off
    if (home && d.state !== DraugrState.STARTLE && d.state !== DraugrState.FLEE) {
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
        if (playerDistM < TOO_NEAR_M) this.startle();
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
        else if (playerDistM <= FOLLOW_TO_M || playerDistM > SEE_M) this.watch();
        else if (this.creep(dt)) this.walkTo(p, FOLLOW_MS, dt, true);
        else this.face(p, dt); // frozen mid-creep, looking at you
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
