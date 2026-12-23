// A mount on a car (#2136): a turret on its body that turns to aim, with a spot behind it where whoever mans it stands,
// and the weapon it fires. The first is the bass box on EPA-gänget's gang EPA (sim/parts/bass-box.ts), which fires bass
// on the music's kicks (sim/bass-cannon.ts); the raggare's car (#1052) will bring a minigun on one. Who mans a mount and
// what they aim at is their crew's to decide (crews-lab.ts); the turret's turn is the car's (`turretYaw` on Car), so a
// player manning one later turns the same turret. Plain data and functions.

/** What a mount fires. */
export const MountWeapon = { BASS: 'bass' } as const;
export type MountWeapon = (typeof MountWeapon)[keyof typeof MountWeapon];

/** One mount, as a car part brings it. */
export interface CarMount {
  readonly weapon: MountWeapon;
  /** the turret's middle, in the car's body frame (m: +x right, -z forward), which it turns about */
  readonly pivot: { readonly x: number; readonly z: number };
  /** how fast it turns at most (rad/s) */
  readonly turnRadS: number;
  /** how far it turns either way from facing straight back (rad): the cab stops it short of facing forward. π or more
   * turns it all the way round, the short way to its target, its yaw kept within ±π */
  readonly yawMaxRad: number;
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Which way a turret turned `yaw` (rad) on a car heading `h` fires, as a heading (rad, 0 north, as a car's). At yaw 0
 * it faces straight back; a positive yaw turns it towards the car's right, as three.js's rotation.y turns its +z.
 */
export const mountHeading = (h: number, yaw: number) => wrapAngle(h + Math.PI - yaw);

/** Where the turret's middle is in the world (m), on a car at (x, z) heading `h`, written into `out`. */
export function mountAt(
  car: { readonly x: number; readonly z: number; readonly h: number },
  mount: Pick<CarMount, 'pivot'>,
  out: { x: number; z: number },
): { x: number; z: number } {
  // the car's forward is (sin h, -cos h) and its right (cos h, sin h); the body frame's +z is backwards
  const s = Math.sin(car.h),
    c = Math.cos(car.h),
    { x: px, z: pz } = mount.pivot;
  out.x = car.x + c * px - s * pz;
  out.z = car.z + s * px + c * pz;
  return out;
}

const _at = { x: 0, z: 0 };

/**
 * The turret's yaw after one step of `dt` (s) turning from `yaw` towards (tx, tz) (m), no faster than its turnRadS, and
 * no further than its yawMaxRad either way: a target ahead of the car it follows to the stop on its side, and waits. One
 * that turns all the way round takes the short way, over the cab too.
 */
export function aimMount(
  yaw: number,
  car: { readonly x: number; readonly z: number; readonly h: number },
  mount: CarMount,
  tx: number,
  tz: number,
  dt: number,
): number {
  const at = mountAt(car, mount, _at),
    heading = Math.atan2(tx - at.x, -(tz - at.z)),
    toward = wrapAngle(car.h + Math.PI - heading),
    // past the stops, out of its reach ahead: to the stop on the side it is turned to, so a target crossing the line
    // dead ahead doesn't swing it round the back to the other stop and again
    want =
      Math.abs(toward) <= mount.yawMaxRad ? toward : (yaw === 0 ? Math.sign(toward) : Math.sign(yaw)) * mount.yawMaxRad,
    most = mount.turnRadS * dt,
    turn = mount.yawMaxRad >= Math.PI ? wrapAngle(want - yaw) : want - yaw;
  return wrapAngle(yaw + Math.max(-most, Math.min(most, turn)));
}

/** How far off (rad, 0 to π) a turret firing along `heading` is from the line from its middle to (tx, tz). */
export function aimOff(
  at: { readonly x: number; readonly z: number },
  heading: number,
  tx: number,
  tz: number,
): number {
  return Math.abs(wrapAngle(Math.atan2(tx - at.x, -(tz - at.z)) - heading));
}
