// How firing feels (#17, lab: pickadoll): the camera's kick, the crosshair opening up, the gun jerking back, the puff
// at the muzzle and the punch of a big hit. Each weapon's feel comes from its push (knockbackOf), so a pea barely
// moves the view and the Älgstudsare snaps it up, and a new weapon feels right without a row of its own. The numbers
// are in the tunables registry (#217), as `feel.*`. Pure: no DOM, no three.js; the drawing is in ../render/shot-fx.ts.
import { knockbackOf, type Weapon } from './shots';
import type { Tunables } from './tunables';

// Each number's unit, range and meaning are in registerGunFeelTunables below, and only there; the comments keep reasons.
export const GUN_FEEL = {
  // the Älgstudsare's 200 N·s kicks the view up about 3.4°, the pickadoll's 40 N·s under a degree: by feel
  KICK_RAD_PER_NS: 0.0003,
  // a pea still gives a twitch, so every shot answers
  KICK_MIN_RAD: 0.003,
  // no more than a shotgun's, or the view leaves what you shot at
  KICK_MAX_RAD: 0.06,
  // 90% back in about 0.16 s: back before the next shot of all but the fastest weapons
  KICK_RETURN_PER_S: 14,
  // a share of the kick goes sideways, left or right, so a burst doesn't climb in a straight line
  KICK_SIDE_SHARE: 0.3,
  // the crosshair opens to 1 + this × the kick: 1.6 times its size at a shotgun's kick
  BLOOM_PER_RAD: 10,
  // the arm comes up this many times the view's kick: about 14° for the Älgstudsare
  ARM_KICK_K: 4,
  // and the gun jerks back along the arm, m per rad of kick: 9 cm for the Älgstudsare
  GUN_BACK_M_PER_RAD: 1.5,
  // the muzzle's puff: its size by push, between a pea's and a shotgun's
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
};

/** The view's kick (rad) when `w` fires one pull: its push, every pellet's, within the kick's bounds. None for a throw. */
export function kickOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets' | 'thrown'>): number {
  if (w.thrown) return 0;
  const push = knockbackOf(w) * w.pellets;
  return Math.min(GUN_FEEL.KICK_MAX_RAD, Math.max(GUN_FEEL.KICK_MIN_RAD, push * GUN_FEEL.KICK_RAD_PER_NS));
}

/** The muzzle puff's size (m) when `w` fires; 0 for a throw. */
export function puffOf(w: Pick<Weapon, 'shotMassKg' | 'speedMs' | 'pellets' | 'thrown'>): number {
  if (w.thrown) return 0;
  const push = knockbackOf(w) * w.pellets;
  return Math.min(GUN_FEEL.PUFF_MAX_M, Math.max(GUN_FEEL.PUFF_MIN_M, push * GUN_FEEL.PUFF_M_PER_NS));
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
      help: "how far a shot kicks the view up for each N·s of the weapon's push; 0 for none",
    },
    KICK_MIN_RAD: { name: 'kick-min', unit: 'rad', min: 0, max: 0.05, help: 'the smallest kick, a pea’s' },
    KICK_MAX_RAD: { name: 'kick-max', unit: 'rad', min: 0, max: 0.3, help: 'the largest kick, a shotgun’s' },
    KICK_RETURN_PER_S: {
      name: 'kick-return',
      unit: '1/s',
      min: 1,
      max: 60,
      help: 'how fast the view comes back down after a kick',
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
      help: "the muzzle puff's size for each N·s of push; 0 with puff-min 0 for none",
    },
    PUFF_MIN_M: { name: 'puff-min', unit: 'm', min: 0, max: 1, help: 'the smallest muzzle puff' },
    PUFF_MAX_M: { name: 'puff-max', unit: 'm', min: 0, max: 2, help: 'the largest muzzle puff' },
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
  });
}
