// A ring course (#2068): hoops hung over Vrigstad, flown through in order against the clock, as in Pilotwings 64's ring
// courses. The rules only know a point that moves from one step to the next, so the RC plane flies it and a helicopter
// can later. Plain data and functions: no three.js, no DOM.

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

export interface RingCourse {
  /** kebab-case, as a lab or vehicle id */
  id: string;
  name: string;
  rings: readonly Ring[];
  /** s a good run takes, to measure a result against */
  parTimeS: number;
}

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
}

export function newCourseState(): CourseState {
  return { next: 0, started: false, finished: false, clockS: 0, missed: 0, penaltyS: 0, bestS: null };
}

/** Puts the run back to its start, keeping the best time. */
export function restartCourse(s: CourseState) {
  s.next = 0;
  s.started = false;
  s.finished = false;
  s.clockS = 0;
  s.missed = 0;
  s.penaltyS = 0;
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
  const rings = course.rings;
  if (s.finished || rings.length === 0) return CourseEvent.NONE;
  if (!s.started) {
    const c = crossing(rings[0], groundAt, from, to);
    if (!c || c.offM > rings[0].radiusM) return CourseEvent.NONE;
    s.started = true;
    s.clockS = dt * (1 - c.t);
    s.next = 1;
    return finishIfLast(s, rings.length, c.t, dt) ?? CourseEvent.STARTED;
  }
  s.clockS += dt;
  const ring = rings[s.next],
    c = crossing(ring, groundAt, from, to);
  if (c && c.offM <= ring.radiusM) {
    s.next++;
    return finishIfLast(s, rings.length, c.t, dt) ?? CourseEvent.PASSED;
  }
  if (c && c.offM <= MISS_REACH_M) {
    miss(s);
    s.next++;
    return finishIfLast(s, rings.length, c.t, dt) ?? CourseEvent.MISSED;
  }
  const after = rings[s.next + 1],
    skip = after && crossing(after, groundAt, from, to);
  if (skip && skip.offM <= after.radiusM) {
    miss(s);
    s.next += 2;
    return finishIfLast(s, rings.length, skip.t, dt) ?? CourseEvent.MISSED;
  }
  return CourseEvent.NONE;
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
