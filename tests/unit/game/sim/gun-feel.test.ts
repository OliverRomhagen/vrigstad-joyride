import { afterEach, describe, expect, it } from 'vitest';
import { blastShake, GUN_FEEL, kickOf, puffOf, registerGunFeelTunables } from '#game/sim/gun-feel';
import { WEAPONS, WeaponId } from '#game/sim/shots';
import { Tunables } from '#game/sim/tunables';

const t = new Tunables();
registerGunFeelTunables(t);
afterEach(() => t.reset());

const weapon = (id: WeaponId) => {
  const w = WEAPONS.find(x => x.id === id);
  if (!w) throw new Error(id);
  return w;
};

describe('kickOf', () => {
  it('kicks harder the more a pull pushes', () => {
    const order = [WeaponId.ARTPUFFRA, WeaponId.PICKADOLL, WeaponId.KNALLEN, WeaponId.ALGSTUDSARE].map(id =>
      kickOf(weapon(id)),
    );
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
  });

  it('counts every pellet of a pull: the shotgun kicks as hard as the Älgstudsare', () => {
    expect(kickOf(weapon(WeaponId.HAGELBOSSA))).toBeGreaterThan(kickOf(weapon(WeaponId.LUFTGEVAR)) * 4);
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
