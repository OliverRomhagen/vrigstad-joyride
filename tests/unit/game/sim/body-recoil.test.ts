import { describe, expect, it } from 'vitest';
import { BODY_RECOIL, bodyRecoil, newRock, rockBody, rockLean, stepRock } from '#game/sim/body-recoil';
import { KID_SCALE } from '#game/sim/lillebror';
import { knockbackOf, WEAPONS, WeaponId } from '#game/sim/shots';

const pushOf = (id: WeaponId) => {
  const w = WEAPONS.find(w => w.id === id)!;
  return knockbackOf(w) * w.pellets;
};

describe("a shot's push on the body that fires it (#2296)", () => {
  it('leaves everyone standing after a pea or a pistol, a child too', () => {
    for (const id of [WeaponId.ARTPUFFRA, WeaponId.PICKADOLL, WeaponId.KPISTEN, WeaponId.MINIGUN])
      for (const sizeK of [KID_SCALE, 1]) expect(bodyRecoil(pushOf(id), sizeK)).toBeNull();
  });

  it('tumbles EPA-lillebror and rocks a grown-up with the moose rifle and the shotgun', () => {
    for (const id of [WeaponId.ALGSTUDSARE, WeaponId.HAGELBOSSA]) {
      expect(bodyRecoil(pushOf(id), KID_SCALE)).toMatchObject({ tumble: true });
      expect(bodyRecoil(pushOf(id), 1)).toMatchObject({ tumble: false });
    }
  });

  it('moves a body bigger than a grown-up less', () => {
    const grown = bodyRecoil(200, 1)!,
      big = bodyRecoil(200, 1.5)!;
    expect(big.shoveM).toBeLessThan(grown.shoveM);
    expect(big.leanRad).toBeLessThan(grown.leanRad);
  });

  it('leans back and comes upright again', () => {
    const rock = newRock();
    expect(rockLean(rock)).toBe(0);
    rockBody(rock, 0.1);
    stepRock(rock, BODY_RECOIL.ROCK_S / 2);
    expect(rockLean(rock)).toBeCloseTo(0.1);
    stepRock(rock, BODY_RECOIL.ROCK_S);
    expect(rockLean(rock)).toBe(0);
  });
});
