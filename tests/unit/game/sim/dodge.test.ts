import { describe, expect, it } from 'vitest';
import { awaySide, carComing, type DodgeRule, dodgeBy, type Incoming } from '#game/sim/dodge';

// Bulten's numbers (yard-dog.ts): faster than 1 m/s, within 1.3 s, a path 2.2 m either side
const BULTEN: DodgeRule = { minMs: 1, warnS: 1.3, pathHalfM: 2.2 },
  NORTH = 0; // a line of travel towards -z
const out = (): Incoming => ({ fx: 0, fz: 0, ahead: 0, side: 0 });

describe('a car coming at someone', () => {
  it('is one heading at them, fast enough, near enough and close enough to its path', () => {
    const o = out();
    // a car at the origin heading north at 5 m/s; they stand 4 m ahead and 1 m to its right (east)
    expect(carComing({ x: 1, z: -4 }, 0, 0, NORTH, 5, BULTEN, o)).toBe(true);
    expect(o.ahead).toBeCloseTo(4);
    expect(o.side).toBeCloseTo(1);
    expect(awaySide(o)).toBe(1);
    expect(dodgeBy(o, 1, 2.2, 1)).toBeCloseTo(2.2); // from 1 m right of its path to 3.2 m right
  });

  it("isn't one too slow, behind it, too far ahead or off its path", () => {
    const o = out();
    expect(carComing({ x: 0, z: -4 }, 0, 0, NORTH, 0.5, BULTEN, o)).toBe(false);
    expect(carComing({ x: 0, z: 4 }, 0, 0, NORTH, 5, BULTEN, o)).toBe(false); // behind
    expect(carComing({ x: 0, z: -7 }, 0, 0, NORTH, 5, BULTEN, o)).toBe(false); // 7 m ahead: it takes 1.4 s
    expect(carComing({ x: 3, z: -4 }, 0, 0, NORTH, 5, BULTEN, o)).toBe(false); // 3 m to the side
  });

  it('counts a car reversing at them', () => {
    const o = out();
    expect(carComing({ x: 0, z: 3 }, 0, 0, NORTH, -3, BULTEN, o)).toBe(true); // 3 m behind it, reversing at 3 m/s
    expect(o.fz).toBeCloseTo(1); // going south, backwards
  });

  it('sees no farther than seeM, however fast the car', () => {
    const o = out(),
      late: DodgeRule = { ...BULTEN, seeM: 10 };
    expect(carComing({ x: 0, z: -20 }, 0, 0, NORTH, 20, BULTEN, o)).toBe(true); // 20 m ahead at 20 m/s: within 1.3 s
    expect(carComing({ x: 0, z: -20 }, 0, 0, NORTH, 20, late, o)).toBe(false);
    expect(carComing({ x: 0, z: -9 }, 0, 0, NORTH, 20, late, o)).toBe(true);
  });

  it('reads a car with no speed set as standing', () => {
    expect(carComing({ x: 0, z: -2 }, 0, 0, NORTH, Number.NaN, BULTEN, out())).toBe(false);
  });
});
