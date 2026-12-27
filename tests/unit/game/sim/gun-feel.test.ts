import { afterEach, describe, expect, it } from 'vitest';
import {
  blastShake,
  GUN_FEEL,
  hitStopOf,
  kickOf,
  puffOf,
  pushViewKick,
  registerGunFeelTunables,
  steadyKickOf,
  stepViewKick,
} from '#game/sim/gun-feel';
import { knockbackOf, WEAPONS, WeaponId } from '#game/sim/shots';
import { Tunables } from '#game/sim/tunables';

const t = new Tunables();
registerGunFeelTunables(t);
afterEach(() => t.reset());

const weapon = (id: WeaponId) => {
  const w = WEAPONS.find(x => x.id === id);
  if (!w) throw new Error(id);
  return w;
};

describe('steadyKickOf', () => {
  it('is where the kick settles with the trigger held: each pull adds as much as eases back between pulls', () => {
    for (const w of WEAPONS) {
      const peak = steadyKickOf(w);
      expect(peak * Math.exp(-GUN_FEEL.KICK_RETURN_PER_S * w.coolS) + kickOf(w), w.id).toBeCloseTo(peak, 9);
    }
  });

  it('piles the minigun’s small kicks up, but leaves a slow gun’s one kick about as it is', () => {
    expect(steadyKickOf(weapon(WeaponId.MINIGUN))).toBeGreaterThan(kickOf(weapon(WeaponId.MINIGUN)) * 2);
    const rifle = weapon(WeaponId.ALGSTUDSARE);
    expect(steadyKickOf(rifle)).toBeCloseTo(kickOf(rifle), 4);
  });
});

describe('kickOf', () => {
  it('kicks harder the more a pull pushes', () => {
    const order = [WeaponId.ARTPUFFRA, WeaponId.PICKADOLL, WeaponId.ALGSTUDSARE].map(id => kickOf(weapon(id)));
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
  });

  it('counts every pellet of a pull: the shotgun kicks as hard as the Älgstudsare', () => {
    const shotgun = kickOf(weapon(WeaponId.HAGELBOSSA));
    expect(shotgun).toBeGreaterThan(kickOf({ ...weapon(WeaponId.HAGELBOSSA), pellets: 1 }) * 4);
    expect(shotgun).toBeGreaterThan(kickOf(weapon(WeaponId.ALGSTUDSARE)) * 0.9);
  });

  it('keeps within its bounds', () => {
    for (const w of WEAPONS) {
      if (w.thrown) continue;
      expect(kickOf(w)).toBeGreaterThanOrEqual(GUN_FEEL.KICK_MIN_RAD);
      expect(kickOf(w)).toBeLessThanOrEqual(GUN_FEEL.KICK_MAX_RAD);
    }
  });

  it('gives a throw none, and no puff', () => {
    expect(kickOf(weapon(WeaponId.GRANAT))).toBe(0);
    expect(puffOf(weapon(WeaponId.FOTANGLAR))).toBe(0);
  });

  it('follows the tunable', () => {
    t.set('feel.kick', 0);
    t.set('feel.kick-min', 0);
    expect(kickOf(weapon(WeaponId.ALGSTUDSARE))).toBe(0);
  });
});

describe('blastShake', () => {
  it('shakes hardest beside the blast and not at all out of reach', () => {
    expect(blastShake(0)).toBe(GUN_FEEL.BLAST_SHAKE_DMG);
    expect(blastShake(GUN_FEEL.BLAST_SHAKE_M / 2)).toBeCloseTo(GUN_FEEL.BLAST_SHAKE_DMG / 2);
    expect(blastShake(GUN_FEEL.BLAST_SHAKE_M)).toBe(0);
  });
});

describe('the view kick', () => {
  const run = (kickRad: number, forS: number) => {
    const v = { angle: 0, speed: 0 };
    pushViewKick(v, kickRad);
    let peak = 0,
      peakAtS = 0,
      lowest = 0;
    for (let s = 0; s < forS; s += 1 / 60) {
      stepViewKick(v, 1 / 60);
      if (v.angle > peak) [peak, peakAtS] = [v.angle, s + 1 / 60];
      lowest = Math.min(lowest, v.angle);
    }
    return { v, peak, peakAtS, lowest };
  };

  it('rises to its share of the gun kick over a few frames, not at once', () => {
    const { peak, peakAtS } = run(0.06, 1);
    expect(peak).toBeCloseTo(0.06 * GUN_FEEL.VIEW_KICK_SHARE, 2);
    expect(peakAtS).toBeGreaterThan(0.02);
    expect(peakAtS).toBeLessThan(0.1);
  });

  it('settles with a small overshoot, and comes to rest', () => {
    const { v, lowest } = run(0.06, 2);
    expect(lowest).toBeLessThan(0);
    expect(lowest).toBeGreaterThan(-0.06 * GUN_FEEL.VIEW_KICK_SHARE * 0.2);
    expect(v).toEqual({ angle: 0, speed: 0 });
  });

  it('stays steady on a slow frame', () => {
    const v = { angle: 0, speed: 0 };
    pushViewKick(v, 0.06);
    stepViewKick(v, 0.25);
    expect(Math.abs(v.angle)).toBeLessThan(0.06);
  });

  it('comes to rest at the fastest speed and the most damping the registry allows', () => {
    t.set('feel.view-kick-speed', 20);
    t.set('feel.view-kick-damping', 0.99);
    const { v, peak } = run(0.06, 2);
    expect(peak).toBeLessThan(0.06);
    expect(v).toEqual({ angle: 0, speed: 0 });
  });
});

describe('hitStopOf', () => {
  const push = (id: WeaponId) => knockbackOf(weapon(id));

  it("holds the picture for a heavy gun's hit, not the Pickadoll's even on the head", () => {
    expect(hitStopOf(push(WeaponId.PICKADOLL) * 1.5)).toBe(0); // a headshot pushes half as hard again
    expect(hitStopOf(push(WeaponId.ALGSTUDSARE))).toBeCloseTo(2 / 60);
  });

  it('holds it for a heavy shot into a prop, which gets the same push as a person, and not for a light one', () => {
    // pickadoll.ts gives a prop the shot's push as it is, with no headshot's extra
    expect(hitStopOf(push(WeaponId.ALGSTUDSARE))).toBeGreaterThan(0);
    expect(hitStopOf(push(WeaponId.PICKADOLL))).toBe(0);
  });

  it('holds it a frame longer for an Älgstudsare headshot', () => {
    expect(hitStopOf(push(WeaponId.ALGSTUDSARE) * 1.5)).toBeCloseTo(3 / 60);
  });

  it('never holds for a single frame, which nobody feels', () => {
    for (const ns of [0, 50, 90, 120, 249, 250, 400]) expect([0, 2 / 60, 3 / 60]).toContain(hitStopOf(ns));
  });

  it('follows the registry', () => {
    t.set('feel.hitstop', 0);
    expect(hitStopOf(push(WeaponId.ALGSTUDSARE))).toBe(0);
  });
});
