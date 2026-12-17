// A car snaps a thin tree it drives into fast enough (lab tree-trunks): the trunk stops colliding just before the car
// reaches it, the car loses some speed, and the tree falls the way the car was going. Slower, or a thick trunk, and the
// trunk stays a wall (TreeTrunks.collide), which crashes the car as a house does. Pure: no three.js, no DOM.
import type { TreeTrunks } from '#world/tree-trunks';
import { bodyRadius, type CarBody, spineAhead, spineHalf } from './car-body';

/** a trunk this thin or thinner at its foot snaps: a birch or a young spruce, not a grown spruce or a town tree (m) */
export const SNAP_TRUNK_MAX_M = 0.22;
/**
 * a car snaps one only at this speed or more, about 23 km/h: slower, it stops against it. Under full reverse (7 m/s,
 * cars.ts), so a car backing at full speed snaps one too (m/s)
 */
const SNAP_SPEED_MS = 6.5;
/**
 * a trunk this much wider of the car's predicted line is snapped too: steering and a slide move the nose a few
 * centimetres a step off the line the car has now, and a trunk it then meets would crash it instead (m)
 */
const SNAP_MARGIN_M = 0.1;
/** the share of its speed a car keeps for each trunk it snaps */
const SNAP_KEEP = 0.8;
/**
 * how many steps ahead of the car a trunk is snapped: the steps run after the cars move, so a trunk must go before the
 * next one, which brings the car up to one step's travel nearer
 */
const AHEAD_STEPS = 2;

/** What a snap reads of a car: its body, the way it moves (`vh`) and its speed (`v`, negative in reverse, m/s). */
export type SnappingCar = CarBody & { vh: number; v: number };

const _near: number[] = [];

/**
 * Snaps every thin trunk `c` would reach within AHEAD_STEPS steps of `dt` while it is at SNAP_SPEED_MS or more, slows
 * it for each, and calls `snapped` with the trunk's index and the way it falls (a unit vector along the car's travel).
 * Returns how many it snapped.
 */
export function snapTreesAhead(
  c: SnappingCar,
  trunks: TreeTrunks,
  dt: number,
  snapped: (i: number, dx: number, dz: number) => void,
) {
  const speed = Math.abs(c.v);
  if (speed < SNAP_SPEED_MS) return 0;
  const sign = Math.sign(c.v),
    dx = Math.sin(c.vh) * sign, // the way the car travels: a car's forward is (sin, -cos) of its heading, as in cars.ts
    dz = -Math.cos(c.vh) * sign,
    ahead = speed * dt * AHEAD_STEPS,
    s = spineHalf(c),
    o = spineAhead(c),
    r = bodyRadius(c),
    fx = Math.sin(c.h),
    fz = -Math.cos(c.h);
  // the spine's middle where the car will be, and the trunks within reach of where it is now or will be
  const mx = c.x + fx * o + (dx * ahead) / 2,
    mz = c.z + fz * o + (dz * ahead) / 2;
  trunks.standingNear(mx, mz, s + r + ahead / 2 + SNAP_MARGIN_M, _near);
  let n = 0;
  for (const i of _near) {
    const t = trunks.trunks[i];
    if (!t.canSnap) continue;
    // the trunk's distance to the spine, swept from now to `ahead` along the travel: nearest over a few samples
    let best = Infinity;
    for (let k = 0; k <= AHEAD_STEPS; k++) {
      const shift = (ahead * k) / AHEAD_STEPS,
        cx = c.x + fx * o + dx * shift,
        cz = c.z + fz * o + dz * shift,
        along = Math.max(-s, Math.min(s, (t.x - cx) * fx + (t.z - cz) * fz)),
        d = Math.hypot(t.x - (cx + fx * along), t.z - (cz + fz * along));
      if (d < best) best = d;
    }
    // and in front of the car's middle, the way it goes: a trunk beside or behind it isn't run down
    if (best >= r + t.r + SNAP_MARGIN_M || (t.x - c.x) * dx + (t.z - c.z) * dz <= 0) continue;
    trunks.snap(i);
    c.v *= SNAP_KEEP;
    snapped(i, dx, dz);
    n++;
  }
  return n;
}
