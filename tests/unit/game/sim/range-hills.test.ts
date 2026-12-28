import { describe, expect, it } from 'vitest';
import {
  HILL_BOXES,
  HILL_FEET,
  HILLS,
  PADS,
  RANGE_GROUND_BOXES,
  rangeHillAt,
  withRangeHills,
} from '#game/sim/range-hills';
import { BANK, CLUBHOUSE, PAVILION, rangeAt, SIDE_BANKS, WOODPILE } from '#game/sim/shooting-range';
import type { TerrainCut } from '#world/heightfield';

/** a cut that changes nothing: the ground as it is, asking for no detail */
const NO_CUT: TerrainCut = { detail: () => 0, cutAt: (_x, _z, baseM) => baseM };

describe("the range's banks as hills", () => {
  it('stand about their height on their tops, uneven, and come down to nothing past their feet', () => {
    const tops = [
      { at: rangeAt(BANK.acrossM, BANK.downM), heightM: BANK.heightM },
      ...SIDE_BANKS.map(b => ({ at: rangeAt(b.acrossM, (b.downFromM + b.downToM) / 2), heightM: b.heightM })),
    ];
    for (const { at, heightM } of tops) {
      expect(rangeHillAt(at.x, at.z)).toBeGreaterThan(heightM * 0.8);
      expect(rangeHillAt(at.x, at.z)).toBeLessThan(heightM * 1.2);
    }
    // not one even height along a side bank's top
    const b = SIDE_BANKS[0],
      along = Array.from({ length: 20 }, (_, k) => {
        const at = rangeAt(b.acrossM, b.downFromM + ((b.downToM - b.downFromM) * k) / 19);
        return rangeHillAt(at.x, at.z);
      });
    expect(Math.max(...along) - Math.min(...along)).toBeGreaterThan(0.3);
    HILL_FEET.forEach(f => {
      for (const [a, d] of [
        [f.a0 - 0.5, (f.d0 + f.d1) / 2],
        [f.a1 + 0.5, (f.d0 + f.d1) / 2],
        [(f.a0 + f.a1) / 2, f.d0 - 0.5],
        [(f.a0 + f.a1) / 2, f.d1 + 0.5],
      ]) {
        const at = rangeAt(a, d);
        expect(rangeHillAt(at.x, at.z)).toBe(0);
      }
    });
    const firingLine = rangeAt(0, 0);
    expect(rangeHillAt(firingLine.x, firingLine.z)).toBe(0);
  });

  it('rise gently enough at a side bank’s ends to ride up, and steeply on its sides', () => {
    const b = SIDE_BANKS[1],
      slope = (a0: number, d0: number, a1: number, d1: number) => {
        const p = rangeAt(a0, d0),
          q = rangeAt(a1, d1);
        return Math.abs(rangeHillAt(q.x, q.z) - rangeHillAt(p.x, p.z)) / Math.hypot(a1 - a0, d1 - d0);
      };
    let end = 0,
      side = 0;
    for (let t = 0; t < 1; t += 0.05) {
      const d = b.downFromM - b.flankDownM * (1 - t);
      end = Math.max(end, slope(b.acrossM, d, b.acrossM, d + 0.5));
      const a = b.acrossM + 0.5 + b.flankAcrossM * t;
      side = Math.max(side, slope(a, 50, a + 0.5, 50));
    }
    expect(end).toBeLessThan(0.5); // under about 27°: a ramp
    expect(side).toBeGreaterThan(end);
  });

  it('heap themselves on what the terrain’s cut leaves, and ask for detail only where they stand', () => {
    const cut = withRangeHills(NO_CUT),
      top = rangeAt(BANK.acrossM, BANK.downM),
      away = rangeAt(0, -200);
    expect(cut.cutAt(top.x, top.z, 10, () => 10)).toBeCloseTo(10 + rangeHillAt(top.x, top.z), 9);
    expect(cut.cutAt(away.x, away.z, 10, () => 10)).toBe(10);
    expect(cut.detail(top.x - 5, top.z - 5, top.x + 5, top.z + 5)).toBeGreaterThan(8);
    expect(cut.detail(away.x - 5, away.z - 5, away.x + 5, away.z + 5)).toBe(0);
    // the water's own detail still holds where it asks for more
    const fine: TerrainCut = { detail: () => 30, cutAt: (_x, _z, b) => b };
    expect(withRangeHills(fine).detail(away.x, away.z, away.x + 1, away.z + 1)).toBe(30);
  });

  it('level the ground under the pavilion, so a slope doesn’t poke through its floor', () => {
    const slope = (x: number, z: number) => 0.15 * x - 0.1 * z + 40,
      cut = withRangeHills(NO_CUT),
      groundAt = (x: number, z: number) => cut.cutAt(x, z, slope(x, z), slope),
      p = PAVILION,
      middle = groundAt(p.x, p.z);
    for (const a of [-p.widthM / 2, p.widthM / 2])
      for (const d of [-p.depthM / 2, p.depthM / 2]) {
        const c = rangeAt(p.acrossM + a, p.downM + d);
        expect(groundAt(c.x, c.z)).toBeCloseTo(middle, 9);
      }
    // the pad's box is among the boxes the physics world builds fine ground in
    expect(RANGE_GROUND_BOXES.length).toBe(HILL_BOXES.length + PADS.length);
  });

  it('level the ground under the cottage, its door’s step and the woodpile behind it', () => {
    const slope = (x: number, z: number) => 0.15 * x - 0.1 * z + 40,
      cut = withRangeHills(NO_CUT),
      groundAt = (a: number, d: number) => {
        const at = rangeAt(a, d);
        return cut.cutAt(at.x, at.z, slope(at.x, at.z), slope);
      },
      c = CLUBHOUSE,
      w = WOODPILE,
      middle = groundAt(c.acrossM, c.downM);
    for (const [a, d] of [
      [c.acrossM - c.widthM / 2, c.downM - c.depthM / 2],
      [c.acrossM - c.widthM / 2, c.downM + c.depthM / 2],
      [c.acrossM + c.widthM / 2, c.downM + c.depthM / 2],
      [c.acrossM + c.widthM / 2 + 0.5, c.downM], // the step's outer edge, at the door
      [w.acrossM - w.lengthM / 2, w.downM - w.depthM / 2],
      [w.acrossM + w.lengthM / 2, w.downM - w.depthM / 2],
    ])
      expect(groundAt(a!, d!)).toBeCloseTo(middle, 9);
  });

  it('give the physics world a box in the world round each hill’s whole foot', () => {
    expect(HILL_BOXES).toHaveLength(HILLS.length);
    HILL_FEET.forEach(({ a0, a1, d0, d1 }, k) => {
      const [x0, z0, x1, z1] = HILL_BOXES[k]!;
      for (const [a, d] of [
        [a0, d0],
        [a1, d0],
        [a1, d1],
        [a0, d1],
      ]) {
        const at = rangeAt(a!, d!);
        expect(at.x).toBeGreaterThanOrEqual(x0! - 1e-9);
        expect(at.x).toBeLessThanOrEqual(x1! + 1e-9);
        expect(at.z).toBeGreaterThanOrEqual(z0! - 1e-9);
        expect(at.z).toBeLessThanOrEqual(z1! + 1e-9);
      }
    });
  });
});
