// Where an RC toy's parts fit on its chassis (#2079, lab rc): a named fitting point for each slot that takes a part,
// as plain data per chassis, so a part can be drawn bolted on where it goes whatever chassis it is on. The motor fits
// at the nose, the rear deck or the mast; the guns at the mounts, where sim/toy-guns.ts fires them from. Later slots
// (the wing, the tail and the gear) are new ToySlot entries and a fit each here. No three.js, no DOM.
import { type GunMounts, HELI_GUNS, PLANE_GUNS } from './toy-guns';
import { ToySlot } from './toy-parts';

/** Which way a part at a fit faces: a motor pulls from the nose, pushes from the back, or lifts from a mast. */
export const FitDrive = { PULL: 'pull', PUSH: 'push', LIFT: 'lift' } as const;
export type FitDrive = (typeof FitDrive)[keyof typeof FitDrive];

/** A point in a chassis's own frame (m): to the right, up from its wheels' or skids' bottom, and back (−z is the nose). */
type Point = readonly [x: number, y: number, z: number];

/**
 * The stand a part that turns in the air (a propeller) is raised on at a fit, to clear the body and the ground: two
 * posts `heightM` up from the fit, from the body's surface `footM` under it, and a guard round the blades when `guarded`,
 * as an airboat's.
 */
export interface FitStand {
  readonly heightM: number;
  readonly footM: number;
  readonly guarded: boolean;
}

/** One fitting point: where a part's axis sits, which way it faces, and the stand a propeller there is raised on. */
export interface Fit {
  readonly at: Point;
  readonly drive: FitDrive;
  readonly stand?: FitStand;
}

/** The slots a chassis has fitting points for: every slot but the chassis itself. */
export type FitSlot = Exclude<ToySlot, typeof ToySlot.CHASSIS>;
type Fits = Readonly<Partial<Record<FitSlot, Fit>>>;

/**
 * A gun's fit on a toy with its guns where `mounts` says: at the mount's muzzle, facing forwards, so what is drawn and
 * where it fires from are one number.
 */
const gunFit = (mounts: GunMounts, slot: typeof ToySlot.LEFT_MOUNT | typeof ToySlot.RIGHT_MOUNT): Fit => ({
  at: mounts.muzzles[slot],
  drive: FitDrive.PULL,
});

/**
 * Each chassis's fitting points, by its part id: one for each mount and pylon it has (TOY_PARTS's `mounts` and
 * `pylons`), and the motor's.
 */
// the helicopter's pods hang where its missiles leave from
const HELI_PYLONS = HELI_GUNS.pylons!;

const CHASSIS_FITS: Readonly<Record<string, Fits>> = {
  // the nose's face, where the fuselage ends; the guns under the wing
  trainer: {
    [ToySlot.MOTOR]: { at: [0, 0.2, -0.35], drive: FitDrive.PULL },
    [ToySlot.LEFT_MOUNT]: gunFit(PLANE_GUNS, ToySlot.LEFT_MOUNT),
    [ToySlot.RIGHT_MOUNT]: gunFit(PLANE_GUNS, ToySlot.RIGHT_MOUNT),
  },
  // low on its belly skid, so the motor stands on a pylon over the wing, its blades clear of the wing and the ground
  glider: {
    [ToySlot.MOTOR]: {
      at: [0, 0.141, -0.08],
      drive: FitDrive.PULL,
      stand: { heightM: 0.14, footM: 0.035, guarded: false },
    },
  },
  // on the rear wing, clamped to it; a propeller there pushes, raised over the wing in a guard
  buggy: {
    [ToySlot.MOTOR]: {
      at: [0, 0.194, 0.16],
      drive: FitDrive.PUSH,
      stand: { heightM: 0.13, footM: 0.025, guarded: true },
    },
  },
  // on the hump over the cabin, where the mast goes up; the guns either side of the cabin
  heli: {
    [ToySlot.MOTOR]: { at: [0, 0.185, -0.02], drive: FitDrive.LIFT },
    [ToySlot.LEFT_MOUNT]: gunFit(HELI_GUNS, ToySlot.LEFT_MOUNT),
    [ToySlot.RIGHT_MOUNT]: gunFit(HELI_GUNS, ToySlot.RIGHT_MOUNT),
    [ToySlot.LEFT_PYLON]: { at: HELI_PYLONS[ToySlot.LEFT_PYLON], drive: FitDrive.PULL },
    [ToySlot.RIGHT_PYLON]: { at: HELI_PYLONS[ToySlot.RIGHT_PYLON], drive: FitDrive.PULL },
  },
};

/** Where the part in `slot` fits on the chassis `chassis` (its part id): null when that chassis has no place for it. */
export function fitOf(chassis: string | undefined, slot: FitSlot): Fit | null {
  return (chassis !== undefined && CHASSIS_FITS[chassis]?.[slot]) || null;
}
