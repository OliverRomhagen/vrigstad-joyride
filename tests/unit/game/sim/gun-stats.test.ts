import { describe, expect, it } from 'vitest';
import {
  GUN_BUILDS,
  GunBarrel,
  GunBody,
  type GunBuild,
  GunFeed,
  GunMuzzle,
  GunPower,
  GunSight,
  GunUnder,
} from '#game/sim/gun-builds';
import { GunRefusal, type GunStats, gunStats } from '#game/sim/gun-stats';
import { WEAPONS, WeaponId } from '#game/sim/shots';
import { blotPushOf, Landing, shotOf } from '#game/sim/splat';

const statsOf = (build: GunBuild): GunStats => {
  const { stats, refusal } = gunStats(build);
  if (!stats) throw new Error(`refused: ${refusal}`);
  return stats;
};
const pushPerPull = ({ splat }: GunStats) => blotPushOf(splat.radiusM) * splat.blots * splat.burst;
const pistol = GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild;

const blotGun = { blots: 1, burst: 1, landing: Landing.BLOT } as const,
  oneHanded = { auto: false, bounces: 0, scope: 0, scatterNearM: 0, twoHanded: false } as const;
/** each built gun's numbers as the game played them before they came from its parts: its splat and the rest */
const PLAYED: Partial<Record<WeaponId, GunStats>> = {
  [WeaponId.ARTPUFFRA]: {
    splat: { radiusM: 0.16, blots: 7, fanRad: 0.012, speedMs: 32, beatS: 0.08, burst: 1, landing: Landing.RAIN },
    ...oneHanded,
    scatterNearM: 2.5,
  },
  [WeaponId.PICKADOLL]: {
    splat: { ...blotGun, radiusM: 0.6, fanRad: 0.006, speedMs: 160, beatS: 0.1 },
    ...oneHanded,
  },
  // new with its parts (#511): Förrådet's carbine, the curved magazine's automatic
  [WeaponId.REPAN]: {
    splat: { ...blotGun, radiusM: 0.4, fanRad: 0.0045, speedMs: 200, beatS: 0.1 },
    ...oneHanded,
    auto: true,
    twoHanded: true,
  },
  [WeaponId.KPISTEN]: {
    splat: { ...blotGun, radiusM: 0.51, fanRad: 0.015, speedMs: 160, beatS: 0.4, burst: 3 },
    ...oneHanded,
  },
  [WeaponId.HAGELBOSSA]: {
    splat: { ...blotGun, radiusM: 0.51, blots: 8, fanRad: 0.09, speedMs: 110, beatS: 0.8 },
    ...oneHanded,
    twoHanded: true,
  },
  [WeaponId.MINIGUN]: {
    splat: { ...blotGun, radiusM: 0.44, fanRad: 0.055, speedMs: 384, beatS: 0.03 },
    ...oneHanded,
    auto: true,
    twoHanded: true,
  },
  [WeaponId.GULDARTPUFFRA]: {
    splat: { ...blotGun, radiusM: 0.402, fanRad: 0.012, speedMs: 30, beatS: 0.2 },
    ...oneHanded,
    bounces: 3,
    twoHanded: true,
  },
  [WeaponId.LUFTGEVAR]: {
    splat: { ...blotGun, radiusM: 0.36, fanRad: 0.001, speedMs: 204, beatS: 0.7 },
    ...oneHanded,
    scope: 3,
    twoHanded: true,
  },
  [WeaponId.ALGSTUDSARE]: {
    splat: { ...blotGun, radiusM: 1.026, fanRad: 0, speedMs: 912, beatS: 1.4 },
    ...oneHanded,
    scope: 8,
    twoHanded: true,
  },
};

describe('gunStats', () => {
  // the decision on #511: the built guns are default builds whose parts give exactly how they played before the game
  // read its numbers from them (WEAPONS in shots.ts is now made from gunStats), so a changed part retunes a gun only
  // where this table is changed with it
  it.each(Object.entries(PLAYED))('gives %s exactly the numbers it plays with', (id, played) => {
    const build = GUN_BUILDS[id as WeaponId];
    expect(build).toBeDefined();
    expect(statsOf(build as GunBuild)).toEqual(played);
  });

  it('holds every built gun to its numbers', () => {
    expect(new Set(Object.keys(PLAYED))).toEqual(new Set(Object.keys(GUN_BUILDS)));
  });

  // the game plays the row, not gunStats: each built gun's row must carry what its parts give, field by field
  it.each(Object.keys(PLAYED))('plays %s with the numbers its parts give', id => {
    const s = statsOf(GUN_BUILDS[id as WeaponId] as GunBuild),
      w = WEAPONS.find(x => x.id === id);
    if (!w) throw new Error(`no weapon ${id}`);
    expect(w).toMatchObject({
      ...shotOf(s.splat),
      auto: s.auto,
      bounces: s.bounces,
      scope: s.scope,
      scatterNearM: s.scatterNearM,
    });
    expect('twoHanded' in w && w.twoHanded).toBe(s.twoHanded);
  });

  it('refuses the rotary barrel on any body but Förrådet', () => {
    for (const body of Object.values(GunBody))
      if (body !== GunBody.FORRADET)
        expect(gunStats({ ...pistol, body, barrel: GunBarrel.ROTARY })).toEqual({
          stats: null,
          refusal: GunRefusal.WRONG_BODY,
        });
    expect(gunStats({ ...pistol, body: GunBody.FORRADET, barrel: GunBarrel.ROTARY }).refusal).toBeNull();
  });

  it('fits every other barrel on every body', () => {
    for (const body of Object.values(GunBody))
      for (const barrel of Object.values(GunBarrel))
        if (barrel !== GunBarrel.ROTARY) expect(gunStats({ ...pistol, body, barrel }).refusal).toBeNull();
  });

  it('caps the speed at the moose rifle’s, and a rain lower', () => {
    expect(
      statsOf({ ...pistol, barrel: GunBarrel.ROTARY, body: GunBody.FORRADET, power: GunPower.GASOL }).splat.speedMs,
    ).toBe(912);
    const rain = statsOf({ ...pistol, barrel: GunBarrel.PEA, power: GunPower.GASOL }).splat;
    expect(rain.landing).toBe(Landing.RAIN);
    expect(rain.speedMs).toBe(120);
  });

  it('shrinks the blots of a pull that would push more than a moose ball', () => {
    // the double barrel's eight, three at a pull on gasol
    const s = statsOf({ ...pistol, barrel: GunBarrel.DOUBLE, feed: GunFeed.JAM_JAR, power: GunPower.GASOL });
    expect(pushPerPull(s)).toBeLessThanOrEqual(200);
    expect(s.splat.radiusM).toBeLessThan(0.51);
  });

  it('slows the beat of a gun that would throw too much paint a second', () => {
    // six barrels on gasol: an automatic moose rifle without the cap
    const s = statsOf({
      ...pistol,
      body: GunBody.FORRADET,
      barrel: GunBarrel.ROTARY,
      feed: GunFeed.AMMO_CAN,
      power: GunPower.GASOL,
    });
    expect(s.auto).toBe(true);
    expect(pushPerPull(s) / s.splat.beatS).toBeLessThanOrEqual(600);
    expect(s.splat.beatS).toBeGreaterThan(0.3);
  });

  it('slows every gun the same with a suppressor, one already at the slowest beat too', () => {
    const bare = { ...pistol, body: GunBody.SKROTEN, barrel: GunBarrel.LONG, power: GunPower.GASOL };
    expect(statsOf(bare).splat.beatS).toBe(2);
    expect(statsOf({ ...bare, muzzle: GunMuzzle.SUPPRESSOR }).splat.beatS).toBe(2.6);
  });

  it('keeps every combination within its caps', () => {
    for (const body of Object.values(GunBody))
      for (const barrel of Object.values(GunBarrel))
        for (const feed of Object.values(GunFeed))
          for (const power of Object.values(GunPower))
            for (const sight of Object.values(GunSight))
              for (const under of Object.values(GunUnder)) {
                const { stats } = gunStats({ ...pistol, body, barrel, feed, power, sight, under });
                if (!stats) continue;
                const { speedMs, beatS, fanRad } = stats.splat;
                expect(speedMs).toBeGreaterThanOrEqual(8);
                expect(speedMs).toBeLessThanOrEqual(912);
                expect(beatS).toBeGreaterThanOrEqual(0.03);
                expect(beatS).toBeLessThanOrEqual(2);
                expect(fanRad).toBeLessThanOrEqual(0.12);
                expect(pushPerPull(stats)).toBeLessThanOrEqual(200);
                expect(pushPerPull(stats) / beatS).toBeLessThanOrEqual(600);
              }
  });
});
