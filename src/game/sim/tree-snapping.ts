// A car snaps a tree it drives into hard enough: the trunk stops colliding just before the car
// reaches it, the car loses speed, and the tree falls the way the car was going. How hard is the car's weight times its
// speed, against the trunk's thickness: a Volvo snaps a birch at 15 to 44 km/h by its size, 23 for a middling one, and
// a grown spruce at about 44 km/h, where a tractor pushes over the whole forest at 15 to 21 km/h. Short of that the
// trunk stays a wall (TreeTrunks.collide), which crashes the car as a house does. Pure: no three.js, no DOM.
import type { TreeTrunks } from '#world/tree-trunks';
import { bodyRadius, type CarBody, spineAhead, spineHalf } from './car-body';
import type { CarType } from './vehicle-spec';

/**
 * What each vehicle weighs, driver aboard, for what it can push over (kg): about the real ones. The Rapier world gives
 * every car one weight (PHYSICS.CAR_MASS_KG); these move into the vehicle specs once something else needs them.
 */
export const TREE_PUSH_KG: Readonly<Record<CarType, number>> = {
  volvo: 1300,
  saab: 1250,
  epa: 1300,
  polis: 1700,
  traktor: 6000, // a John Deere 6820 with its loader
  crosser: 200, // a 250 cc motocross bike and its rider
  flakmoped: 160, // a cargo moped, a load and its rider
  jetski: 400, // a jetski and its rider; it never reaches a tree, but every type has a weight
  buss: 14000, // a three-axle coach, empty
  rc: 2, // a 1:10 radio-controlled buggy: it snaps nothing, a trunk stops it as a wall
};

/**
 * The yardstick for snapping: a car of SNAP_REF_KG snaps a trunk of radius SNAP_REF_M at its foot at SNAP_REF_MS, about
 * 23 km/h, under the Volvo's full reverse (7 m/s), so it backs through a birch too. The speed needed grows with the
 * trunk's cross-section and falls with the weight: the Volvo needs about 44 km/h for a spruce of radius 0.3 m and 98 km/h
 * for the biggest, 0.45 m, more than it makes off the road, so that one takes a run-up from a road.
 */
const SNAP_REF_KG = 1300,
  SNAP_REF_M = 0.22,
  SNAP_REF_MS = 6.5;
/**
 * nothing snaps a trunk slower than this, however heavy or thin the trunk, about 15 km/h: a car parking against a
 * street tree, whose 0.15 m trunk the Volvo would otherwise snap at 11 km/h, or a tractor creeping up to a birch, stops
 * against it (m/s)
 */
export const SNAP_MIN_MS = 4.2;
/**
 * a trunk this much wider of the car's predicted line is snapped too: steering and a slide move the nose a few
 * centimetres a step off the line the car has now, and a trunk it then meets would crash it instead (m)
 */
const SNAP_MARGIN_M = 0.1;
/**
 * how many steps ahead of the car a trunk is snapped: the steps run after the cars move, so a trunk must go before the
 * next one, which brings the car up to one step's travel nearer
 */
const AHEAD_STEPS = 2;
/**
 * the thickest trunk a police car snaps, whatever its speed (radius, m): every street tree and about half the forest's
 * birches, the smaller half, but hardly a spruce, which start at 0.21 m. They follow you through birches, but the
 * spruce forest stays a way to lose them, through a gap only you can smash
 */
export const POLICE_SNAP_MAX_R_M = 0.22;

/** The speed a vehicle weighing `kg` needs to snap a trunk of radius `trunkR` at its foot (m/s). */
export function speedToSnap(trunkR: number, kg: number) {
  const thickness = trunkR / SNAP_REF_M;
  return Math.max(SNAP_MIN_MS, (SNAP_REF_MS * thickness * thickness * SNAP_REF_KG) / kg);
}

/**
 * The speed a car at `speed` keeps after snapping a trunk that needs `needed` (m/s): snapping takes the energy a car at
 * `needed` has, so a car only just fast enough stops as dead as against a wall, and one twice as fast keeps 87% of its
 * speed. Going faster never costs more than going slower.
 */
export const speedAfterSnap = (speed: number, needed: number) =>
  Math.sqrt(Math.max(0, speed * speed - needed * needed));

/**
 * What a snap reads of a car: its body, the way it moves (`vh`), its speed (`v`, negative in reverse, m/s) and its type,
 * for its weight.
 */
export type SnappingCar = CarBody & { vh: number; v: number; type: CarType };

const _near: number[] = [];
/** what byDistanceAhead sorts by, set before each sort, so the sort makes no closure per car per step */
const _sortBy: { trunks: TreeTrunks | null; dx: number; dz: number } = { trunks: null, dx: 0, dz: 0 };
const byDistanceAhead = (a: number, b: number) => {
  const list = _sortBy.trunks!.trunks,
    ta = list[a],
    tb = list[b];
  return ta.x * _sortBy.dx + ta.z * _sortBy.dz - (tb.x * _sortBy.dx + tb.z * _sortBy.dz);
};

/**
 * Snaps every trunk `c` would reach within AHEAD_STEPS steps of `dt` that it is going fast enough for, nearest first and
 * up to the first it isn't, slows it for each, and calls `snapped` with the car, the trunk's index, the way it falls (a unit vector along the car's travel) and the
 * speed the car lost (m/s). A trunk thicker than `maxTrunkR` (radius, m) is a wall to it at any speed. A `boxed` car's
 * body is a box of its length and width round its origin, as the Rapier chassis is (rapier-drive.ts), whose corners
 * reach past the capsule's rounded ends: what it would meet is measured to the box. Returns how many it snapped.
 */
export function snapTreesAhead<C extends SnappingCar>(
  c: C,
  trunks: TreeTrunks,
  dt: number,
  snapped: (c: C, i: number, dx: number, dz: number, lostMs: number) => void,
  maxTrunkR = Number.POSITIVE_INFINITY,
  boxed = false,
) {
  const speed = Math.abs(c.v);
  if (speed < SNAP_MIN_MS) return 0;
  const kg = TREE_PUSH_KG[c.type],
    sign = Math.sign(c.v),
    dx = Math.sin(c.vh) * sign, // the way the car travels: a car's forward is (sin, -cos) of its heading, as in cars.ts
    dz = -Math.cos(c.vh) * sign,
    ahead = speed * dt * AHEAD_STEPS,
    s = spineHalf(c),
    o = boxed ? 0 : spineAhead(c),
    r = bodyRadius(c),
    halfL = c.T.lengthM / 2,
    reach = boxed ? Math.hypot(halfL, r) : s + r, // the furthest the body reaches from the middle it is measured round
    fx = Math.sin(c.h),
    fz = -Math.cos(c.h);
  // the spine's middle where the car will be, and the trunks within reach of where it is now or will be
  const mx = c.x + fx * o + (dx * ahead) / 2,
    mz = c.z + fz * o + (dz * ahead) / 2;
  trunks.standingNear(mx, mz, reach + ahead / 2 + SNAP_MARGIN_M, _near);
  // nearest first along the way it goes, as the car meets them: the one it reaches first takes its speed first
  if (_near.length > 1) {
    _sortBy.trunks = trunks;
    _sortBy.dx = dx;
    _sortBy.dz = dz;
    _near.sort(byDistanceAhead);
  }
  let n = 0;
  for (const i of _near) {
    const t = trunks.trunks[i];
    // the trunk's distance to the body (the gap between them), swept from now to `ahead` along the travel: nearest over
    // a few samples
    let best = Infinity;
    for (let k = 0; k <= AHEAD_STEPS; k++) {
      const shift = (ahead * k) / AHEAD_STEPS,
        cx = c.x + fx * o + dx * shift,
        cz = c.z + fz * o + dz * shift,
        ux = t.x - cx,
        uz = t.z - cz,
        u = ux * fx + uz * fz; // along the car's length
      let d: number;
      if (boxed) {
        const outL = Math.max(0, Math.abs(u) - halfL),
          outW = Math.max(0, Math.abs(ux * -fz + uz * fx) - r);
        d = Math.hypot(outL, outW);
      } else {
        const along = Math.max(-s, Math.min(s, u));
        d = Math.hypot(ux - fx * along, uz - fz * along) - r;
      }
      if (d < best) best = d;
    }
    // and in front of the car's middle, the way it goes: a trunk beside or behind it isn't run down
    if (best >= t.r + SNAP_MARGIN_M || (t.x - c.x) * dx + (t.z - c.z) * dz <= 0) continue;
    const needed = speedToSnap(t.r, kg);
    // a wall, for this car at this speed (one snapped just before may have slowed it): one the car would touch stops it,
    // so no trunk behind it is reached; one it only passes within the margin doesn't
    if (!t.canSnap || t.r > maxTrunkR || Math.abs(c.v) < needed) {
      if (best < t.r) break;
      continue;
    }
    trunks.snap(i);
    const before = Math.abs(c.v),
      lost = before - speedAfterSnap(before, needed);
    c.v -= sign * lost;
    snapped(c, i, dx, dz, lost);
    n++;
  }
  return n;
}
