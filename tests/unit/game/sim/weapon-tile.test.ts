import { describe, expect, it } from 'vitest';
import { GUN_BUILDS, NAMED_BUILDS } from '#game/sim/gun-builds';
import { SHOVEL } from '#game/sim/shovel';
import { WeaponId } from '#game/sim/weapon-id';
import { LEGENDARY_TILE, PAPER_TILE, tileBackground, tileLook, tileOf } from '#game/sim/weapon-tile';

describe('tileOf', () => {
  it("gives a gun its maker's tile, by the body it is built on", () => {
    expect(tileOf(WeaponId.PICKADOLL, GUN_BUILDS[WeaponId.PICKADOLL]).top).toBe('#a8342a'); // Kiosken
    expect(tileOf(WeaponId.KPISTEN, GUN_BUILDS[WeaponId.KPISTEN]).top).toBe('#b05a30'); // Skroten
    expect(tileOf(WeaponId.ALGSTUDSARE, GUN_BUILDS[WeaponId.ALGSTUDSARE]).top).toBe('#3e5e3b'); // Jaktlaget
    expect(tileOf(WeaponId.HAGELBOSSA, GUN_BUILDS[WeaponId.HAGELBOSSA]).top).toBe('#3a3c3e'); // Smedjan
    expect(tileOf(WeaponId.MINIGUN, GUN_BUILDS[WeaponId.MINIGUN]).top).toBe('#5c6340'); // Förrådet
  });

  it("gives the carbine Förrådet's tile", () => {
    expect(tileOf(WeaponId.REPAN, GUN_BUILDS[WeaponId.REPAN])).toEqual(
      tileOf(WeaponId.MINIGUN, GUN_BUILDS[WeaponId.MINIGUN]),
    );
  });

  it("gives EPA-gänget's build its green stripe, and no other maker one", () => {
    const trimmaren = NAMED_BUILDS.find(b => b.name === 'Trimmaren')?.build;
    expect(tileOf(WeaponId.HAGELBOSSA, trimmaren).stripe).toBe('#3fd14a');
    for (const [id, build] of Object.entries(GUN_BUILDS)) expect(tileOf(id, build).stripe).toBeNull();
  });

  it('gives a legendary gold leaf, whoever made it', () => {
    expect(tileOf(WeaponId.GULDARTPUFFRA, GUN_BUILDS[WeaponId.GULDARTPUFFRA])).toBe(LEGENDARY_TILE);
  });

  it("gives the shovel Smedjan's tile, and anything without a build paper", () => {
    expect(tileOf(SHOVEL.id, undefined)).toEqual(tileOf(WeaponId.HAGELBOSSA, GUN_BUILDS[WeaponId.HAGELBOSSA]));
    expect(tileOf(WeaponId.GRANAT, undefined)).toBe(PAPER_TILE);
    expect(tileOf(null, undefined)).toBe(PAPER_TILE);
  });
});

describe('tileBackground', () => {
  it('draws the gradient from top to bottom', () => {
    expect(tileBackground(LEGENDARY_TILE)).toBe('linear-gradient(#e2b640, #a87c1c)');
  });

  it('lays a stripe along the bottom edge over the gradient', () => {
    expect(tileBackground({ top: '#111', bottom: '#000', stripe: '#0f0', mark: '#fff' })).toBe(
      'linear-gradient(to top, #0f0 2px, transparent 2px), linear-gradient(#111, #000)',
    );
  });
});

describe('tileLook', () => {
  const kiosken = tileOf(WeaponId.PICKADOLL, GUN_BUILDS[WeaponId.PICKADOLL]);

  it("shows the picture on its maker's tile once it is drawn", () => {
    expect(tileLook('blob:gun', false, kiosken, 'egg', 'unknown')).toEqual({
      picture: 'blob:gun',
      tile: kiosken,
      icon: 'egg',
    });
  });

  it("shows the ammo's icon on the maker's tile while the picture is drawn", () => {
    expect(tileLook(null, false, kiosken, 'egg', 'unknown')).toEqual({ picture: null, tile: kiosken, icon: 'egg' });
  });

  it('shows the placeholder on paper once no picture is to come', () => {
    expect(tileLook(null, true, kiosken, 'egg', 'unknown')).toEqual({
      picture: null,
      tile: PAPER_TILE,
      icon: 'unknown',
    });
  });
});
