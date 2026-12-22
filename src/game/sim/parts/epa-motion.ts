// The EPA-traktor's look parts that move (#466): the LGF sign's LED blink and the fluffy dice's swing. Plain numbers in, numbers
// out (no three.js, no DOM); the drawers in render/car-parts/ read them each frame. None of it touches the car's numbers.

/** The LED sign's blinks per second, and how much of each blink it is lit (0..1). */
export const LGF_BLINK_HZ = 1.6;
const LGF_BLINK_ON_SHARE = 0.5;
/** How long a switch takes, as a share of one blink: soft edges, as an LED driver's, not a square wave. */
const LGF_BLINK_EDGE_SHARE = 0.08;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How lit the blinking LGF sign is at `timeS` (0 dark, 1 full). Steady at full for someone who asked for less motion. */
export function lgfGlow(timeS: number, calm: boolean) {
  if (calm) return 1;
  const phase = (((timeS * LGF_BLINK_HZ) % 1) + 1) % 1;
  return (
    smooth(0, LGF_BLINK_EDGE_SHARE, phase) *
    (1 - smooth(LGF_BLINK_ON_SHARE, LGF_BLINK_ON_SHARE + LGF_BLINK_EDGE_SHARE, phase))
  );
}

/** The dice hang from a cord: a damped pendulum swung by the car's acceleration. Angles in rad, away from straight down. */
export interface DiceSwing {
  pitch: number; // forwards (+) or backwards
  roll: number; // to the right (+) or left
  pitchRate: number;
  rollRate: number;
}
export const restingDice = (): DiceSwing => ({ pitch: 0, roll: 0, pitchRate: 0, rollRate: 0 });

const SWING_NATURAL_HZ = 1.4; // a short cord's pendulum
const SWING_DAMPING = 0.18; // share of critical damping: they settle in a few swings
const SWING_PER_MS2 = 0.09; // rad of lean the pendulum is pushed toward per m/s² of acceleration
const SWING_MAX_RAD = 0.7;
const SWING_MAX_ACC_MS2 = 12; // a wall stop is one frame, not a flinging
const SWING_MAX_STEP_S = 1 / 20; // a long frame is stepped in pieces no longer than this, which keeps the spring stable

const clamp = (x: number, lim: number) => Math.min(lim, Math.max(-lim, x));

/**
 * Steps the swing by `dt` seconds. `longAcc` is the car's acceleration along its nose (m/s², forward positive) and `latAcc`
 * across it (m/s², to the right positive): the dice lag behind, so a push forward swings them back. Steady (and at rest) when `calm`.
 */
export function stepDiceSwing(s: DiceSwing, longAcc: number, latAcc: number, dt: number, calm: boolean) {
  if (calm) {
    s.pitch = s.roll = s.pitchRate = s.rollRate = 0;
    return;
  }
  const w = 2 * Math.PI * SWING_NATURAL_HZ,
    pitchTarget = -clamp(longAcc, SWING_MAX_ACC_MS2) * SWING_PER_MS2,
    rollTarget = -clamp(latAcc, SWING_MAX_ACC_MS2) * SWING_PER_MS2;
  let left = dt;
  while (left > 0) {
    const h = Math.min(left, SWING_MAX_STEP_S);
    s.pitchRate += (w * w * (pitchTarget - s.pitch) - 2 * SWING_DAMPING * w * s.pitchRate) * h;
    s.rollRate += (w * w * (rollTarget - s.roll) - 2 * SWING_DAMPING * w * s.rollRate) * h;
    s.pitch = clamp(s.pitch + s.pitchRate * h, SWING_MAX_RAD);
    s.roll = clamp(s.roll + s.rollRate * h, SWING_MAX_RAD);
    left -= h;
  }
}
