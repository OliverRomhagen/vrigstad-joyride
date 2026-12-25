import { describe, expect, it } from 'vitest';
import { kickOf } from '#game/sim/gun-feel';
import {
  type AimTurn,
  clearRecoil,
  newRecoil,
  owe,
  RECOIL,
  type Recoil,
  recoilLooked,
  recoilShot,
  steadinessOf,
  stepRecoil,
} from '#game/sim/recoil';
import { WEAPONS, WeaponId } from '#game/sim/shots';

const STEP_S = 1 / 60;
const GROWN_UP = { touch: false, sizeK: 1 };
const weapon = (id: WeaponId) => WEAPONS.find(w => w.id === id)!;

// fires `shots` shots `gapS` apart, owing all of each turn (no limits), and steps between them; the aim's height after
function fire(r: Recoil, kick: number, shots: number, gapS: number, touch = false) {
  const turn: AimTurn = { up: 0, side: 0 },
    back: AimTurn = { up: 0, side: 0 };
  let up = 0,
    side = 0;
  for (let i = 0; i < shots; i++) {
    recoilShot(r, kick, (i * 0.37) % 1, { touch, sizeK: 1 }, turn);
    owe(r, turn.up, turn.side);
    up += turn.up;
    side += turn.side;
    for (let t = 0; t < gapS - 1e-9; t += STEP_S) {
      stepRecoil(r, STEP_S, back);
      up += back.up;
      side += back.side;
    }
  }
  return { up, side };
}

describe('recoil', () => {
  it('turns the aim up by a share of the kick, and nothing to the side, for a single shot', () => {
    const r = newRecoil(),
      turn = recoilShot(r, 0.06, 0.9, GROWN_UP, { up: 0, side: 0 });
    expect(turn.up).toBeCloseTo(0.06 * RECOIL.CLIMB_SHARE);
    expect(turn.side).toBe(0);
  });

  it('gives a slow gun its hop back before its next shot', () => {
    const r = newRecoil(),
      w = weapon(WeaponId.ALGSTUDSARE),
      kick = kickOf(w);
    const { up } = fire(r, kick, 3, w.coolS);
    expect(r.climbRad).toBeLessThan(kick * RECOIL.CLIMB_SHARE * 0.01);
    expect(up).toBeCloseTo(r.climbRad, 5);
  });

  it('climbs in fast fire, more than one shot, and levels off below its limit', () => {
    const r = newRecoil(),
      kick = kickOf(weapon(WeaponId.MINIGUN));
    fire(r, kick, 200, 0.03);
    const after200 = r.climbRad;
    fire(r, kick, 100, 0.03);
    expect(after200).toBeGreaterThan(kick * RECOIL.CLIMB_SHARE * 5);
    expect(r.climbRad).toBeLessThan(RECOIL.MAX_RAD);
    expect(Math.abs(r.climbRad - after200)).toBeLessThan(after200 * 0.05);
  });

  it('comes back once you stop: nine tenths within 0.4 s', () => {
    const r = newRecoil();
    fire(r, kickOf(weapon(WeaponId.MINIGUN)), 30, 0.03);
    const owed = r.climbRad,
      back: AimTurn = { up: 0, side: 0 };
    for (let t = 0; t < 0.4; t += STEP_S) stepRecoil(r, STEP_S, back);
    expect(r.climbRad).toBeLessThan(owed * 0.1);
  });

  it('leans one way in a hold of fast fire, and not at all from slow shots', () => {
    const fast = newRecoil();
    const { side } = fire(fast, 0.02, 10, 0.05);
    expect(Math.abs(side)).toBeGreaterThan(0);
    const slow = newRecoil();
    expect(fire(slow, 0.02, 10, 0.5).side).toBe(0);
  });

  it('is paid off by pulling down yourself, never past nothing, and not by looking up', () => {
    const r = newRecoil();
    owe(r, 0.02, 0.01);
    recoilLooked(r, 0.05, 0.05);
    expect(r.climbRad).toBeCloseTo(0.02);
    expect(r.driftRad).toBeCloseTo(0.01);
    recoilLooked(r, -0.015, -0.004);
    expect(r.climbRad).toBeCloseTo(0.005);
    expect(r.driftRad).toBeCloseTo(0.006);
    recoilLooked(r, -1, -1);
    expect(r.climbRad).toBe(0);
    expect(r.driftRad).toBe(0);
  });

  it('gives a touch screen half the climb and no side', () => {
    const r = newRecoil(),
      turn: AimTurn = { up: 0, side: 0 };
    recoilShot(r, 0.02, 0.5, { touch: true, sizeK: 1 }, turn);
    recoilShot(r, 0.02, 0.9, { touch: true, sizeK: 1 }, turn); // fast fire
    expect(turn.up).toBeCloseTo(0.02 * RECOIL.CLIMB_SHARE * RECOIL.STACK_K * RECOIL.TOUCH_K);
    expect(turn.side).toBe(0);
  });

  it('owes nothing once cleared, and never more than its limit', () => {
    const r = newRecoil();
    owe(r, 1, -1);
    expect(r.climbRad).toBe(RECOIL.MAX_RAD);
    expect(r.driftRad).toBe(-RECOIL.MAX_RAD);
    clearRecoil(r);
    expect(r.climbRad).toBe(0);
    expect(r.driftRad).toBe(0);
  });

  it('throws a small shooter about more and a big one less, within the sizes a body can be', () => {
    const at = (sizeK: number) => recoilShot(newRecoil(), 0.04, 0.5, { touch: false, sizeK }, { up: 0, side: 0 }).up;
    expect(at(0.66) / at(1)).toBeCloseTo(1 / 0.66);
    expect(at(1.5) / at(1)).toBeCloseTo(1 / 1.5);
    expect(steadinessOf(0)).toBe(steadinessOf(0.25));
    expect(steadinessOf(100)).toBe(steadinessOf(4));
  });
});
