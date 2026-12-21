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
import type { NearestRoad, Point, RoadLine } from '#world/roads';
import { buildRoadGraph, planRoute, type RoadGraph, RouteMode } from '#world/route';

type Spot = { x: number; z: number };

/** Where Knallen can stop for the day, by the drafts' list: a spot a few metres off a street, clear of the houses. */
const RoundStop = {
  TORGET: 'torget',
  HEMKOP: 'hemkop',
  MARKNADSPLATSEN: 'marknadsplatsen',
  TALLASEN: 'tallasen',
  SKROTEN: 'skroten',
  KYRKAN: 'kyrkan',
  SLATTSJON: 'slattsjon',
} as const;
export type RoundStop = (typeof RoundStop)[keyof typeof RoundStop];

/** Each stop's spot and its name, as a player would say it. Found on the real map beside a street (tests/unit). */
export const ROUND_STOPS: Readonly<Record<RoundStop, Spot & { name: string }>> = {
  [RoundStop.TORGET]: { x: -4, z: 35, name: 'Torget' },
  [RoundStop.HEMKOP]: { x: 60, z: 70, name: 'Hemköp' },
  [RoundStop.MARKNADSPLATSEN]: { x: 58.3, z: -397.3, name: 'Marknadsplatsen' },
  [RoundStop.TALLASEN]: { x: 432.7, z: 278.9, name: 'Tallåsen' },
  [RoundStop.SKROTEN]: { x: -438.3, z: 1033.7, name: "Skroten's gate" }, // outside, where he trades with Plåt-Pelle
  [RoundStop.KYRKAN]: { x: -400, z: 13, name: 'Kyrkogatan' },
  [RoundStop.SLATTSJON]: { x: -463.2, z: -612, name: 'the camping at Slättsjön' },
};
const STOP_IDS = Object.values(RoundStop);

/** Their camp, just inside the woods south-west of the village, 9 m off the road: where a luffare sleeps. */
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
const DRAGEN_ASIDE_M = 0.9; // this far to the outside, away from the road (m),
const DRAGEN_BESIDE_M = 1.4; // and stands this far to his left at a stop or the camp (m)
/** Where Dragen sits at the camp, at Knallen's left as he faces north: where Draugr leaves from at dusk and comes back
 * to before dawn, so the one turns into the other in place. */
export const DRAGEN_AT_CAMP: Readonly<Spot> = { x: CAMP.x - DRAGEN_BESIDE_M, z: CAMP.z };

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
  nearestRoad(x: number, z: number, out?: NearestRoad): NearestRoad;
}

const _near: NearestRoad = { d: 1e9, ri: -1 };

/** Plans each date's round once, and says where the two are at an hour of it. */
export class KnallenRound {
  private readonly g: RoundDeps;
  private graph: RoadGraph | null = null; // built the first time a round is planned
  private day: DayRound | null = null;
  private readonly walks = new Map<string, Walk>(); // a walk between two spots, planned once whatever the date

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
    const piece = day.pieces.find(p => hour >= p.fromH && hour < p.toH);
    if (!piece || out.night) {
      this.stand(out, CAMP, KnallenActivity.CAMP, null, 0);
      return out;
    }
    const { walk } = piece;
    if (!walk) {
      this.stand(
        out,
        piece.stop ? ROUND_STOPS[piece.stop] : CAMP,
        piece.activity,
        piece.stop,
        arrivalHeading(day, piece),
      );
      return out;
    }
    const s = ((hour - piece.fromH) / (piece.toH - piece.fromH)) * walk.len;
    pointAlong(walk, s, out);
    out.activity = KnallenActivity.WALK;
    out.stop = piece.stop;
    out.walked = s;
    // Dragen a step behind on the same way, so he follows round corners, and to its outside
    const behind = pointAlong(walk, Math.max(0, s - DRAGEN_BEHIND_M), _behind);
    out.dragen.x = behind.x + Math.cos(behind.h) * DRAGEN_ASIDE_M;
    out.dragen.z = behind.z + Math.sin(behind.h) * DRAGEN_ASIDE_M;
    out.dragen.h = behind.h;
    return out;
  }

  // Knallen standing at `at`, facing `h`, with Dragen at his left
  private stand(out: RoundPose, at: Spot, activity: KnallenActivity, stop: RoundStop | null, h: number) {
    out.x = at.x;
    out.z = at.z;
    out.h = h;
    out.activity = activity;
    out.stop = stop;
    out.walked = 0;
    out.dragen.x = at.x - Math.cos(h) * DRAGEN_BESIDE_M;
    out.dragen.z = at.z - Math.sin(h) * DRAGEN_BESIDE_M;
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
        spots: Spot[] = [CAMP, ...stops.map(id => ROUND_STOPS[id]), CAMP],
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
    this.graph ??= buildRoadGraph(this.g.lines, RouteMode.WALK);
    const route = planRoute(this.graph, [a.x, a.z], [b.x, b.z]) ?? [],
      pts: Point[] = [[a.x, a.z], ...this.toVerge(route), [b.x, b.z]],
      cum = [0];
    for (let i = 1; i < pts.length; i++)
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const walk = { pts, cum, len: cum[cum.length - 1] };
    this.walks.set(k, walk);
    return walk;
  }

  // a route's road vertices moved to the right of the way they're walked, past the carriageway's edge: each by the
  // widest street on either side of it, along the mean of its two segments' right-hand normals
  private toVerge(route: Point[]): Point[] {
    const off = route.slice(1).map((p, i) => {
      const q = route[i],
        near = this.g.nearestRoad((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, _near),
        c = near.ri >= 0 ? this.g.lines[near.ri].c : RoadClass.PATH;
      return c <= RoadClass.SERVICE ? ROAD_WIDTH_M[c] / 2 + VERGE_M : 0;
    });
    return route.map((p, i) => {
      const before = i > 0 ? route[i - 1] : p,
        after = i < route.length - 1 ? route[i + 1] : p,
        dx = after[0] - before[0],
        dz = after[1] - before[1],
        len = Math.hypot(dx, dz),
        m = Math.max(off[i - 1] ?? 0, off[i] ?? 0);
      // right of the way walked: with x east and z south, (−dz, dx) turns a heading a quarter clockwise
      return len > 0 ? [p[0] - (dz / len) * m, p[1] + (dx / len) * m] : p;
    });
  }
}

const _behind = { x: 0, z: 0, h: 0 };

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
  return before?.walk ? pointAlong(before.walk, before.walk.len, _behind).h : 0;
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
// From the ai-programmer agent's design. He wanders the woods by the camp; seeing the player he stops and turns to watch
// them; when they go, he follows at a distance; when they come close, he backs away, still facing them. Out of the woods
// he never goes: a player outside them sees him stop at the treeline and watch, which is the point. He never attacks in
// this first version. Before sunrise he walks back to the camp, to where Dragen sits by day.

/** What Draugr is doing. */
export const DraugrState = {
  AWAY: 'away', // by day: he's Dragen, at Knallen's side
  WANDER: 'wander',
  WATCH: 'watch',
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
const WANDER_MS = 0.7,
  FOLLOW_MS = 1.0,
  WITHDRAW_MS = 2.2,
  HOME_MS = 1.0; // his speeds (m/s)
const WANDER_REACH_M = 40, // the next spot he wanders to is at most this far (m),
  WANDER_TRIES = 8,
  PAUSE_S = 3,
  PAUSE_SPREAD_S = 5; // and he pauses 3 to 8 s at each
export const HOME_BEFORE_RISE_H = 1 / 3; // he heads back to the camp this long before sunrise (h)
const FAR_M = 250; // with the player further than this, he stands at his goal: nobody sees him (m)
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
  };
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
    const seen = player ? Math.hypot(player.x - d.x, player.z - d.z) : Infinity;
    if (seen > FAR_M) {
      d.state = DraugrState.WANDER;
      return;
    }
    if (d.state === DraugrState.HOME) d.state = DraugrState.WANDER; // a clock set back to the night: out again
    const p = player as Spot; // seen is finite only with a player
    switch (d.state) {
      case DraugrState.WANDER:
        if (seen < SEE_M) this.watch();
        else this.wander(dt);
        break;
      case DraugrState.WATCH:
        this.face(p, dt);
        if (seen < TOO_NEAR_M) d.state = DraugrState.WITHDRAW;
        else if (seen > SEE_M) {
          d.t -= dt;
          if (d.t <= 0) this.reset(DraugrState.WANDER);
        } else if (seen > FOLLOW_FROM_M) d.state = DraugrState.FOLLOW;
        else d.t = LOSE_S;
        break;
      case DraugrState.FOLLOW:
        if (seen < TOO_NEAR_M) d.state = DraugrState.WITHDRAW;
        else if (seen <= FOLLOW_TO_M || seen > SEE_M) this.watch();
        else this.walkTo(p, FOLLOW_MS, dt, true);
        break;
      case DraugrState.WITHDRAW:
        if (seen >= BACK_TO_M) this.watch();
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
    this.draugr.state = DraugrState.WATCH;
    this.draugr.t = LOSE_S;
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
    this.walkTo(d.goal, WANDER_MS, dt, true);
  }

  private pickGoal() {
    const d = this.draugr;
    for (let i = 0; i < WANDER_TRIES; i++) {
      const a = this.rnd() * Math.PI * 2,
        r = WANDER_REACH_M * Math.sqrt(this.rnd()),
        x = d.x + Math.sin(a) * r,
        z = d.z - Math.cos(a) * r;
      if (!pointInPolygon(this.g.woods, x, z)) continue;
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
      oz = d.z;
    for (const turn of SLIDE_TURNS) {
      const s = len * Math.cos(turn);
      _probe.x = ox + Math.sin(a + turn) * s;
      _probe.z = oz - Math.cos(a + turn) * s;
      if (woods && !pointInPolygon(this.g.woods, _probe.x, _probe.z)) continue;
      this.g.collide(_probe, DRAUGR_R_M);
      if (woods && !pointInPolygon(this.g.woods, _probe.x, _probe.z)) continue; // pushed out of the woods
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
