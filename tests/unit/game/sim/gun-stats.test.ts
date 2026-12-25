import { describe, expect, it } from 'vitest';
import {
  GUN_BUILDS,
  GunBarrel,
  GunBody,
  type GunBuild,
  GunFeed,
  GunPower,
  GunSight,
  GunUnder,
} from '#game/sim/gun-builds';
import { GunRefusal, type GunStats, gunStats } from '#game/sim/gun-stats';
import { WEAPONS, WeaponId } from '#game/sim/shots';
import { blotPushOf, Landing, shotOf } from '#game/sim/splat';
import { TABLE_WEAPONS } from '#game/sim/weapon-table';

const statsOf = (build: GunBuild): GunStats => {
  const { stats, refusal } = gunStats(build);
  if (!stats) throw new Error(`refused: ${refusal}`);
  return stats;
};
const pushPerPull = ({ splat }: GunStats) => blotPushOf(splat.radiusM) * splat.blots * splat.burst;
const pistol = GUN_BUILDS[WeaponId.PICKADOLL] as GunBuild;

describe('gunStats', () => {
  // the decision on #511: the table's guns are default builds whose parts give exactly how they play today
  it.each(TABLE_WEAPONS)('gives %s exactly its row in WEAPONS', id => {
    const build = GUN_BUILDS[id];
    expect(build).toBeDefined();
    const s = statsOf(build as GunBuild),
      w = WEAPONS.find(x => x.id === id);
    if (!w) throw new Error(`no weapon ${id}`);
    const shot = shotOf(s.splat);
    for (const [field, value] of Object.entries(shot))
      expect([field, w[field as keyof typeof w]]).toEqual([field, value]);
    expect({
      auto: s.auto,
      bounces: s.bounces,
      scope: s.scope,
      scatterNearM: s.scatterNearM,
      twoHanded: s.twoHanded,
    }).toEqual({
      auto: w.auto,
      bounces: w.bounces,
      scope: w.scope,
      scatterNearM: w.scatterNearM,
      twoHanded: 'twoHanded' in w ? w.twoHanded : false,
    });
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
    const s = statsOf({ ...pistol, body: GunBody.FORRADET, barrel: GunBarrel.ROTARY, power: GunPower.GASOL });
    expect(s.auto).toBe(true);
    expect(pushPerPull(s) / s.splat.beatS).toBeLessThanOrEqual(600);
    expect(s.splat.beatS).toBeGreaterThan(0.3);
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
