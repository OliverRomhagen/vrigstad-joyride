import { describe, expect, it } from 'vitest';
import { knockbackOf, WEAPONS, WeaponId } from '#game/sim/shots';
import { blotPushOf, blotRadiusFor, Landing, type SplatDef, shotOf } from '#game/sim/splat';

const blot = (radiusM: number, speedMs = 84): SplatDef => ({
  radiusM,
  blots: 1,
  fanRad: 0,
  speedMs,
  beatS: 0.1,
  burst: 1,
  landing: Landing.BLOT,
});

const weapon = (id: WeaponId) => {
  const w = WEAPONS.find(x => x.id === id);
  if (!w) throw new Error(id);
  return w;
};

describe('shotOf', () => {
  it('pushes harder the bigger the blot, as the paint in it', () => {
    expect(blotPushOf(0.6)).toBeCloseTo(40, 0);
    expect(blotPushOf(1.2) / blotPushOf(0.6)).toBeCloseTo(8);
    expect(blotRadiusFor(blotPushOf(0.37))).toBeCloseTo(0.37);
  });

  it('carries the same push at any speed, so a fast shot is a light one', () => {
    const slow = shotOf(blot(0.6, 40)),
      fast = shotOf(blot(0.6, 400));
    expect(knockbackOf(slow)).toBeCloseTo(knockbackOf(fast));
    expect(fast.shotMassKg).toBeCloseTo(slow.shotMassKg / 10);
  });

  it('does a twentieth of its push in damage', () => {
    const s = shotOf(blot(0.6));
    expect(s.damage).toBeCloseTo(0.05 * knockbackOf(s));
  });

  it('draws a bigger blot as a bigger ball, within what can be seen and what fits', () => {
    const sizes = [0.1, 0.6, 0.9, 3].map(r => shotOf(blot(r)).shotM);
    expect(sizes[1]).toBeGreaterThan(sizes[0]);
    expect(sizes[2]).toBeGreaterThan(sizes[1]);
    expect(sizes[0]).toBe(0.035);
    expect(sizes[3]).toBe(0.09);
  });

  it('streaks only a shot too fast to follow as a ball', () => {
    expect(shotOf(blot(0.6, 84)).streakM).toBe(0);
    expect(shotOf(blot(0.6, 384)).streakM).toBeCloseTo(384 / 60);
  });

  it('fires a fan as pellets, each with its own blot', () => {
    const fan = shotOf({ ...blot(0.5), blots: 8, landing: Landing.BLOT });
    expect(fan.pellets).toBe(8);
    expect(fan.scatterInto).toBe(0);
    expect(knockbackOf(fan)).toBeCloseTo(blotPushOf(0.5));
  });

  it("fires a rain as one shot that carries all its drops' paint until it splits", () => {
    const rain = shotOf({ ...blot(0.16), blots: 7, landing: Landing.RAIN });
    expect(rain.pellets).toBe(1);
    expect(rain.scatterInto).toBe(7);
    expect(knockbackOf(rain)).toBeCloseTo(7 * blotPushOf(0.16));
    expect(rain.splatM).toBe(0.16);
  });
});

describe('the weapons, from their splats', () => {
  it('keep the push each was tuned to, within a few per cent', () => {
    const tuned: [WeaponId, number][] = [
      [WeaponId.ARTPUFFRA, 5],
      [WeaponId.PICKADOLL, 40],
      [WeaponId.KPISTEN, 25.2],
      [WeaponId.HAGELBOSSA, 24],
      [WeaponId.MINIGUN, 16],
      [WeaponId.GULDARTPUFFRA, 12],
      [WeaponId.KNALLEN, 120],
      [WeaponId.LUFTGEVAR, 8.6], // its blot shrank after the playtest, and its push with it, kept so a headshot throws
      [WeaponId.ALGSTUDSARE, 200],
    ];
    for (const [id, pushNs] of tuned) expect(knockbackOf(weapon(id)) / pushNs, id).toBeGreaterThan(0.93);
    for (const [id, pushNs] of tuned) expect(knockbackOf(weapon(id)) / pushNs, id).toBeLessThan(1.07);
  });

  it('tell a heavy hit from a light one by the size of its blot', () => {
    expect(weapon(WeaponId.ALGSTUDSARE).splatM).toBeGreaterThan(weapon(WeaponId.KNALLEN).splatM);
    expect(weapon(WeaponId.KNALLEN).splatM).toBeGreaterThan(weapon(WeaponId.PICKADOLL).splatM);
    expect(weapon(WeaponId.PICKADOLL).splatM).toBeGreaterThan(weapon(WeaponId.MINIGUN).splatM);
  });
});
