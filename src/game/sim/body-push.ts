// A standing person's body as a wall (#719): what you, the crowd and the cars stop at round Pastorn and the people who
// walk home (home-walk.ts). Plain data and a function.

/** A body standing at (x, z), facing `h` (rad, 0 looking north). */
export interface StandingBody {
  readonly x: number;
  readonly z: number;
  readonly h: number;
}

/** Pushes the circle `o` (radius r, m) out of `body` (radius bodyR, m), as a wall does. True on contact. Dead on its
 * middle, `o` goes out the way the body faces. */
export function pushOutOfBody(o: { x: number; z: number }, r: number, body: StandingBody, bodyR: number): boolean {
  const dx = o.x - body.x,
    dz = o.z - body.z,
    apart = r + bodyR;
  if (Math.abs(dx) >= apart || Math.abs(dz) >= apart) return false;
  const d = Math.hypot(dx, dz);
  if (d >= apart) return false;
  const nx = d > 1e-6 ? dx / d : Math.sin(body.h),
    nz = d > 1e-6 ? dz / d : -Math.cos(body.h);
  o.x = body.x + nx * apart;
  o.z = body.z + nz * apart;
  return true;
}
