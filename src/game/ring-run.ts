// The ring course flown with the RC plane (#2068, lab rc): while you fly the plane the course is there to fly, and the
// first ring is its start gate. Flying through it starts the clock; the last ring stops it, and the run's total is kept
// as a record (records-store.ts) beside the course's par. Crashing the plane or putting its remote down ends a run, and
// taking the remote again starts the next fresh. The rules of a run are in sim/ring-course.ts; this joins them to the
// plane and the records. Each player flies on their own: nothing of a run is sent to a room. No three.js, no DOM.
import type { RcLab } from './rc-lab';
import { RecordOrder, type RecordsStore } from './records-store';
import {
  CourseEvent,
  type CourseState,
  newCourseState,
  type RingCourse,
  type RingPoint,
  restartCourse,
  stepCourse,
  totalTimeS,
} from './sim/ring-course';
import { ToyKind } from './sim/toy-kinds';

/** What a step of a run did: a course's events, and a run ended before its last ring by a crash or the remote put down. */
export const RunEvent = { ...CourseEvent, ENDED: 'ended' } as const;
export type RunEvent = (typeof RunEvent)[keyof typeof RunEvent];

/** A finished run, as the finish panel shows it: times in s. */
export interface RunResult {
  totalS: number;
  clockS: number;
  penaltyS: number;
  missed: number;
  parS: number;
  /** the best total after this run, which is this run's when it is a record */
  bestS: number;
  /** the best before this run, null on the first */
  bestBeforeS: number | null;
  isRecord: boolean;
  /** false when the browser refused to save it: the best lasts only this visit */
  kept: boolean;
}

/** What a run reads from the rest of the game. */
export interface RingRunDeps {
  /** the RC toys: whether you fly the plane, whether it broke, and where it is */
  flyer: Pick<RcLab, 'steering' | 'planeBroken'> & { readonly plane: RingPoint };
  groundAt(x: number, z: number): number;
  records: Pick<RecordsStore, 'offer' | 'best'>;
  /** each event of a run as it happens, `ring` the ring it was at (the one passed or missed), or -1 */
  heard?(event: RunEvent, ring: number): void;
}

/** s past which a saved best can't be a run's: one edited by hand, or broken. A run's total is under it by far */
const BEST_MAX_S = 3600;
/** A saved best that could be a run's, or null: none, or one of 0 s or less, or over an hour. */
const believable = (s: number | null) => (s !== null && s > 0 && s <= BEST_MAX_S ? s : null);

/** The record id a course's best total is kept under. */
export const recordIdOf = (course: RingCourse) => `rings.${course.id}`;

export class RingRun {
  private readonly g: RingRunDeps;
  readonly course: RingCourse;
  readonly state: CourseState = newCourseState();
  private isFlying = false;
  private readonly last: RingPoint = { x: 0, y: 0, z: 0 }; // where the plane was after the step before
  private resultNow: RunResult | null = null;
  private runs = 0; // finished runs this visit, for the test hook

  constructor(g: RingRunDeps, course: RingCourse) {
    this.g = g;
    this.course = course;
    this.state.bestS = believable(g.records.best(recordIdOf(course)));
  }

  /** Whether you fly the plane, so the course is there to fly: the HUD and the next ring's mark show. */
  get flying() {
    return this.isFlying;
  }

  /** The last finished run, until the next starts; null before one. */
  get result(): Readonly<RunResult> | null {
    return this.resultNow;
  }

  /** One fixed step, after the toys': the plane's move this step through the course. */
  step(dt: number) {
    const { flyer } = this.g,
      flies = flyer.steering === ToyKind.PLANE && !flyer.planeBroken;
    if (!flies) {
      if (this.isFlying) this.end();
      return;
    }
    const p = flyer.plane;
    if (!this.isFlying) {
      // the remote just taken: a fresh run, from where the plane leaves your hand
      this.isFlying = true;
      restartCourse(this.state);
      this.remember(p);
      return;
    }
    const s = this.state,
      ring = s.next,
      bestBefore = s.bestS,
      event = stepCourse(s, this.course, this.last, p, dt, this.g.groundAt);
    this.remember(p);
    if (event === CourseEvent.NONE) return;
    if (event === CourseEvent.STARTED) this.resultNow = null;
    if (event === CourseEvent.FINISHED) this.finish(bestBefore);
    // a miss by skipping a ring is at the ring skipped, the one that was next
    this.g.heard?.(event, ring);
  }

  /**
   * For the test hook: the ring to fly through next (0-based) with its centre (heights above sea level) and the heading
   * it's flown, the clock and penalties (s), the best total kept, and the last finished run.
   */
  get report() {
    const s = this.state,
      r = this.course.rings[s.next];
    return {
      flying: this.isFlying,
      started: s.started,
      next: s.next,
      nextAt: r ? { x: r.x, y: this.g.groundAt(r.x, r.z) + r.y, z: r.z, h: r.h } : null,
      rings: this.course.rings.length,
      clockS: Math.round(s.clockS * 100) / 100,
      penaltyS: s.penaltyS,
      missed: s.missed,
      bestS: s.bestS,
      runs: this.runs,
      result: this.resultNow,
    };
  }

  private remember(p: RingPoint) {
    this.last.x = p.x;
    this.last.y = p.y;
    this.last.z = p.z;
  }

  // the last ring is behind you: the total offered as a record, and the course ready at its first ring again
  private finish(bestBefore: number | null) {
    const s = this.state,
      total = totalTimeS(s),
      outcome = this.g.records.offer(recordIdOf(this.course), total, RecordOrder.LOWER);
    s.bestS = believable(outcome.best) ?? total;
    this.resultNow = {
      totalS: total,
      clockS: s.clockS,
      penaltyS: s.penaltyS,
      missed: s.missed,
      parS: this.course.parTimeS,
      bestS: s.bestS,
      bestBeforeS: bestBefore,
      isRecord: outcome.isRecord,
      kept: outcome.kept,
    };
    this.runs++;
    restartCourse(s);
  }

  // the plane crashed or its remote was put down: a run under way is over, with nothing kept
  private end() {
    this.isFlying = false;
    const wasRunning = this.state.started;
    restartCourse(this.state);
    if (wasRunning) this.g.heard?.(RunEvent.ENDED, -1);
  }
}
