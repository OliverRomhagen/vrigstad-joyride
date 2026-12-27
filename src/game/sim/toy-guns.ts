// The guns on an RC toy (#703, lab rc): a gun on each of the plane's or the helicopter's mounts, firing gegga, smaller
// than the player's. When each gun fires, where its shot leaves and how fast, and where the pair's shots meet ahead of
// the toy, for the aim's cross. The shot itself then flies, hits and splats as the player's do (./shots.ts), scaled by the gun's sizeK.
// Plain data and functions: no three.js, no DOM.
import { clamp } from '#world/math';
import type { Rnd } from '#world/random';
import { AMMOS, type Ammo, EffectKind } from './ammo';
import type { HomingSpec } from './homing';
import { RC_PLANE } from './rc-plane';
import { GRAVITY_MS2, knockbackOf, type Weapon, WeaponId } from './shots';
import { WEAPON_SOUND, type WeaponSoundId } from './sounds/weapons';
import { scaledPushOf } from './splat';
import { type LauncherPart, type MountedGun, type MountedLauncher, type PylonSlot, ToySlot } from './toy-parts';

/** The weapon a toy gun fires a smaller copy of: its shot, splat and push, at the gun's sizeK. */
export const TOY_GUN_FIRES = WeaponId.PICKADOLL;

/**
 * What a hit does that a toy's pellet can't: it throws or knocks no one down, sets no one dancing, dents, punctures or
 * shoves no car, and drops no spikes, the one effect that reaches you on foot (shots themselves never hit the player:
 * HitKind has no kind for them). A toy's gun takes no dans or fotanglar (toy-parts.ts), but a build sent by a peer or
 * set from the console is only a word
 */
const HURTS: readonly EffectKind[] = [
  EffectKind.THROW,
  EffectKind.KNOCK,
  EffectKind.DANCE,
  EffectKind.DAMAGE,
  EffectKind.PUNCTURE,
  EffectKind.SHOVE,
  EffectKind.SPIKES,
];

/**
 * Each ammo as a toy gun's shot lands on people and cars, in AMMOS's order: its splat, stare and spatter, without what
 * HURTS. Toys hurt nobody: pang from a toy only wears down another player's plane (./toy-hits.ts, which reads the ammo
 * whole).
 */
export const TOY_AMMOS: readonly Ammo[] = AMMOS.map(a => ({
  ...a,
  effects: a.effects.filter(e => !HURTS.includes(e.kind)),
}));

/** m ahead of the toy where the two guns' lines meet, as it sees them: they are toed in towards it */
const CONVERGE_M = 25;

type MountSlot = MountedGun['slot'];
type Point = readonly [x: number, y: number, z: number];

/**
 * Where a toy's guns are: each mount's muzzle in the toy's own frame as its mesh is drawn (m to the right, up from its
 * wheels' or skids' bottom, and ahead: −z is the nose), and how far its sim's `y` is above that bottom (m).
 */
export interface GunMounts {
  readonly muzzles: Readonly<Record<MountSlot, Point>>;
  readonly baseM: number;
  /** each pylon's launcher's mouth, as the muzzles are: none on a toy with no pylons */
  readonly pylons?: Readonly<Record<PylonSlot, Point>>;
}

/** The plane's guns: under the wing, either side of its struts; its `y` is GEAR_M above its wheels' bottom. */
export const PLANE_GUNS: GunMounts = {
  muzzles: { [ToySlot.LEFT_MOUNT]: [-0.2, 0.255, -0.26], [ToySlot.RIGHT_MOUNT]: [0.2, 0.255, -0.26] },
  baseM: RC_PLANE.GEAR_M,
};

/**
 * The helicopter's guns: either side of its cabin, their muzzles level with the bubble at the nose, their hoppers clear
 * of the skids; its pods under the ends of its stub wing, outside them; its `y` is its skids' bottom.
 */
export const HELI_GUNS: GunMounts = {
  muzzles: { [ToySlot.LEFT_MOUNT]: [-0.075, 0.085, -0.12], [ToySlot.RIGHT_MOUNT]: [0.075, 0.085, -0.12] },
  baseM: 0,
  pylons: { [ToySlot.LEFT_PYLON]: [-0.125, 0.07, -0.09], [ToySlot.RIGHT_PYLON]: [0.125, 0.07, -0.09] },
};

/**
 * How far the helicopter's guns and pods tilt on their gimbal (rad, nose up positive): down to the ground well below
 * it, and up over a roof, not so steeply they fire into its own rotor. Its owner tilts them with the camera; the others
 * in a room take the tilt it sends only within these.
 */
export const HELI_GUN_DIP_MAX_RAD = 0.8,
  HELI_GUN_LOFT_MAX_RAD = 0.5;

/** A toy's pose, as the sim has it: `y` its mounts' `baseM` above its wheels' or skids' bottom. */
interface Pose {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
}

type Vec = { x: number; y: number; z: number };

/** A shot's drawn radius, its splat's radius (m), its push (N·s) and the damage it does a car. */
export interface SizedShot {
  shotM: number;
  splatM: number;
  pushNs: number;
  damage: number;
}

/**
 * A shot's size, its splat's, its push and its damage, for a gun `sizeK` the size of `weapon`'s: the splat's radius
 * scales with the shot, so its area with sizeK squared, and its push and damage with the paint in it, as the splat's
 * own rule has them (scaledPushOf). Written into `out`.
 */
export function sizedShot(
  weapon: Pick<Weapon, 'shotM' | 'splatM' | 'shotMassKg' | 'speedMs' | 'damage'>,
  sizeK: number,
  out: SizedShot = { shotM: 0, splatM: 0, pushNs: 0, damage: 0 },
): SizedShot {
  out.shotM = weapon.shotM * sizeK;
  out.splatM = weapon.splatM * sizeK;
  out.pushNs = scaledPushOf(knockbackOf(weapon), sizeK);
  out.damage = scaledPushOf(weapon.damage, sizeK);
  return out;
}

/**
 * Shots of other players' toys that may be in the air here at once, of the weapons' SHOTS_MAX (./shots.ts): the rest
 * of the pool stays yours, so a room of planes firing can't leave your own weapon with nothing to fire
 */
export const OTHERS_SHOTS_MAX = 96;

/** Whether one more shot fits, with `inAir` in the air of which `othersInAir` are other players': `isMine` says whose. */
export const hasRoomFor = (inAir: number, othersInAir: number, isMine: boolean, max: number) =>
  inAir < max && (isMine || othersInAir < OTHERS_SHOTS_MAX);

/**
 * Whose shots a seed is for, each counted on its own: the plane's guns, the helicopter's guns and its missiles. Each
 * stream rolls other colours from the same stand and number, so the helicopter's first shot isn't the plane's. The
 * plane's is 0, which adds nothing: its seeds are what they were before the helicopter had guns.
 */
export const ShotStream = { PLANE_GUNS: 0, HELI_GUNS: 1, HELI_MISSILES: 2 } as const;
export type ShotStream = (typeof ShotStream)[keyof typeof ShotStream];

/**
 * The roll a toy's shot's colour comes from, the same on every screen: from the stand its toys belong to, `seat`, which
 * each player in a room has their own of, the shot's number `n` (its stream's shots fired before it) and its `stream`,
 * so a shot is the same colour for whoever sees it. 0 to 1.
 */
export function toyShotSeed(seat: number, n: number, stream: ShotStream = ShotStream.PLANE_GUNS): number {
  let h = Math.imul(seat + 1, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b) ^ Math.imul(stream, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** s each gun waits before it may fire again; one per gun, in the build's order. */
export type GunTimers = number[];

/** Timers for `guns`, ready to fire: the first at once, the others in turn behind it. */
export const newGunTimers = (guns: readonly MountedGun[]): GunTimers => guns.map((g, i) => readyIn(g, i, guns.length));

// s gun i of n waits after the trigger is pulled: a share of its wait, so a pair takes turns
const readyIn = (g: MountedGun, i: number, n: number) => (i * g.gun.coolS) / n;

/**
 * One step of the guns with the trigger `held`: writes the index of each gun that fires now into `out` and returns how
 * many did. Held, each fires every coolS; the pair takes turns, the second half its wait behind the first, so a stream
 * leaves them evenly. Let go, they get ready again: the first fires as soon as the trigger is pulled.
 */
export function stepGuns(
  timers: GunTimers,
  guns: readonly MountedGun[],
  held: boolean,
  dt: number,
  out: number[],
): number {
  let n = 0;
  for (let i = 0; i < guns.length; i++) {
    if (!held) {
      timers[i] = Math.max(timers[i] - dt, readyIn(guns[i], i, guns.length));
      continue;
    }
    timers[i] -= dt;
    if (timers[i] > 0) continue;
    timers[i] = Math.max(timers[i], -dt) + guns[i].gun.coolS; // what this step overshot comes off the next wait
    out[n++] = i;
  }
  return n;
}

// the toy's own frame to the world's: roll about the nose, then pitch, then heading, as its mesh turns (YXZ)
function toWorld(p: Pose, lx: number, ly: number, lz: number, out: Vec): Vec {
  const cr = Math.cos(-p.roll),
    sr = Math.sin(-p.roll),
    x1 = lx * cr - ly * sr,
    y1 = lx * sr + ly * cr,
    cp = Math.cos(p.pitch),
    sp = Math.sin(p.pitch),
    y2 = y1 * cp - lz * sp,
    z2 = y1 * sp + lz * cp,
    ch = Math.cos(-p.h),
    sh = Math.sin(-p.h);
  out.x = x1 * ch + z2 * sh;
  out.y = y2;
  out.z = -x1 * sh + z2 * ch;
  return out;
}

const _d = { x: 0, y: 0, z: 0 },
  _r = { x: 0, y: 0, z: 0 },
  _u = { x: 0, y: 0, z: 0 };

/**
 * A look of its own for a shot fired from somewhere else than a gun in the hands (a bass box's, lab crews): drawn as a
 * streak this long (m) instead of its gun's, leaving a puff this big (m) in its colour where it starts, sounding as
 * `sound` does as it leaves (null for silent), and where it lands shattering into this many shards of paint, thrown
 * out all round (0 for none).
 */
export interface ShotFlare {
  streakM: number;
  puffM: number;
  sound: WeaponSoundId | null;
  shatterInto: number;
}

/** Where a shot leaves (x, y, z, m) and its speed (vx, vy, vz, m/s). */
export interface GunShot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

/** The velocity of a toy at `p` flying `v` m/s along its nose, as a plane flies: into `out`. */
export function alongNose(p: Pose, v: number, out: Vec): Vec {
  toWorld(p, 0, 0, -v, out);
  return out;
}

/**
 * The shot the gun `mounted` fires from a toy at `p` moving at `carry` (m/s), its guns where `mounts` says: from its
 * muzzle, towards where the pair's lines meet, within its spread (two rolls of `rnd`), at its speed plus the toy's.
 * Written into `out`.
 */
export function gunShot(
  p: Pose,
  carry: Readonly<Vec>,
  mounted: MountedGun,
  rnd: Rnd,
  out: GunShot,
  mounts: GunMounts = PLANE_GUNS,
): GunShot {
  const [mx, my, mz] = mounts.muzzles[mounted.slot],
    { gun } = mounted,
    base = p.y - mounts.baseM;
  toWorld(p, mx, my, mz, _d);
  out.x = p.x + _d.x;
  out.y = base + _d.y;
  out.z = p.z + _d.z;
  // the gun's line, in the toy's frame: from its muzzle to the point the pair meets, on the guns' height
  const dx = -mx,
    dz = -CONVERGE_M - mz,
    len = Math.hypot(dx, dz),
    a = (rnd() * 2 - 1) * gun.spreadRad,
    b = (rnd() * 2 - 1) * gun.spreadRad;
  toWorld(p, dx / len, 0, dz / len, _d);
  toWorld(p, 1, 0, 0, _r);
  toWorld(p, 0, 1, 0, _u);
  out.vx = (_d.x + _r.x * a + _u.x * b) * gun.speedMs + carry.x;
  out.vy = (_d.y + _r.y * a + _u.y * b) * gun.speedMs + carry.y;
  out.vz = (_d.z + _r.z * a + _u.z * b) * gun.speedMs + carry.z;
  return out;
}

/**
 * Where the guns' shots cross the toy's line, for a toy at `p` moving at `carry` (m/s) with `gun`'s muzzle speed: they
 * are toed in to meet CONVERGE_M ahead as the toy sees them, and carry its speed too, so they meet further on from
 * where it is now, dropped as far as a shot falls on the way. What stands there now is what they hit: the aim's cross
 * is drawn there. Written into `out`.
 */
export function aimPoint(
  p: Pose,
  carry: Readonly<Vec>,
  gun: Pick<MountedGun['gun'], 'speedMs'>,
  out: Vec,
  mounts: GunMounts = PLANE_GUNS,
): Vec {
  const [, my] = mounts.muzzles[ToySlot.LEFT_MOUNT],
    t = CONVERGE_M / gun.speedMs;
  toWorld(p, 0, my, -CONVERGE_M, out);
  out.x += p.x + carry.x * t;
  out.y += p.y - mounts.baseM + carry.y * t - (GRAVITY_MS2 * t * t) / 2;
  out.z += p.z + carry.z * t;
  return out;
}

/**
 * The missile the launcher `mounted` fires from a toy at `p` moving at `carry` (m/s), its pylons where `mounts` says:
 * from its pod's mouth, straight along the toy's nose at the launcher's speed plus the toy's. Written into `out`; null
 * when the toy has no such pylon.
 */
export function missileShot(
  p: Pose,
  carry: Readonly<Vec>,
  mounted: MountedLauncher,
  out: GunShot,
  mounts: GunMounts,
): GunShot | null {
  const at = mounts.pylons?.[mounted.slot];
  if (!at) return null;
  toWorld(p, at[0], at[1], at[2], _d);
  out.x = p.x + _d.x;
  out.y = p.y - mounts.baseM + _d.y;
  out.z = p.z + _d.z;
  toWorld(p, 0, 0, -mounted.launcher.speedMs, _d);
  out.vx = _d.x + carry.x;
  out.vy = _d.y + carry.y;
  out.vz = _d.z + carry.z;
  return out;
}

/** How an RC toy's missile flies, besides where it leaves and how fast: how it homes, and how long its motor burns (s). */
export interface MissileFlight {
  homing?: HomingSpec;
  burnS: number;
}

/**
 * How a missile looks and sounds (ShotFlare): a straight rocket a long streak, a homing one a short one, as its trail
 * shows its curve; each a puff of its paint as it leaves, and a burst of shards where it lands, the big splat that a
 * pea's isn't. It sounds its motor catching as it leaves; its burn is a loop of its own, which follows it (#2004).
 */
const ROCKET_FLARE: Readonly<ShotFlare> = {
    streakM: 1.4,
    puffM: 0.3,
    sound: WEAPON_SOUND.MISSILE_LAUNCH,
    shatterInto: 10,
  },
  HOMING_FLARE: Readonly<ShotFlare> = { ...ROCKET_FLARE, streakM: 0.6, shatterInto: 8 };

/**
 * The pod the next missile leaves from: of the launchers `ls`, those whose missiles home as `homing` says, taken in
 * turn by `n`, the missiles fired before it. Null when none of them do. Without a new array, so a frame can ask.
 */
export function pickLauncher(ls: readonly MountedLauncher[], homing: boolean, n: number): MountedLauncher | null {
  let count = 0;
  for (const l of ls) if (!!l.launcher.homing === homing) count++;
  if (!count) return null;
  let k = n % count;
  for (const l of ls) if (!!l.launcher.homing === homing && k-- === 0) return l;
  return null;
}

/**
 * The helicopter as its guns and pods fire from it, into `out`: where `p` has it, along its heading, tilted up or down
 * by `aim` (rad, nose up positive, within its gimbal's range). Its guns are on a gimbal, so the nose it dips to fly
 * forward, and the roll of a sideways drift, don't throw its shots into the ground: the aim does.
 */
export function heliGunPose(p: Readonly<Pose>, aim: number, out: Pose): Pose {
  out.x = p.x;
  out.y = p.y;
  out.z = p.z;
  out.h = p.h;
  out.pitch = clamp(aim, -HELI_GUN_DIP_MAX_RAD, HELI_GUN_LOFT_MAX_RAD);
  out.roll = 0;
  return out;
}

/** The look a launcher's missiles fly with. */
export const missileFlare = (launcher: Pick<LauncherPart, 'homing'>) => (launcher.homing ? HOMING_FLARE : ROCKET_FLARE);
