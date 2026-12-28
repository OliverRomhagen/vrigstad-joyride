// A ring course (#2068): hoops hung over Vrigstad, flown through in order against the clock, as in Pilotwings 64's ring
// courses. The rules only know a point that moves from one step to the next, so the RC plane flies it, and the RC car
// drives a course of gates on the ground the same way: a gate is a ring whose centre is on the ground, half its width
// across, so only how far to the side the car passes counts. A course may go round more than once (laps), back through
// its first gate each time, with each lap's time kept, as a race will need. Plain data and functions: no three.js, no DOM.

/** s added to the time for each ring missed */
export const MISS_PENALTY_S = 5;
/**
 * m from a ring's centre, in its plane, within which crossing the plane outside the hoop counts as missing it. Farther
 * out the flyer is somewhere else on the course, crossing the plane of a ring it isn't near.
 */
export const MISS_REACH_M = 25;

/**
 * One hoop. `y` is the height of its centre above the ground under it (m), not above sea level, so a course keeps its
 * shape when the terrain is rebuilt. `h` is the heading a flyer passes through it, as a car's (rad, 0 north, π/2 east):
 * the hoop hangs upright, facing that way.
 */
export interface Ring {
  x: number;
  y: number;
  z: number;
  h: number;
  radiusM: number;
}

/** How a course's rings are drawn: what they are in the world, not how they are passed, which is the same. */
export const GateLook = {
  /** hoops hung in the air, for a flyer */
  HOOP: 'hoop',
  /** a pair of cones on the ground with a chalk line between them, a ring `radiusM` either side of the line's middle */
  CONES: 'cones',
} as const;
export type GateLook = (typeof GateLook)[keyof typeof GateLook];

export interface RingCourse {
  /** kebab-case, as a lab or vehicle id */
  id: string;
  name: string;
  rings: readonly Ring[];
  /** s a good run takes, to measure a result against */
  parTimeS: number;
  /** HOOP when left out */
  look?: GateLook;
  /**
   * How many times round: the rings in order, and then the first again to end each lap, so the run ends back through
   * the first. Left out, the run ends at the last ring, as a ring course does.
   */
  laps?: number;
}

/** How many rings a run passes or misses from start to finish: each lap's, and the first again at the end of a lapped course. */
export const gateCount = (course: RingCourse) =>
  course.laps ? course.rings.length * course.laps + 1 : course.rings.length;

/** The ring that is the run's `k`th to pass, counting from 0 at the start: round the course again on a lapped one. */
export const gateAt = (course: RingCourse, k: number): Ring | undefined =>
  k < gateCount(course) ? course.rings[k % course.rings.length] : undefined;

/** What a course step did, for the sound, the flash and the toasts. One per step: the one that matters most. */
export const CourseEvent = {
  NONE: 'none',
  STARTED: 'started',
  PASSED: 'passed',
  MISSED: 'missed',
  FINISHED: 'finished',
} as const;
export type CourseEvent = (typeof CourseEvent)[keyof typeof CourseEvent];

/** A run of a course. `clockS` runs from the first ring to the last; the result is the clock plus `penaltyS`. */
export interface CourseState {
  /** the ring to fly through next */
  next: number;
  started: boolean;
  finished: boolean;
  clockS: number;
  missed: number;
  penaltyS: number;
  /** the best total time (s) of a finished run, kept across runs; null before the first */
  bestS: number | null;
  /** s each lap took on the clock, for each lap finished so far: empty on a course without laps */
  lapTimesS: number[];
}

export function newCourseState(): CourseState {
  return { next: 0, started: false, finished: false, clockS: 0, missed: 0, penaltyS: 0, bestS: null, lapTimesS: [] };
}

/** Puts the run back to its start, keeping the best time. */
export function restartCourse(s: CourseState) {
  s.next = 0;
  s.started = false;
  s.finished = false;
  s.clockS = 0;
  s.missed = 0;
  s.penaltyS = 0;
  s.lapTimesS.length = 0;
}

/** The run's time so far (s): the clock and the penalties. */
export const totalTimeS = (s: CourseState) => s.clockS + s.penaltyS;

/** A point the flyer was or is at, heights above sea level (m). */
export interface RingPoint {
  x: number;
  y: number;
  z: number;
}

/** How the step's segment crosses a ring's plane: nothing, or where along the step and how far from the centre. */
interface Crossing {
  /** 0 to 1: the share of the step before the crossing */
  t: number;
  /** m from the ring's centre where the segment meets its plane */
  offM: number;
}

/**
 * Where the segment from→to crosses the ring's plane going its own way (from behind it to in front), or null. Only the
 * ring's own direction counts: a hoop is a gate with a front, so a course is one route, and a flyer turning back after a
 * ring can't pass it again on the way, or pass the one before it backwards.
 */
function crossing(r: Ring, groundAt: (x: number, z: number) => number, from: RingPoint, to: RingPoint) {
  // the ring's normal points the way it's flown: heading 0 is north (−z), π/2 east (+x)
  const nx = Math.sin(r.h),
    nz = -Math.cos(r.h),
    cy = groundAt(r.x, r.z) + r.y;
  const d0 = (from.x - r.x) * nx + (from.z - r.z) * nz,
    d1 = (to.x - r.x) * nx + (to.z - r.z) * nz;
  if (!(d0 < 0 && d1 >= 0)) return null;
  const t = d0 / (d0 - d1);
  const px = from.x + (to.x - from.x) * t - r.x,
    py = from.y + (to.y - from.y) * t - cy,
    pz = from.z + (to.z - from.z) * t - r.z;
  return { t, offM: Math.hypot(px, py, pz) } satisfies Crossing;
}

/**
 * Advances a run by one step of `dt` seconds, in which the flyer moved from `from` to `to`. The clock starts where the
 * segment meets the first ring and stops where it meets the last, to a share of the step. Before the start only the
 * first ring counts, and only through its hoop. After it, the next ring is passed through its hoop, or missed when the
 * flyer crosses its plane outside the hoop within MISS_REACH_M, or flies through the ring after it first. A miss adds
 * MISS_PENALTY_S and the run goes on; missing the last ring finishes it.
 */
export function stepCourse(
  s: CourseState,
  course: RingCourse,
  from: RingPoint,
  to: RingPoint,
  dt: number,
  groundAt: (x: number, z: number) => number,
): CourseEvent {
  const count = gateCount(course),
    first = gateAt(course, 0);
  if (s.finished || !first) return CourseEvent.NONE;
  if (!s.started) {
    const c = crossing(first, groundAt, from, to);
    if (!c || c.offM > first.radiusM) return CourseEvent.NONE;
    s.started = true;
    s.clockS = dt * (1 - c.t);
    s.next = 1;
    return finishIfLast(s, count, c.t, dt) ?? CourseEvent.STARTED;
  }
  s.clockS += dt;
  const ring = gateAt(course, s.next),
    c = ring && crossing(ring, groundAt, from, to);
  if (ring && c && c.offM <= ring.radiusM) {
    s.next++;
    lapIfRound(s, course, c.t, dt);
    return finishIfLast(s, count, c.t, dt) ?? CourseEvent.PASSED;
  }
  if (c && c.offM <= MISS_REACH_M) {
    miss(s);
    s.next++;
    lapIfRound(s, course, c.t, dt);
    return finishIfLast(s, count, c.t, dt) ?? CourseEvent.MISSED;
  }
  const after = gateAt(course, s.next + 1),
    skip = after && crossing(after, groundAt, from, to);
  if (after && skip && skip.offM <= after.radiusM) {
    miss(s);
    s.next++;
    lapIfRound(s, course, skip.t, dt); // the ring skipped may be the one that ends a lap
    s.next++;
    lapIfRound(s, course, skip.t, dt);
    return finishIfLast(s, count, skip.t, dt) ?? CourseEvent.MISSED;
  }
  return CourseEvent.NONE;
}

// a lapped course's first ring just passed or missed again, at `t` of the step: the lap's time is the clock to there,
// less the laps before it
function lapIfRound(s: CourseState, course: RingCourse, t: number, dt: number) {
  const n = course.rings.length,
    done = s.next - 1;
  if (!course.laps || done === 0 || done % n !== 0) return;
  let before = 0;
  for (const lap of s.lapTimesS) before += lap;
  s.lapTimesS.push(s.clockS - dt * (1 - t) - before);
}

function miss(s: CourseState) {
  s.missed++;
  s.penaltyS += MISS_PENALTY_S;
}

/** Ends the run when the last ring is behind it, taking off the part of the step after the crossing at `t`. */
function finishIfLast(s: CourseState, count: number, t: number, dt: number) {
  if (s.next < count) return null;
  s.finished = true;
  s.clockS -= dt * (1 - t);
  const total = totalTimeS(s);
  if (s.bestS === null || total < s.bestS) s.bestS = total;
  return CourseEvent.FINISHED;
}

/**
 * The first course: ten rings in a loop around Torget, starting across the square from the RC toys' stand (RC_STAND_SPOT), climbing
 * over the shops to the east to 40 m, coming back low from the west and ending 8 m over the square. A first layout for
 * the level designer to refine; consecutive rings are 55–120 m apart and turn gently enough for the plane at 15 m/s.
 */
export const TORGET_RINGS: RingCourse = {
  id: 'torget-rings',
  name: 'Ringarna över Torget',
  parTimeS: 45,
  rings: [
    { x: -10, y: 10, z: -20, h: 0.5, radiusM: 3 },
    { x: 20, y: 18, z: -75, h: 0.88, radiusM: 3 },
    { x: 80, y: 28, z: -95, h: 1.7, radiusM: 3 },
    { x: 135, y: 35, z: -60, h: 2.53, radiusM: 3 },
    { x: 150, y: 40, z: 5, h: -2.98, radiusM: 3 },
    { x: 115, y: 25, z: 60, h: -2.27, radiusM: 3 },
    { x: 55, y: 15, z: 85, h: -1.57, radiusM: 3 },
    { x: -60, y: 20, z: 60, h: -0.99, radiusM: 3 },
    { x: -75, y: 14, z: 0, h: 0.79, radiusM: 3 },
    { x: -25, y: 8, z: 25, h: 2.03, radiusM: 3 },
  ],
};

/**
 * The RC car's time trial: ten gates on the ground round Torggrillen and the car park beside it, three laps, starting
 * on the short straight behind Torggrillen past the toys' stand, where the car rolls off its stand through the first
 * gate. All within 56 m of where you stand to drive it, inside the car's full signal (RANGE_M): fast over the setts in
 * front of Torget 9 and down the car park's east side, across its way in from the street, a hairpin by the benches, the
 * narrow chute beside the west stalls, and between Torggrillen's north wall and its café tables back to the start.
 * Laid out by the level designer for the hand-built Torget; a gate's radius is half its width.
 */
export const TORGET_TRIAL: RingCourse = {
  id: 'torget-trial',
  name: 'Runt Torget',
  parTimeS: 60,
  look: GateLook.CONES,
  laps: 3,
  rings: [
    { x: -29, y: 0, z: 55, h: -2.95, radiusM: 2.2 },
    { x: -21.5, y: 0, z: 61, h: 1.6, radiusM: 2.5 },
    { x: -9, y: 0, z: 63.5, h: 1.45, radiusM: 3 },
    { x: 8.5, y: 0, z: 61, h: 0.45, radiusM: 2.5 },
    { x: 11.2, y: 0, z: 45, h: 0.08, radiusM: 1.75 },
    { x: 10.8, y: 0, z: 27, h: -0.25, radiusM: 2 },
    { x: 2, y: 0, z: 10, h: -0.95, radiusM: 3 },
    { x: -5.5, y: 0, z: 14, h: 3.14, radiusM: 1.75 },
    { x: -10.1, y: 0, z: 38, h: -2.95, radiusM: 1.1 },
    { x: -19.3, y: 0, z: 46.2, h: -1.38, radiusM: 0.8 },
  ],
};
