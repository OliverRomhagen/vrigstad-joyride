// The raggare's donut challenge (lab donuts): points per full turn drifted on a car park. The combo lives while
// the car's fire does: the sparks of a drift, or the turbo's flame after it, which is the time you have to throw it the
// other way. Pure: plain data, stepped with the sim.
import { wrap } from '#world/math';
import { pointInPolygon, segmentDistance } from '#world/polygon';

/** the car park by the pharmacy (OSM way id, `pa` in the data), where you start and where the raggare stands (m, rad) */
export const DONUT_LOT_ID = 66872631;
export const DONUT_START = { x: -549, z: -45, h: 0.44 };
export const DONUT_RAGGARE = { x: -520.2, z: -52.7, h: -1.15 };
/** how far outside the car park the middle of the car may be before the combo breaks (m) */
export const DONUT_LOT_MARGIN_M = 3;

/** Whether a car at (x, z) still counts as on the car park `lot` (flat x, z pairs). */
export function onDonutLot(lot: readonly number[], x: number, z: number) {
  if (pointInPolygon(lot, x, z)) return true;
  for (let i = 0; i < lot.length; i += 2) {
    const j = (i + 2) % lot.length;
    if (segmentDistance(x, z, lot[i]!, lot[i + 1]!, lot[j]!, lot[j + 1]!) <= DONUT_LOT_MARGIN_M) return true;
  }
  return false;
}

/** walk this far from the car the raggare lent you and he takes it back (m): far enough to get out and look at it */
export const DONUT_LOAN_M = 40;

/** Whether the raggare takes his car back: you ride nothing, on foot (dx, dz) from it. */
export const loanOver = (riding: boolean, dx: number, dz: number) => !riding && Math.hypot(dx, dz) >= DONUT_LOAN_M;

export const DONUT = {
  TURN_POINTS: 100,
  /** turns one way at full points; each after it is worth FADE less, down to FLOOR, so switching pays */
  FULL_TURNS: 5,
  FADE: 0.2,
  FLOOR: 0.2,
  /** rad you must have spun one way for the switch from it to raise the multiplier: a wiggle earns nothing */
  SWITCH_MIN_RAD: Math.PI,
} as const;

export const DonutEnd = { FIRE_OUT: 'fire-out', OFF_LOT: 'off-lot', CRASH: 'crash', LEFT_CAR: 'left-car' } as const;
export type DonutEnd = (typeof DonutEnd)[keyof typeof DonutEnd];

/** The car as the challenge reads it. */
export interface DonutCar {
  h: number;
  drift: number; // the way it drifts, -1 or 1; 0 when it doesn't
  boost: number; // s of turbo left
  dmg: number;
}

export interface DonutRun {
  active: boolean;
  score: number;
  mult: number;
  /** full turns in this run */
  turns: number;
  dir: number;
  /** turns since the last switch that counted, which fades what the next is worth */
  oneWay: number;
  turnRad: number; // towards the next full turn
  spunRad: number; // since the car was last thrown the other way
  lastH: number;
  lastDmg: number;
}

export const newDonutRun = (): DonutRun => ({
  active: false,
  score: 0,
  mult: 1,
  turns: 0,
  dir: 0,
  oneWay: 0,
  turnRad: 0,
  spunRad: 0,
  lastH: 0,
  lastDmg: 0,
});

/** One step, with the car you drive (null on foot) and whether it is on the car park. Why the run ended, else null. */
export function stepDonuts(run: DonutRun, car: DonutCar | null, onLot: boolean): DonutEnd | null {
  if (!run.active) {
    if (car?.drift && onLot)
      Object.assign(run, newDonutRun(), { active: true, dir: car.drift, lastH: car.h, lastDmg: car.dmg });
    return null;
  }
  const end = !car
    ? DonutEnd.LEFT_CAR
    : car.dmg > run.lastDmg
      ? DonutEnd.CRASH
      : !onLot
        ? DonutEnd.OFF_LOT
        : !car.drift && car.boost <= 0
          ? DonutEnd.FIRE_OUT
          : null;
  if (end || !car) {
    run.active = false;
    return end;
  }
  if (car.drift && car.drift !== run.dir) {
    if (run.spunRad >= DONUT.SWITCH_MIN_RAD) {
      run.mult++;
      run.oneWay = 0;
    }
    run.dir = car.drift;
    run.turnRad = run.spunRad = 0;
  }
  const turned = wrap(car.h - run.lastH) * run.dir;
  run.lastH = car.h;
  run.lastDmg = car.dmg;
  run.turnRad = Math.max(0, run.turnRad + turned);
  run.spunRad = Math.max(0, run.spunRad + turned);
  while (run.turnRad >= 2 * Math.PI) {
    run.turnRad -= 2 * Math.PI;
    run.turns++;
    run.oneWay++;
    const share = Math.max(DONUT.FLOOR, 1 - DONUT.FADE * Math.max(0, run.oneWay - DONUT.FULL_TURNS));
    run.score += Math.round(DONUT.TURN_POINTS * run.mult * share);
  }
  return null;
}
