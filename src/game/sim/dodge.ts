// Will this car hit me? The test a person or an animal runs before jumping out of a car's way: lifted from Bulten's leap
// (yard-dog.ts), so the yard dog and the pedestrians judge a car coming at them the same way.

type Point = { x: number; z: number };

/** What a dodger looks for in a car: how fast it must be going, how soon it would reach them, and how wide its path is. */
export interface DodgeRule {
  minMs: number; // slower than this (m/s) and it's no threat
  warnS: number; // it would reach them within this long (s)
  pathHalfM: number; // its path passes closer than this to them (m): half a car's width, their own, and a margin
  seeM?: number; // and it's no farther ahead than this (m): unset, any distance warnS allows
}

/** Where a car coming at someone is going, and where they are across its path; written by `carComing`, so no allocation. */
export interface Incoming {
  fx: number; // the way it is going, as a unit vector
  fz: number;
  ahead: number; // how far ahead of the car they are, along its way (m)
  side: number; // how far to the right of its path, as it goes (m); negative is to the left
}

/**
 * Whether a car at (cx, cz), travelling along `travelH` (rad, 0 is north) at `v` (m/s, negative reversing), is coming at the
 * one standing at p under `rule`. True fills `out`.
 */
export function carComing(
  p: Point,
  cx: number,
  cz: number,
  travelH: number,
  v: number,
  rule: DodgeRule,
  out: Incoming,
) {
  const speed = Math.abs(v);
  if (!(speed >= rule.minMs)) return false; // a car with no speed set is standing
  const dx = p.x - cx,
    dz = p.z - cz,
    reach = Math.min(speed * rule.warnS, rule.seeM ?? Number.POSITIVE_INFINITY);
  if (dx * dx + dz * dz > (reach + rule.pathHalfM) ** 2) return false;
  const dir = Math.sign(v),
    fx = Math.sin(travelH) * dir,
    fz = -Math.cos(travelH) * dir,
    ahead = dx * fx + dz * fz,
    side = dx * -fz + dz * fx;
  if (ahead < -rule.pathHalfM || ahead > reach || Math.abs(side) > rule.pathHalfM) return false;
  out.fx = fx;
  out.fz = fz;
  out.ahead = ahead;
  out.side = side;
  return true;
}

/**
 * The way out of an incoming car's path, to the side s (+1 right, -1 left, as it goes): how far across it to go to stand
 * `clearM` outside its path, from where they are now (m, along the side direction; negative moves to the left).
 */
export const dodgeBy = (into: Incoming, s: number, pathHalfM: number, clearM: number) =>
  s * (pathHalfM + clearM) - into.side;

/** The side a dodger leaps to first: the side of the path they're already on. */
export const awaySide = (into: Incoming): 1 | -1 => (into.side >= 0 ? 1 : -1);
