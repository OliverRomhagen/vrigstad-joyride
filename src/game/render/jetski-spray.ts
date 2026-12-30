// The spray a jetski throws (#2786): a rooster tail off its stern under throttle once it planes, a sheet off its outer
// side when the stern slides in a turn, and foam left on the water behind it, its wake. Drawn from the shared puff ring
// (puffs.ts), which a drift's smoke, the only other big user, never needs out on a lake. Read-only on the sim.
import type { Car } from '#game/cars';
import { Locomotion } from '#game/sim/vehicle-spec';
import { isAground, type ShoreDistance } from '#game/sim/water-drive';
import { col } from '#world/three-legacy';
import { type PuffLook, type PuffPool, puffsOwed } from './puffs';
import type { Pose } from './smoothing';

/** the speed a hull planes at (m/s): below it, no rooster tail */
export const SPRAY_MIN_MS = 6;
/** the speed past planing where the rooster tail is at its fullest (m/s) */
const SPRAY_FULL_MS = 14;
/** the slide (rad) past which the outer side throws a sheet, and the speed it needs (m/s) */
const SIDE_SLIP_RAD = 0.15,
  SIDE_MIN_MS = 5;
/** the slide (rad) at which the side spray is at its fullest */
const SIDE_FULL_RAD = 0.5;
/** puffs a second at full spray: the rooster tail and the side sheet */
const TAIL_PER_S = 26,
  SIDE_PER_S = 20;
/** one foam puff per this far travelled (m), at this speed or more (m/s) */
const WAKE_SPACING_M = 1.5,
  WAKE_MIN_MS = 2;
/** how far behind and beside the hull's middle the spray leaves it (m) */
const STERN_M = 1.6,
  SIDE_M = 0.6;
/** further than this in one frame is a jump, not a ride (m) */
const TELEPORT_M = 20;

const _shares = { tail: 0, side: 0 }; // sprayShares' result, reused so a frame allocates nothing
/** How hard each spray runs now, 0 to 1, by the hull's speed (m/s), throttle (0 to 1) and slide (rad). The result is reused: read it at once. */
export function sprayShares(v: number, thr: number, slip: number) {
  _shares.tail = Math.min(1, Math.max(0, (v - SPRAY_MIN_MS) / SPRAY_FULL_MS)) * Math.max(0, thr);
  _shares.side =
    v > SIDE_MIN_MS && Math.abs(slip) > SIDE_SLIP_RAD
      ? Math.min(1, (Math.abs(slip) - SIDE_SLIP_RAD) / (SIDE_FULL_RAD - SIDE_SLIP_RAD))
      : 0;
  return _shares;
}

const WHITE = col(0xf4f8fa);
const FOAM = col(0xe6eef0);
const tailLook: PuffLook = { life: 0.7, rise: 2.4, vx: 0, vz: 0, size: 0.45, grow: 1.3, alpha: 0.75, color: WHITE };
const sideLook: PuffLook = { life: 0.5, rise: 1.4, vx: 0, vz: 0, size: 0.35, grow: 1, alpha: 0.6, color: WHITE };
const wakeLook: PuffLook = { life: 2.5, rise: 0, vx: 0, vz: 0, size: 0.7, grow: 2.2, alpha: 0.35, color: FOAM };

export interface JetskiSprayDeps {
  puffs: Pick<PuffPool, 'emit'>;
  /** the lakes' surface with its waves (m), where the spray leaves the water */
  surfaceAt: (x: number, z: number) => number;
  /** metres to the lakes' waterline, as the sim keeps hulls to it: a hull up on the bank throws no spray */
  shoreDistance: ShoreDistance;
}

/** Throws the spray of the jetski you ride; update once a frame with where it is drawn. */
export class JetskiSpray {
  private readonly g: JetskiSprayDeps;
  private tailOwed = 0;
  private sideOwed = 0;
  private sinceWakeM = 0;
  private lastX = 0;
  private lastZ = 0;
  private hasLast = false; // lastX and lastZ hold where it was drawn last frame

  constructor(g: JetskiSprayDeps) {
    this.g = g;
  }

  update(dt: number, c: Car | null, at: Readonly<Pose>) {
    if (!c || c.T.locomotion !== Locomotion.WATER || isAground(c, this.g.shoreDistance)) {
      this.hasLast = false;
      this.tailOwed = this.sideOwed = this.sinceWakeM = 0;
      return;
    }
    const { puffs, surfaceAt } = this.g,
      v = Math.abs(c.v),
      fx = Math.sin(at.h),
      fz = -Math.cos(at.h), // forward
      { tail, side } = sprayShares(v, c.thr, c.slip);
    const n = puffsOwed(this.tailOwed, dt, TAIL_PER_S * tail);
    this.tailOwed = tail > 0 ? this.tailOwed + dt * TAIL_PER_S * tail - n : 0;
    for (let i = 0; i < n; i++) {
      const x = at.x - fx * STERN_M,
        z = at.z - fz * STERN_M;
      tailLook.vx = -fx * v * 0.35; // thrown back, slower than the hull runs away from it
      tailLook.vz = -fz * v * 0.35;
      puffs.emit(x, surfaceAt(x, z) + 0.3, z, tailLook);
    }
    const m = puffsOwed(this.sideOwed, dt, SIDE_PER_S * side);
    this.sideOwed = side > 0 ? this.sideOwed + dt * SIDE_PER_S * side - m : 0;
    // the outer side of the turn: the stern slides out the opposite way the nose turns, slip = h - vh
    const out = -Math.sign(c.slip),
      rx = -fz * out,
      rz = fx * out; // right of the nose is (-fz, fx)
    for (let i = 0; i < m; i++) {
      const x = at.x + rx * SIDE_M,
        z = at.z + rz * SIDE_M;
      sideLook.vx = rx * v * 0.25;
      sideLook.vz = rz * v * 0.25;
      puffs.emit(x, surfaceAt(x, z) + 0.2, z, sideLook);
    }
    const moved = this.hasLast ? Math.hypot(at.x - this.lastX, at.z - this.lastZ) : 0;
    if (moved < TELEPORT_M) this.sinceWakeM += moved; // `go vattenskoter` leaves no trail of foam across the village
    this.lastX = at.x;
    this.lastZ = at.z;
    this.hasLast = true;
    if (v < WAKE_MIN_MS) this.sinceWakeM = 0;
    while (this.sinceWakeM >= WAKE_SPACING_M) {
      this.sinceWakeM -= WAKE_SPACING_M;
      const x = at.x - fx * STERN_M,
        z = at.z - fz * STERN_M;
      puffs.emit(x, surfaceAt(x, z) + 0.05, z, wakeLook);
    }
  }
}
