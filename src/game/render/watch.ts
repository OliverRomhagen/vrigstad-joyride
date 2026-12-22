// A person who watches you go by: their facing eased towards you, the way Plåt-Pelle at Skroten and the kiosk keeper
// on Torget do. Plain angle maths, in whatever convention the caller turns its mesh by (radians).

/** `a` wrapped into −π…π, so a turn goes the short way round. */
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The facing `h` eased towards `target`, by `turnK` of the gap per second over `dt` (s), the short way round. */
export function easeHeading(h: number, target: number, dt: number, turnK: number) {
  return h + wrapAngle(target - h) * Math.min(1, dt * turnK);
}

/** `target` held to within `maxRad` either side of `rest`: someone who can turn their head and shoulders, not walk. */
export function clampHeading(target: number, rest: number, maxRad: number) {
  const off = wrapAngle(target - rest);
  return rest + Math.max(-maxRad, Math.min(maxRad, off));
}

/** Where someone at rest facing `rest` wants to face for a person at `bearing`, `distM` away: towards them while they're
 *  within `seesM` and in front (less than a right angle off `rest`), held to `maxRad` either side, else back to rest. */
export function watchTarget(bearing: number, distM: number, seesM: number, rest: number, maxRad: number) {
  if (distM > seesM || Math.abs(wrapAngle(bearing - rest)) >= Math.PI / 2) return rest;
  return clampHeading(bearing, rest, maxRad);
}
