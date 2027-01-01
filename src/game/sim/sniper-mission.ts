// Prickskytt: the gun club's marksman exercise, Halmgubbens dag. You lie on the scaffold up the church tower
// (world/church-scaffold.ts) with a scoped rifle, and 90 to 175 m west, at Vrigstad Värdshus, the club has dressed its
// Halmgubbar as a party: guests at the terrace's tables and on the veranda, three funktionärer in yellow vests keeping
// watch, and one of them, Målgubben in red from head to toe, walking his round between the veranda, the terrace and the north
// porch. Paint him before he gets away. The funktionärer see and hear with the senses (senses.ts): a shot they
// hear makes them look where it came from, and a gubbe they see lying painted, or you on the scaffold, sounds the
// alarm, and Målgubben runs for the porch's door. Nobody dies: they are straw (fighter.ts).
// This file is the plain data and the rules a step runs on, no three.js, no DOM; game/sniper.ts runs it in the village.
import { CHURCH_SCAFFOLD } from '#world/church-scaffold';
import { CHURCH, INN, landmarkPoint } from '#world/landmarks';
import type { PatrolRoute } from './patrol';
import { PLAINLY_SEEN_SHARE, type SenseSpec } from './senses';

/** The way along (dx, dz) as a heading (rad: 0 north, −z; π/2 east), as a car's. */
export const headingTo = (dx: number, dz: number) => Math.atan2(dx, -dz);

/** Who someone at the party is. */
export const PartyRole = {
  /** Målgubben, the one to paint: walks his round, and runs for cover at the alarm */
  TARGET: 'target',
  /** a funktionär: stands his post, sweeping his look across it, and sounds the alarm */
  GUARD: 'guard',
  /** a guest: stands or walks about, and cries out at a painted gubbe he sees */
  GUEST: 'guest',
} as const;
export type PartyRole = (typeof PartyRole)[keyof typeof PartyRole];

/** How the exercise stands. */
export const MissionState = {
  /** nobody knows you are there */
  CALM: 'calm',
  /** the alarm is out: Målgubben runs for cover, and you have the time that takes */
  ALARM: 'alarm',
  /** Målgubben is painted */
  WON: 'won',
  /** Målgubben reached cover */
  FAILED: 'failed',
} as const;
export type MissionState = (typeof MissionState)[keyof typeof MissionState];

/** The score card's verdict on a won exercise, best first. */
export const MissionRating = {
  /** no alarm, nobody else painted */
  TYST: 'tyst',
  /** the alarm went, but nobody else painted */
  REN: 'ren',
  /** a guest painted on the way: the funktionärer are fair game */
  SLARVIG: 'slarvig',
} as const;
export type MissionRating = (typeof MissionRating)[keyof typeof MissionRating];

/** What a watcher makes of what he sensed this step. */
export const WatchState = {
  WATCHING: 'watching',
  /** heard something: looking where it came from */
  SUSPICIOUS: 'suspicious',
  /** saw enough: the alarm */
  ALARMED: 'alarmed',
} as const;
export type WatchState = (typeof WatchState)[keyof typeof WatchState];

/** A stop on a round: where (world m), and how long he stays there (s) before walking on. */
export interface Stop {
  readonly x: number;
  readonly z: number;
  readonly waitS: number;
  /** which way he faces while he waits (rad, 0 north); left out, the way he walked in */
  readonly h?: number;
}

/** A funktionär's sweep: his look swings from `fromH` to `toH` and back (rad, 0 north, clockwise) over `periodS`. */
export interface Sweep {
  readonly fromH: number;
  readonly toH: number;
  readonly periodS: number;
}

/** Someone at the party: who, where they go (a loop of stops; one stop stands still) and, for a funktionär, his sweep. */
export interface PartyGuest {
  readonly role: PartyRole;
  readonly stops: readonly Stop[];
  readonly sweep?: Sweep;
  /** how far into his sweep he starts (0 … 1), so the funktionärer don't swing as one */
  readonly sweepAt?: number;
}

/** One exercise: where you lie, who is at the party, and where Målgubben runs at the alarm. */
export interface Mission {
  readonly label: string;
  /** where you start on the scaffold, facing the party (world m, rad) */
  readonly perch: { readonly x: number; readonly z: number; readonly h: number };
  readonly party: readonly PartyGuest[];
  /**
   * his way to cover at the alarm, over open ground, cover last: he runs from the stop on it nearest him on along it,
   * and reaching its end fails the exercise (world m)
   */
  readonly coverRun: readonly Stop[];
  /**
   * how Målgubben comes to the party: driven along this way by car, parked at its end, from where he gets out and walks
   * to his first stop (world m). Its last point is where the car stops; the car keeps right of the line, as traffic does
   */
  readonly arrival: PatrolRoute;
}

/** his car's pace on the way in (m/s): 36 km/h, a village street's, slow enough to follow in the scope */
export const ARRIVAL_MS = 10;
/** … and once the alarm is out while he drives, his foot down (m/s): 54 km/h, away the way he came */
export const ARRIVAL_FLEE_MS = 15;
/** the alarm out with less than this of his way in left (m), he stops and runs for it rather than turn and drive off */
export const FLEE_NEAR_M = 30;
/** the car parked, he steps out this far to its left, the driver's side (m) … */
export const DOOR_OUT_M = 1.1;
/** … and walks round its nose, this far ahead of the car's middle, before he turns for his first stop (m) */
export const PAST_NOSE_M = 3.3;
/** braking for the road's end, below this his car stands parked (m/s) */
export const PARKED_BELOW_MS = 0.3;

/** How far a car on leg `leg` of `route`, `t` m along it, has left to drive to the route's last point (m). */
export function arrivalLeftM(route: PatrolRoute, leg: number, t: number): number {
  let left = -t;
  for (let i = leg; i < route.length - 1; i++)
    left += Math.hypot(route[i + 1]![0] - route[i]![0], route[i + 1]![1] - route[i]![1]);
  return leg >= route.length - 1 ? 0 : Math.max(0, left);
}

/** a walk's pace (m/s): a guest's stroll, as the arena's Halmgubbe walks back to his spot */
export const WALK_MS = 1.2;
/** Målgubben's run for cover once the alarm is out (m/s): a jog, so a calm shot still catches him */
export const RUN_MS = 3.5;
/**
 * at the alarm, how long Målgubben stands frozen, looking for where the shot came from, before he runs (s): a last
 * chance at a still target. Running, at 150 m he needs aiming about 0.6 m ahead of him with the Älgstudsare, about
 * his own width, and 0.7 m with a suppressor's slower shot
 */
export const ALARM_FREEZE_S = 2;
/** how near a stop counts as there (m) */
export const ARRIVE_M = 0.3;
/**
 * how much a gubbe at the party takes (HP): the least there is, so any hit paints him down, a grazing one too. A
 * marksman's exercise counts hits, not how hard they land; with more, a hit that took less than all of it knocked him
 * over, he got up and walked on, and read as a miss
 */
export const PARTY_HP = 1;

/**
 * how a funktionär senses: far down his look, in a narrow cone, as someone set to watch does, and hears a shot out to
 * the tower (a shot's 60 m, NOISE_RADIUS_M, times hearScale). First guesses, for systems-designer. He looks for you
 * only once a shot or a fall has turned him; his calm sweep only finds a painted gubbe lying there
 */
export const GUARD_SENSES: Readonly<SenseSpec> = {
  sightM: 190,
  sightHalfAngleRad: 0.45,
  nearSenseM: 6,
  hearScale: 3.2,
  memoryS: 10,
  eyeHeightM: 1.6,
  clearM: 0.4,
};
/** how a guest senses: the village's pedestrians' sight (SENSES), and a gubbe painted down near him is what he sees */
export const GUEST_SENSES: Readonly<SenseSpec> = {
  sightM: 35,
  sightHalfAngleRad: 1.2,
  nearSenseM: 8,
  hearScale: 1,
  memoryS: 10,
  eyeHeightM: 1.6,
  clearM: 0.4,
};

/** how long a watcher must see you plainly before the alarm (s): a glimpse as he sweeps past is let go */
export const SEE_YOU_DWELL_S = 0.8;
/** how long he must see a painted gubbe lying there before he sounds the alarm (s) */
export const SEE_DOWN_DWELL_S = 0.6;
/** how long a watcher stays suspicious after what he heard, looking where it came from (s) */
export const SUSPICIOUS_S = 6;
/** seen time drains at this share of the rate it builds, once out of sight: a glimpse fades over twice as long as it took */
const DRAIN_K = 0.5;

/** A watcher's mind: how long he has seen you and a painted gubbe, and what he heard, where from, and how long ago. */
export interface Watch {
  state: WatchState;
  youS: number;
  downS: number;
  /** how long he stays suspicious yet (s) */
  suspiciousS: number;
  /** where what he heard came from (world m) */
  heardX: number;
  heardZ: number;
}

export const newWatch = (): Watch => ({
  state: WatchState.WATCHING,
  youS: 0,
  downS: 0,
  suspiciousS: 0,
  heardX: 0,
  heardZ: 0,
});

/** What a watcher sensed this step: how much of you and of a painted gubbe he sees (0 … 1), and a noise he heard. */
export interface Sensed {
  youShare: number;
  downShare: number;
  heard: { x: number; z: number } | null;
}

/**
 * One step of a watcher's mind on what he sensed. Seeing you or a painted gubbe plainly (PLAINLY_SEEN_SHARE) for its
 * dwell sounds the alarm; seen time drains back when out of sight, so a glimpse is let go. A noise makes him
 * suspicious, looking where it came from. Deterministic: no dice, so the same play gets the same answer.
 */
export function stepWatch(w: Watch, sensed: Readonly<Sensed>, dt: number): WatchState {
  if (w.state === WatchState.ALARMED) return w.state;
  w.youS = sensed.youShare >= PLAINLY_SEEN_SHARE ? w.youS + dt : Math.max(0, w.youS - dt * DRAIN_K);
  w.downS = sensed.downShare >= PLAINLY_SEEN_SHARE ? w.downS + dt : Math.max(0, w.downS - dt * DRAIN_K);
  if (w.youS >= SEE_YOU_DWELL_S || w.downS >= SEE_DOWN_DWELL_S) {
    w.state = WatchState.ALARMED;
    return w.state;
  }
  if (sensed.heard) {
    w.heardX = sensed.heard.x;
    w.heardZ = sensed.heard.z;
    w.suspiciousS = SUSPICIOUS_S;
  } else w.suspiciousS = Math.max(0, w.suspiciousS - dt);
  w.state = w.suspiciousS > 0 ? WatchState.SUSPICIOUS : WatchState.WATCHING;
  return w.state;
}

/** Where a funktionär looks `t` s into the exercise: back and forth across his sweep, evenly. */
export function sweepHeading(s: Readonly<Sweep>, t: number, startAt = 0): number {
  const k = (((t / s.periodS + startAt) % 1) + 1) % 1,
    tri = k < 0.5 ? k * 2 : 2 - k * 2, // 0 → 1 → 0
    span = Math.atan2(Math.sin(s.toH - s.fromH), Math.cos(s.toH - s.fromH));
  return s.fromH + span * tri;
}

/** Someone on their round: the stop they are at or walking to, and how long they wait there yet (s). */
export interface Round {
  i: number;
  waitS: number;
}

export const newRound = (): Round => ({ i: 0, waitS: 0 });

/**
 * One step along a loop of stops for someone at (o.x, o.z), at `speedMs`: they walk to the stop, wait its time there,
 * and go on to the next, round and round. Moves `o` and returns the way they face (rad), or null standing still with
 * no stop's own facing. A single stop is standing there.
 */
export function stepRound(
  o: { x: number; z: number },
  r: Round,
  stops: readonly Stop[],
  speedMs: number,
  dt: number,
): number | null {
  const s = stops[r.i];
  if (!s) return null;
  const dx = s.x - o.x,
    dz = s.z - o.z,
    d = Math.hypot(dx, dz);
  if (d > ARRIVE_M) {
    const step = Math.min(d, speedMs * dt);
    o.x += (dx / d) * step;
    o.z += (dz / d) * step;
    return headingTo(dx, dz);
  }
  if (stops.length > 1) {
    r.waitS += dt;
    if (r.waitS >= s.waitS) {
      r.waitS = 0;
      r.i = (r.i + 1) % stops.length;
    }
  }
  return s.h ?? null;
}

/**
 * Where on `coverRun` someone at (x, z) starts their run: the stop nearest them, or the next one when they are nearer it
 * than that stop is, past it already on the way, so they don't first run back to it. The run's stops keep to open
 * ground, so a stop further on isn't taken just for being nearer as the crow flies
 */
export function coverRunFrom(coverRun: readonly Stop[], x: number, z: number): number {
  let best = 0;
  for (let i = 1; i < coverRun.length; i++)
    if (Math.hypot(coverRun[i]!.x - x, coverRun[i]!.z - z) < Math.hypot(coverRun[best]!.x - x, coverRun[best]!.z - z))
      best = i;
  const s = coverRun[best]!,
    next = coverRun[best + 1];
  if (next && Math.hypot(next.x - x, next.z - z) < Math.hypot(next.x - s.x, next.z - s.z)) best++;
  return best;
}

/** The score card's verdict on a won exercise: whether the alarm went, and how many guests were painted. */
export function ratingOf(wasAlarmed: boolean, guestsPainted: number): MissionRating {
  if (guestsPainted > 0) return MissionRating.SLARVIG;
  return wasAlarmed ? MissionRating.REN : MissionRating.TYST;
}

// ---------- the exercise at the inn ----------

/** a point in the inn's frame (u east along its front, v south), with a wait, as a stop (m, s) */
const at = (u: number, v: number, waitS = 0, h?: number): Stop => ({ ...landmarkPoint(INN, u, v), waitS, h });
/** the way a step from the inn's frame's (u0, v0) to (u1, v1) faces (rad) */
const facing = (u0: number, v0: number, u1: number, v1: number) => {
  const a = landmarkPoint(INN, u0, v0),
    b = landmarkPoint(INN, u1, v1);
  return headingTo(b.x - a.x, b.z - a.z);
};
const scaffoldMid = landmarkPoint(
    CHURCH,
    (CHURCH_SCAFFOLD.u0 + CHURCH_SCAFFOLD.u1) / 2,
    (CHURCH_SCAFFOLD.v0 + CHURCH_SCAFFOLD.v1) / 2,
  ),
  /** the way from the inn's terrace to the tower: a funktionär looking this way can see you */
  toTower = (u: number, v: number) => {
    const p = landmarkPoint(INN, u, v);
    return headingTo(scaffoldMid.x - p.x, scaffoldMid.z - p.z);
  };

/**
 * Halmgubbens dag at Vrigstad Värdshus, laid out from the inn's frame (INN in landmarks.ts; the tower is at about u 139,
 * v −36 in it): the terrace with its tables faces the church, the veranda is on the house's north side, and the porch
 * further west along the north wing is behind the house's steep roof, out of the tower's sight. The walks keep to open
 * ground: the Halmgubbar walk where they are put, through walls too. From the level-designer agent; places are first
 * guesses, to tune by playing.
 */
export const VARDSHUSET: Mission = {
  label: 'Halmgubbens dag at Värdshuset',
  perch: {
    ...landmarkPoint(CHURCH, CHURCH_SCAFFOLD.u0 + 0.7, (CHURCH_SCAFFOLD.v0 + CHURCH_SCAFFOLD.v1) / 2),
    h: headingTo(landmarkPoint(INN, 45, -50).x - scaffoldMid.x, landmarkPoint(INN, 45, -50).z - scaffoldMid.z),
  },
  party: [
    // Målgubben's round: a smoke on the veranda, round to the terrace's tables, down to its south end, back, and along
    // the north path to the porch, out of sight a while, then out to the road and back along the inn's front to the veranda
    {
      role: PartyRole.TARGET,
      stops: [
        at(38, -63, 12, facing(38, -63, 38, -70)),
        at(51.2, -60, 0),
        at(51.2, -44, 14, toTower(51.2, -44)),
        at(51.2, -31, 5),
        at(51.2, -60, 0),
        at(30, -64, 0),
        at(0, -63.5, 16, facing(0, -63.5, 0, -60)),
        // out of the porch to the road's verge, and back along the inn's front to the veranda, in the tower's view
        at(2, -74, 4, facing(2, -74, 2, -80)),
        at(22, -71.5, 0), // north of the funktionär at the terrace's corner, by a body's width and more
      ],
    },
    // the funktionärer: one at the terrace's edge, sweeping from along it to the tower and back; one at the veranda's
    // west end, looking along it and the north path; one at the terrace's south end, looking up it
    {
      role: PartyRole.GUARD,
      stops: [at(55, -51, 0)],
      sweep: { fromH: facing(55, -51, 55, -30), toH: toTower(55, -51) - 0.35, periodS: 11 },
    },
    {
      role: PartyRole.GUARD,
      stops: [at(29.5, -66, 0)],
      sweep: { fromH: facing(29.5, -66, 50, -63), toH: facing(29.5, -66, 0, -64), periodS: 9 },
      sweepAt: 0.4,
    },
    {
      role: PartyRole.GUARD,
      stops: [at(52.5, -27, 0)],
      sweep: { fromH: facing(52.5, -27, 52.5, -60), toH: toTower(52.5, -27), periodS: 13 },
      sweepAt: 0.7,
    },
    // the guests: at the terrace's tables, on the veranda, and one strolling the terrace
    { role: PartyRole.GUEST, stops: [at(53.9, -46.5, 0, facing(53.9, -46.5, 52.6, -46.5))] },
    { role: PartyRole.GUEST, stops: [at(54.3, -42, 0, facing(54.3, -42, 53, -42))] },
    { role: PartyRole.GUEST, stops: [at(53.7, -37.6, 0, facing(53.7, -37.6, 52.4, -37.6))] },
    { role: PartyRole.GUEST, stops: [at(42, -63.5, 0, facing(42, -63.5, 38, -63))] },
    { role: PartyRole.GUEST, stops: [at(45, -62, 0, facing(45, -62, 38, -63))] },
    { role: PartyRole.GUEST, stops: [at(55.2, -56, 6), at(55.2, -33, 8)] },
  ],
  coverRun: [at(51.2, -60), at(30, -64), at(0, -62)],
  // up Värdshusvägen from the west, round its bend, to the inn's front, parked by the veranda
  arrival: [
    [-612.7, -143.7],
    [-618.1, -129.8],
    [-583.8, -116.4],
    [-526.7, -94.1],
    [-485.7, -77.8],
    [-465.7, -70.7],
    [-451.5, -65.8],
  ],
};
