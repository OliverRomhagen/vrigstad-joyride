// How firing feels (#17): the gun's kick, the camera following it, the crosshair opening up, the gun jerking back, the size
// of the flash at the muzzle and the punch of a big hit. Each weapon's feel comes from its push (knockbackOf), so a pea barely
// moves the view and the Älgstudsare snaps it up, and a new weapon feels right without a row of its own. The numbers
// are in the tunables registry (#217), as `feel.*`. Pure: no DOM, no three.js; the drawing is in ../render/shot-fx.ts.

import { STEP_S } from './fixed-step';
import { registerRecoilTunables } from './recoil';
import { BURST_GAP_S, knockbackOf, type Weapon } from './shots';
import type { Tunables } from './tunables';

// Each number's unit, range and meaning are in registerGunFeelTunables below, and only there; the comments keep reasons.
export const GUN_FEEL = {
  // the gun's kick, which the arm, the gun and the crosshair show: the Älgstudsare's 200 N·s kicks about 3.4°, the
  // pickadoll's 40 N·s under a degree. By feel
  KICK_RAD_PER_NS: 0.0003,
  // a pea still gives a twitch, so every shot answers: 0.003 left the Luftgevär's and the pea guns' unseen
  KICK_MIN_RAD: 0.005,
  // no more than a shotgun's, or the view leaves what you shot at
  KICK_MAX_RAD: 0.06,
  // 90% back in about 0.16 s: back before the next shot of all but the fastest weapons
  KICK_RETURN_PER_S: 14,
  // the view follows a third of the gun's kick: the whole of it, at once, swung the whole village with every shot
  // (the playtest of #920). Through a spring, so it rises over about 45 ms and settles with a small overshoot
  VIEW_KICK_SHARE: 0.33,
  VIEW_KICK_HZ: 4,
  VIEW_KICK_DAMPING: 0.6, // of 1 for no overshoot at all
  // a share of the view's kick could go left or right; none, since the side jitter read as noise
  KICK_SIDE_SHARE: 0,
  // the crosshair opens to 1 + this × the kick: 1.6 times its size at a shotgun's kick
  BLOOM_PER_RAD: 10,
  // the arm comes up this many times the gun's kick: about 14° for the Älgstudsare
  ARM_KICK_K: 4,
  // and the gun jerks back along the arm, m per rad of kick: 9 cm for the Älgstudsare
  GUN_BACK_M_PER_RAD: 1.5,
  // the muzzle's puff: its size by push, between a pea's and a shotgun's. No puff is drawn any more; the muzzle flash is
  // sized by it (flashScaleOf), so a pea's flash is small and a shotgun's big
  PUFF_M_PER_NS: 0.001,
  PUFF_MIN_M: 0.06,
  PUFF_MAX_M: 0.18,
  // a big hit (a headshot, a throw) narrows the view this share for a moment
  PUNCH_K: 0.05,
  PUNCH_RETURN_PER_S: 10,
  // the crosshair shows a ring filling up between shots for weapons that wait at least this long
  COOL_RING_MIN_S: 0.5,
  // a blast this near you shakes the camera, the nearer the harder, as a crash of this much damage would
  BLAST_SHAKE_M: 25,
  BLAST_SHAKE_DMG: 45,
  // a hit pause (#1491): a hit on a person, a car or a prop it moves this heavy holds the picture for a moment: the
  // Älgstudsare's 200 N·s and a grenade's, not the Pickadoll's 40 even on the head. Two frames at 60 a second, and three from an Älgstudsare headshot: one
  // frame (17 ms) can't be felt, and four reads as a stall
  HITSTOP_FROM_NS: 90,
  HITSTOP_S: 2 / 60,
  HITSTOP_LONG_FROM_NS: 250,
  HITSTOP_LONG_S: 3 / 60,
};

/**
 * The gun's kick (rad) when `w` fires one pull, which the arm, the gun and the crosshair show (the view follows a
 * share): its push, every pellet's, within the kick's bounds. None for a throw. */
export function kickOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets' | 'thrown'>): number {
  if (w.thrown) return 0;
  const push = knockbackOf(w) * w.pellets;
  return Math.min(GUN_FEEL.KICK_MAX_RAD, Math.max(GUN_FEEL.KICK_MIN_RAD, push * GUN_FEEL.KICK_RAD_PER_NS));
}

/** how long steadyKickOf holds the trigger: long enough for the slowest pile-up to settle (s) */
const STEADY_FIRE_S = 2;

/**
 * The most `w`'s kick builds to with the trigger held (rad). Each shot adds kickOf, which eases back between shots
 * (KICK_RETURN_PER_S), so a fast gun's small kicks pile up, the minigun's to over three of them, and so do a burst's:
 * fired as pickadoll.ts fires, a shot at most a frame (at 60 frames a second, the most common and the coarsest), what a
 * frame overshot coming off the next wait, which makes some of the minigun's waits a frame short, and a burst's shots
 * BURST_GAP_S apart. A spinning-up minigun only waits longer, so it builds less.
 */
export function steadyKickOf(
  w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets' | 'thrown' | 'coolS' | 'burst'>,
): number {
  const kick = kickOf(w);
  if (kick === 0) return 0;
  const back = Math.exp(-GUN_FEEL.KICK_RETURN_PER_S * STEP_S);
  let kickUp = 0,
    peak = 0,
    coolS = 0,
    burstLeft = 0;
  for (let frame = 0; frame * STEP_S < STEADY_FIRE_S; frame++) {
    coolS -= STEP_S;
    if (coolS <= 0) {
      burstLeft = burstLeft > 0 ? burstLeft - 1 : w.burst - 1;
      coolS = Math.max(coolS, -STEP_S) + (burstLeft > 0 ? BURST_GAP_S : w.coolS);
      kickUp += kick;
      peak = Math.max(peak, kickUp);
    }
    kickUp *= back;
  }
  return peak;
}

/** The view's kick: its angle up (rad) and how fast it turns (rad/s), a spring that pushViewKick pushes and stepViewKick moves. */
export interface ViewKick {
  angle: number;
  speed: number;
}

// a spring's highest point after a push of speed v0 is v0 / ωn times this (its damping ζ under 1)
function peakShare(damping: number) {
  const d = Math.min(0.99, Math.max(0.01, damping)),
    root = Math.sqrt(1 - d * d);
  return Math.exp((-d / root) * Math.atan2(root, d));
}

/** Pushes the view's spring for a gun's kick of `kickRad`, so it rises to VIEW_KICK_SHARE of it. */
export function pushViewKick(v: ViewKick, kickRad: number): void {
  const w = 2 * Math.PI * GUN_FEEL.VIEW_KICK_HZ;
  v.speed += (kickRad * GUN_FEEL.VIEW_KICK_SHARE * w) / peakShare(GUN_FEEL.VIEW_KICK_DAMPING);
}

// the spring is stepped no coarser than this, or it can fly apart on a slow frame; and no coarser than half a radian of
// its own turn, which keeps it stable at every speed and damping the registry allows (h·ω ≤ 0.5)
const VIEW_STEP_S = 1 / 120;

/** Moves the view's spring on by `dt` seconds, back towards 0. */
export function stepViewKick(v: ViewKick, dt: number): void {
  const w = 2 * Math.PI * GUN_FEEL.VIEW_KICK_HZ,
    c = 2 * GUN_FEEL.VIEW_KICK_DAMPING * w,
    n = Math.ceil(dt / Math.min(VIEW_STEP_S, 0.5 / w));
  for (let i = 0; i < n; i++) {
    v.speed += (-w * w * v.angle - c * v.speed) * (dt / n);
    v.angle += v.speed * (dt / n);
  }
  if (Math.abs(v.angle) < 1e-6 && Math.abs(v.speed) < 1e-4) v.angle = v.speed = 0;
}

/** The muzzle puff's size (m) when `w` fires, which its flash is sized by (flashScaleOf); 0 for a throw. */
export function puffOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets' | 'thrown'>): number {
  if (w.thrown) return 0;
  const push = knockbackOf(w) * w.pellets;
  return Math.min(GUN_FEEL.PUFF_MAX_M, Math.max(GUN_FEEL.PUFF_MIN_M, push * GUN_FEEL.PUFF_M_PER_NS));
}

// a muzzle flash is drawn at its own size for a puff of this size (m), between the smallest and the largest, and no
// smaller or larger than these shares of it: a pea's still shows, and a shotgun's doesn't swallow the gun. With today's
// puffs (0.06 to 0.18 m) the light guns draw it at 0.6, the shotgun, the Älgstudsare and Tysta Tora at 1.4
const FLASH_AT_PUFF_M = 0.12,
  FLASH_K_MIN = 0.6,
  FLASH_K_MAX = 1.4;

/** How big a muzzle flash is drawn for a puff of `puffM` (m), as a share of its own size: `atM` draws it at 1. */
export function flashScale(puffM: number, atM = FLASH_AT_PUFF_M): number {
  return Math.min(FLASH_K_MAX, Math.max(FLASH_K_MIN, puffM / atM));
}

/** How big `w`'s muzzle flash is drawn (flashScale), or 0 for none: a throw leaves the hand with no flash. */
export function flashScaleOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets' | 'thrown'>): number {
  const puff = puffOf(w);
  return puff ? flashScale(puff) : 0;
}

/** How long a hit that pushes `pushNs` (a headshot's extra included) holds the picture, s: 0 for none. */
export function hitStopOf(pushNs: number): number {
  if (pushNs >= GUN_FEEL.HITSTOP_LONG_FROM_NS) return GUN_FEEL.HITSTOP_LONG_S;
  return pushNs >= GUN_FEEL.HITSTOP_FROM_NS ? GUN_FEEL.HITSTOP_S : 0;
}

/** How much a blast `distM` away shakes the camera, as crash damage (CameraRig.shake); 0 out of reach. */
export function blastShake(distM: number): number {
  return distM >= GUN_FEEL.BLAST_SHAKE_M ? 0 : GUN_FEEL.BLAST_SHAKE_DMG * (1 - distM / GUN_FEEL.BLAST_SHAKE_M);
}

/** Adds the feel's numbers to the registry, as `feel.*`. */
export function registerGunFeelTunables(t: Tunables): void {
  t.addFields('feel', GUN_FEEL, {
    KICK_RAD_PER_NS: {
      name: 'kick',
      unit: 'rad/(N·s)',
      min: 0,
      max: 0.002,
      help: "how far a shot kicks the gun up for each N·s of the weapon's push; 0 for none",
    },
    KICK_MIN_RAD: { name: 'kick-min', unit: 'rad', min: 0, max: 0.05, help: 'the smallest kick, a pea’s' },
    KICK_MAX_RAD: { name: 'kick-max', unit: 'rad', min: 0, max: 0.3, help: 'the largest kick, a shotgun’s' },
    KICK_RETURN_PER_S: {
      name: 'kick-return',
      unit: '1/s',
      min: 1,
      max: 60,
      help: 'how fast the arm, the gun and the crosshair come back after a kick; the view follows view-kick-speed',
    },
    VIEW_KICK_SHARE: {
      name: 'view-kick',
      unit: 'share',
      min: 0,
      max: 2,
      help: "how much of the gun's kick the view follows; 0 keeps the view still",
    },
    VIEW_KICK_HZ: {
      name: 'view-kick-speed',
      unit: 'Hz',
      min: 0.5,
      max: 20,
      help: 'how quickly the view rises and settles after a kick; higher is snappier',
    },
    VIEW_KICK_DAMPING: {
      name: 'view-kick-damping',
      unit: 'share',
      min: 0.1,
      max: 0.99,
      help: 'how little the view overshoots as it settles; near 1 for none',
    },
    KICK_SIDE_SHARE: {
      name: 'kick-side',
      unit: 'share',
      min: 0,
      max: 1,
      help: 'how much of a kick goes left or right instead of up',
    },
    BLOOM_PER_RAD: {
      name: 'bloom',
      unit: '1/rad',
      min: 0,
      max: 40,
      help: 'how far the crosshair opens for each rad of kick',
    },
    ARM_KICK_K: { name: 'arm-kick', unit: 'share', min: 0, max: 10, help: 'how far the arm comes up, times the kick' },
    GUN_BACK_M_PER_RAD: {
      name: 'gun-back',
      unit: 'm/rad',
      min: 0,
      max: 5,
      help: 'how far the gun jerks back along the arm for each rad of kick',
    },
    PUFF_M_PER_NS: {
      name: 'puff',
      unit: 'm/(N·s)',
      min: 0,
      max: 0.01,
      help: "the muzzle puff's size for each N·s of push, which sizes its flash (0.12 m draws it at its own size)",
    },
    PUFF_MIN_M: {
      name: 'puff-min',
      unit: 'm',
      min: 0,
      max: 1,
      help: 'the smallest muzzle puff, which sizes the smallest flash',
    },
    PUFF_MAX_M: {
      name: 'puff-max',
      unit: 'm',
      min: 0,
      max: 2,
      help: 'the largest muzzle puff, which sizes the largest flash',
    },
    PUNCH_K: {
      name: 'punch',
      unit: 'share',
      min: 0,
      max: 0.3,
      help: 'how much a headshot or a throw narrows the view for a moment',
    },
    PUNCH_RETURN_PER_S: {
      name: 'punch-return',
      unit: '1/s',
      min: 1,
      max: 60,
      help: 'how fast the view widens again after a punch',
    },
    COOL_RING_MIN_S: {
      name: 'cool-ring',
      unit: 's',
      min: 0,
      max: 10,
      help: 'weapons that wait at least this long between shots show a ring filling up on the crosshair',
    },
    BLAST_SHAKE_M: {
      name: 'blast-shake-reach',
      unit: 'm',
      min: 0,
      max: 200,
      help: 'how near a blast shakes the camera',
    },
    BLAST_SHAKE_DMG: {
      name: 'blast-shake',
      unit: 'damage',
      min: 0,
      max: 150,
      help: 'how hard a blast right beside you shakes the camera, as a crash of this much damage would',
    },
    HITSTOP_FROM_NS: {
      name: 'hitstop-from',
      unit: 'N·s',
      min: 0,
      max: 1000,
      help: 'a hit on a person, a car or a prop it moves pushing this much or more holds the picture for hitstop',
    },
    HITSTOP_S: {
      name: 'hitstop',
      unit: 's',
      min: 0,
      max: 0.3,
      help: 'how long a heavy hit holds the picture; 0 for none',
    },
    HITSTOP_LONG_FROM_NS: {
      name: 'hitstop-long-from',
      unit: 'N·s',
      min: 0,
      max: 1000,
      help: 'a hit pushing this much or more holds it for hitstop-long instead',
    },
    HITSTOP_LONG_S: {
      name: 'hitstop-long',
      unit: 's',
      min: 0,
      max: 0.3,
      help: 'how long the heaviest hits hold the picture',
    },
  });
  registerRecoilTunables(t);
}
