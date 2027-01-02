import { afterEach, describe, expect, it } from 'vitest';
import {
  blastShake,
  flashScale,
  flashScaleOf,
  GUN_FEEL,
  hitStopOf,
  kickOf,
  puffOf,
  pushViewKick,
  registerGunFeelTunables,
  steadyKickOf,
  stepViewKick,
} from '#game/sim/gun-feel';
import { BURST_GAP_S, knockbackOf, WEAPONS, WeaponId } from '#game/sim/shots';
import { Tunables } from '#game/sim/tunables';

// a push this much under a line is under it, and far less than any retune of the line would move it (N·s)
const PUSH_EPSILON_NS = 0.01;

const t = new Tunables();
registerGunFeelTunables(t);
afterEach(() => t.reset());

const weapon = (id: WeaponId) => {
  const w = WEAPONS.find(x => x.id === id);
  if (!w) throw new Error(id);
  return w;
};

describe('steadyKickOf', () => {
  it('is at least where the kick settles with a shot every coolS, and at most a few shots’ worth more', () => {
    for (const w of WEAPONS) {
      if (w.thrown) continue;
      const even = kickOf(w) / (1 - Math.exp(-GUN_FEEL.KICK_RETURN_PER_S * w.coolS));
      expect(steadyKickOf(w), w.id).toBeGreaterThanOrEqual(even - 1e-9);
      expect(steadyKickOf(w), w.id).toBeLessThan(even + kickOf(w) * w.burst);
    }
  });

  it('counts a burst’s shots, and the minigun’s waits a frame short', () => {
    // the K-pisten's jar fires three, BURST_GAP_S apart: they pile up before the wait
    const kpisten = weapon(WeaponId.KPISTEN),
      a = Math.exp(-GUN_FEEL.KICK_RETURN_PER_S * BURST_GAP_S);
    expect(kpisten.burst).toBe(3);
    // (some a frame short: 0.06 s is 3.6 frames), but no more than the three kicks together
    expect(steadyKickOf(kpisten)).toBeGreaterThanOrEqual(kickOf(kpisten) * (1 + a + a * a));
    expect(steadyKickOf(kpisten)).toBeLessThan(kickOf(kpisten) * 3);
    // 0.03 s is 1.8 frames: its shots land 2, 2, 2, 2, then 1 frame apart, about 3.2 kicks at the peak, not 2.9
    const minigun = weapon(WeaponId.MINIGUN);
    expect(steadyKickOf(minigun) / kickOf(minigun)).toBeGreaterThan(3.1);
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

  it('gives a throw none, and no puff or muzzle flash', () => {
    expect(kickOf(weapon(WeaponId.GRANAT))).toBe(0);
    expect(puffOf(weapon(WeaponId.FOTANGLAR))).toBe(0);
    expect(flashScaleOf(weapon(WeaponId.GRANAT))).toBe(0);
    expect(flashScaleOf(weapon(WeaponId.FOTANGLAR))).toBe(0);
  });

  it('sizes the muzzle flash by the puff, at its own size for a 0.12 m one, and within 0.6 to 1.4 of it', () => {
    expect(flashScale(0.12)).toBeCloseTo(1);
    expect(flashScale(0.03)).toBe(0.6);
    expect(flashScale(0.5)).toBe(1.4);
    expect(flashScale(0.3, 0.3)).toBeCloseTo(1); // a flare's, at its own puff
    expect(flashScaleOf(weapon(WeaponId.HAGELBOSSA))).toBeGreaterThan(flashScaleOf(weapon(WeaponId.ARTPUFFRA)));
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

  // a made-up shot's push, not a real gun's, so taking a gun out can't leave the lines untested (#2468); the lines are
  // written out, not read from the module, so moving one fails this
  it('holds from 90 N·s, and not from just under it', () => {
    expect(hitStopOf(90 - PUSH_EPSILON_NS)).toBe(0);
    expect(hitStopOf(90)).toBe(2 / 60);
  });

  it('holds longer from 250 N·s, and not from just under it', () => {
    expect(hitStopOf(250 - PUSH_EPSILON_NS)).toBe(2 / 60);
    expect(hitStopOf(250)).toBe(3 / 60);
  });

  it('follows the registry', () => {
    t.set('feel.hitstop', 0);
    expect(hitStopOf(push(WeaponId.ALGSTUDSARE))).toBe(0);
  });
});
