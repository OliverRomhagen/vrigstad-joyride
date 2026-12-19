import { describe, expect, it } from 'vitest';
import { AmmoId } from '#game/sim/ammo';
import { HitKind, knockbackOf, WEAPONS, WeaponId } from '#game/sim/shots';
import { checkPatch } from '#game/sim/sounds/check';
import { SOUNDS } from '#game/sim/sounds/library';
import {
  GUN_TAKES,
  GunTake,
  gunTakeNamed,
  landSound,
  MINIGUN_SOUND,
  popOf,
  SHOT_SOUND,
  speedOf,
  WEAPON_SOUND,
  weaponSounds,
  weightOf,
} from '#game/sim/sounds/weapons';

const weapon = (id: WeaponId) => WEAPONS.find(w => w.id === id) ?? WEAPONS[0];

describe('weightOf and speedOf', () => {
  it('hear the lightest pea as no weight and the moose rifle as the heaviest and fastest', () => {
    expect(weightOf(5)).toBe(0);
    expect(weightOf(200)).toBeCloseTo(1);
    expect(weightOf(knockbackOf(weapon(WeaponId.ALGSTUDSARE)))).toBeCloseTo(1, 1);
    expect(speedOf(30)).toBe(0);
    expect(speedOf(912)).toBeCloseTo(1, 2);
  });

  it('order the guns by weight as their push does', () => {
    const w = (id: WeaponId) => weightOf(knockbackOf(weapon(id)));
    expect(w(WeaponId.ARTPUFFRA)).toBeLessThan(w(WeaponId.PICKADOLL));
    expect(w(WeaponId.PICKADOLL)).toBeLessThan(w(WeaponId.KNALLEN));
  });
});

describe('popOf', () => {
  it('gives a heavier gun a lower cork and more chest, and a fast one a crack', () => {
    const light = popOf(weapon(WeaponId.ARTPUFFRA)),
      heavy = popOf(weapon(WeaponId.KNALLEN));
    expect(heavy.toneHz).toBeLessThan(light.toneHz);
    expect(heavy.chestDepth).toBeGreaterThan(light.chestDepth);
    expect(light.crackDepth).toBe(0);
    expect(heavy.crackDepth).toBeGreaterThan(0);
  });

  it('smears a gun of many pellets, and only that', () => {
    expect(popOf(weapon(WeaponId.HAGELBOSSA)).smear).toBe(true);
    expect(popOf(weapon(WeaponId.PICKADOLL)).smear).toBe(false);
  });
});

describe('the weapon sounds', () => {
  it('are all patches the player accepts, and in the library', () => {
    for (const [id, patch] of Object.entries(weaponSounds())) {
      expect(checkPatch(patch), id).toEqual([]);
      expect(Object.hasOwn(SOUNDS, id), id).toBe(true);
    }
  });

  it('give every weapon but the minigun a sound as it fires: the minigun’s shots are its loop', () => {
    // Kaparen's two have none yet (#1769)
    const silent = new Set<WeaponId>([WeaponId.MINIGUN, WeaponId.TYSTA_TORA, WeaponId.ENTRAHAKEN]);
    for (const take of GUN_TAKES) {
      for (const w of WEAPONS) expect(SHOT_SOUND[take.id][w.id] === null, w.id).toBe(silent.has(w.id));
      expect(SOUNDS[MINIGUN_SOUND[take.id]].isLoop).toBe(true);
    }
  });
});

describe('landSound', () => {
  const land = (ammo: AmmoId, kind: HitKind, more: { weapon?: WeaponId; bounced?: boolean; wentOff?: boolean } = {}) =>
    landSound(more.weapon ?? WeaponId.PICKADOLL, ammo, kind, more.bounced ?? false, more.wentOff ?? false);

  it('splats paint, and dans with its own member', () => {
    expect(land(AmmoId.GEGGA, HitKind.GROUND)).toBe(WEAPON_SOUND.SPLAT_GEGGA);
    expect(land(AmmoId.DANS, HitKind.PERSON)).toBe(WEAPON_SOUND.SPLAT_DANS);
  });

  it('hears pang by what it hits, leaving a person to the knock-down', () => {
    expect(land(AmmoId.PANG, HitKind.CAR)).toBe(WEAPON_SOUND.PANG_DENT);
    expect(land(AmmoId.PANG, HitKind.WALL)).toBe(WEAPON_SOUND.PANG_SCUFF);
    expect(land(AmmoId.PANG, HitKind.PERSON)).toBeNull();
  });

  it('bounces the golden pea and the grenade, and bursts a grenade by its ammo', () => {
    expect(land(AmmoId.GEGGA, HitKind.GROUND, { weapon: WeaponId.GULDARTPUFFRA, bounced: true })).toBe(
      WEAPON_SOUND.PEA_TING,
    );
    expect(land(AmmoId.GEGGA, HitKind.GROUND, { weapon: WeaponId.GRANAT, bounced: true })).toBe(WEAPON_SOUND.CLINK);
    expect(land(AmmoId.PANG, HitKind.GROUND, { weapon: WeaponId.GRANAT, wentOff: true })).toBe(WEAPON_SOUND.BURST_PANG);
    expect(land(AmmoId.GEGGA, HitKind.GROUND, { weapon: WeaponId.PICKADOLL, bounced: true })).toBeNull();
  });
});

describe('the takes', () => {
  it('land paint as a wet slap in every take but the first', () => {
    for (const take of GUN_TAKES)
      expect(landSound(WeaponId.PICKADOLL, AmmoId.GEGGA, HitKind.GROUND, false, false, take.id)).toBe(
        take.id === GunTake.CORK ? WEAPON_SOUND.SPLAT_GEGGA : WEAPON_SOUND.SLAP_GEGGA,
      );
  });

  it('are named by a link, the first for a name it doesn’t know', () => {
    expect(gunTakeNamed(GunTake.WHOOF)).toBe(GunTake.WHOOF);
    expect(gunTakeNamed('nope')).toBe(GunTake.CORK);
    expect(gunTakeNamed(null)).toBe(GunTake.CORK);
  });
});

describe('many landings at once', () => {
  it('lands a shotgun’s pellets as one spatter and the minigun’s as a stream, in the slap takes', () => {
    expect(landSound(WeaponId.HAGELBOSSA, AmmoId.GEGGA, HitKind.GROUND, false, false, GunTake.SLANG)).toBe(
      'slap-spatter',
    );
    expect(landSound(WeaponId.MINIGUN, AmmoId.GEGGA, HitKind.GROUND, false, false, GunTake.REAL)).toBe('slap-stream');
    expect(landSound(WeaponId.PICKADOLL, AmmoId.GEGGA, HitKind.GROUND, false, false, GunTake.REAL)).toBe('slap-gegga');
  });

  it('carries a heavy gun’s shot further than a pea’s', () => {
    const sounds = weaponSounds();
    expect(sounds['slang-algstudsare'].mix.maxM).toBeGreaterThan(sounds['slang-artpuffra'].mix.maxM ?? 0);
  });
});
