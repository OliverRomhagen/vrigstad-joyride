import { describe, expect, it } from 'vitest';
import { AmmoId } from '#game/sim/ammo';
import { BURST_GAP_S, HitKind, knockbackOf, WEAPONS, WeaponId } from '#game/sim/shots';
import { checkPatch } from '#game/sim/sounds/check';
import { KNOB } from '#game/sim/sounds/kinds';
import { SOUNDS } from '#game/sim/sounds/library';
import {
  landSound,
  MINIGUN_SOUND,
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
    expect(w(WeaponId.PICKADOLL)).toBeLessThan(w(WeaponId.ALGSTUDSARE));
  });
});

describe('the weapon sounds', () => {
  it("let every shot of a burst through, each gun's shot sound waiting well under the gap between them", () => {
    const sounds = weaponSounds() as Record<string, { mix: { cooldownS?: number } }>;
    for (const w of WEAPONS) {
      const id = SHOT_SOUND[w.id];
      if (!id) continue;
      expect(sounds[id].mix.cooldownS ?? 0, w.id).toBeLessThan(BURST_GAP_S / 2);
    }
  });

  it('are all patches the player accepts, and in the library', () => {
    for (const [id, patch] of Object.entries(weaponSounds())) {
      expect(checkPatch(patch), id).toEqual([]);
      expect(Object.hasOwn(SOUNDS, id), id).toBe(true);
    }
  });

  it('give every weapon but the minigun a sound as it fires: the minigun’s shots are its loop', () => {
    // Kaparen's two have none yet (#1769)
    const silent = new Set<WeaponId>([WeaponId.MINIGUN, WeaponId.TYSTA_TORA, WeaponId.ENTRAHAKEN]);
    for (const w of WEAPONS) expect(SHOT_SOUND[w.id] === null, w.id).toBe(silent.has(w.id));
    expect(SOUNDS[MINIGUN_SOUND].isLoop).toBe(true);
  });
});

describe('landSound', () => {
  const land = (ammo: AmmoId, kind: HitKind, more: { weapon?: WeaponId; bounced?: boolean; wentOff?: boolean } = {}) =>
    landSound(more.weapon ?? WeaponId.PICKADOLL, ammo, kind, more.bounced ?? false, more.wentOff ?? false);

  it('lands paint as a wet slap, and dans with its own member', () => {
    expect(land(AmmoId.GEGGA, HitKind.GROUND)).toBe(WEAPON_SOUND.SLAP_GEGGA);
    expect(land(AmmoId.DANS, HitKind.PERSON)).toBe(WEAPON_SOUND.SLAP_DANS);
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
    expect(land(AmmoId.GEGGA, HitKind.GROUND, { weapon: WeaponId.GRANAT, wentOff: true })).toBe(
      WEAPON_SOUND.BURST_GEGGA,
    );
    expect(land(AmmoId.GEGGA, HitKind.GROUND, { weapon: WeaponId.PICKADOLL, bounced: true })).toBeNull();
  });
});

describe('many landings at once', () => {
  it('lands a shotgun’s pellets as one spatter and the minigun’s as a stream', () => {
    expect(landSound(WeaponId.HAGELBOSSA, AmmoId.GEGGA, HitKind.GROUND, false, false)).toBe('slap-spatter');
    expect(landSound(WeaponId.MINIGUN, AmmoId.GEGGA, HitKind.GROUND, false, false)).toBe('slap-stream');
    expect(landSound(WeaponId.PICKADOLL, AmmoId.GEGGA, HitKind.GROUND, false, false)).toBe('slap-gegga');
    // a bass box's stream of the pickadoll's shots lands as the minigun's does (lab crews)
    expect(landSound(WeaponId.PICKADOLL, AmmoId.GEGGA, HitKind.GROUND, false, false, true)).toBe('slap-stream');
  });

  it('keeps a bass box’s pomp on the kick in key and over its ticks, and the ticks the lowest tier', () => {
    const sounds = weaponSounds(),
      pomp = sounds[WEAPON_SOUND.PAINT_POMP],
      tick = sounds[WEAPON_SOUND.PAINT_TICK];
    expect((pomp.variation ?? []).some(v => v.module === 'pomp' && v.knob === KNOB.FREQUENCY_HZ)).toBe(false);
    expect(pomp.mix.gainDb).toBeGreaterThan(tick.mix.gainDb + 6);
    expect(tick.mix.priority).toBe('ambient');
    expect(sounds[WEAPON_SOUND.PAINT_TICK_OPEN]).toBeDefined();
  });

  it('lays the pea’s re-lock glint under its bounce ting, which still plays with it', () => {
    const sounds = weaponSounds();
    expect(sounds[WEAPON_SOUND.PEA_RELOCK].mix.gainDb).toBeLessThan(sounds[WEAPON_SOUND.PEA_TING].mix.gainDb);
  });

  it('carries a heavy gun’s shot further than a pea’s', () => {
    const sounds = weaponSounds();
    expect(sounds['slang-algstudsare'].mix.maxM).toBeGreaterThan(sounds['slang-artpuffra'].mix.maxM ?? 0);
  });
});
