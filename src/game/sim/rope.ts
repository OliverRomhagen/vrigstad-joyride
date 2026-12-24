// A string that hangs and swings from where it is held (#1904), such as the cat wand's: a few points joined in a row,
// the first held, the rest free, stepped by Verlet integration (each point keeps the move it made last step, less a
// little drag, plus gravity), then pulled back to no further apart than a segment's length. A string goes slack rather
// than push, so points closer than that are left alone. Heights are over the ground, taken as flat under the string:
// it lies on the ground (y 0) rather than through it, and drags there. Plain data and functions.

import { STEP_S } from './fixed-step';

/** A point (m): y is its height over the ground. */
export interface Point3 {
  x: number;
  y: number;
  z: number;
}

const GRAVITY_MS2 = 9.8,
  GROUND_DRAG = 0.25, // the share of its move a point loses each step of the game to the ground, while it lies on it
  PULLS = 10; // how many times a step pulls the points back together: more, the less it stretches

/** A string of `n` points: where each is, and was a step before, as x, y, z in a row (m). */
export interface Rope {
  readonly n: number;
  /** how far apart neighbouring points can be: its length over n − 1 (m) */
  readonly segM: number;
  readonly at: Float32Array;
  readonly was: Float32Array;
}

/** A string `lengthM` long of `n` points (at least 2), laid straight from `from` to `to`, at rest. */
export function makeRope(n: number, lengthM: number, from: Point3, to: Point3): Rope {
  const r: Rope = { n, segM: lengthM / (n - 1), at: new Float32Array(n * 3), was: new Float32Array(n * 3) };
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    r.at[i * 3] = r.was[i * 3] = from.x + (to.x - from.x) * f;
    r.at[i * 3 + 1] = r.was[i * 3 + 1] = from.y + (to.y - from.y) * f;
    r.at[i * 3 + 2] = r.was[i * 3 + 2] = from.z + (to.z - from.z) * f;
  }
  return r;
}

/**
 * One step of `dt` (s): the first point moved to `held`, the rest swinging after it under gravity. `drag` is the share
 * of its move a point loses to the air in a step of the game (STEP_S): a feather on a string loses far more than a rope.
 */
export function stepRope(r: Rope, dt: number, held: Point3, drag: number) {
  const { n, at, was, segM } = r,
    fall = GRAVITY_MS2 * dt * dt,
    steps = dt / STEP_S, // the drags are per step of the game: a longer step drags as much as the steps it spans
    keepAir = (1 - drag) ** steps,
    keepGround = (1 - GROUND_DRAG) ** steps;
  was[0] = at[0];
  was[1] = at[1];
  was[2] = at[2];
  at[0] = held.x;
  at[1] = held.y;
  at[2] = held.z;
  for (let i = 3; i < n * 3; i += 3) {
    const keep = at[i + 1] <= 1e-4 ? keepGround : keepAir;
    for (let k = 0; k < 3; k++) {
      const v = (at[i + k] - was[i + k]) * keep;
      was[i + k] = at[i + k];
      at[i + k] += v;
    }
    at[i + 1] -= fall;
  }
  for (let pass = 0; pass < PULLS; pass++) {
    for (let s = 0; s < n - 1; s++) {
      const a = s * 3,
        b = a + 3,
        dx = at[b] - at[a],
        dy = at[b + 1] - at[a + 1],
        dz = at[b + 2] - at[a + 2],
        d = Math.hypot(dx, dy, dz);
      if (d <= segM) continue; // slack
      // the held point doesn't move: its neighbour takes the whole pull
      const wa = s === 0 ? 0 : 0.5,
        f = (d - segM) / d;
      at[a] += dx * f * wa;
      at[a + 1] += dy * f * wa;
      at[a + 2] += dz * f * wa;
      at[b] -= dx * f * (1 - wa);
      at[b + 1] -= dy * f * (1 - wa);
      at[b + 2] -= dz * f * (1 - wa);
    }
    for (let i = 4; i < n * 3; i += 3) if (at[i] < 0) at[i] = 0;
  }
}
