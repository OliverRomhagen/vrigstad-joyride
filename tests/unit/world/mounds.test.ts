import { describe, expect, it } from 'vitest';
import type { TerrainCut } from '#world/heightfield';
import {
  frameAt,
  frameLocal,
  type Mound,
  moundBox,
  moundHeight,
  type Pad,
  padBox,
  withMounds,
  withPads,
} from '#world/mounds';

const frame = { x: 100, z: -50, down: { x: 0.6, z: 0.8 } },
  mound: Mound = {
    frame,
    acrossFromM: -2,
    acrossToM: 2,
    downFromM: 10,
    downToM: 30,
    heightM: 3,
    flankAcrossM: 4,
    flankDownM: 8,
    seed: 0,
  };

describe('mounds', () => {
  it('lay out in a frame of their own, which turns there and back', () => {
    const p = frameAt(frame, 3, 7),
      back = frameLocal(frame, p.x, p.z);
    expect(back.acrossM).toBeCloseTo(3, 9);
    expect(back.downM).toBeCloseTo(7, 9);
    // across is to the left of down, as the range's frame has it
    const a = frameAt(frame, 1, 0);
    expect(a.x - frame.x).toBeCloseTo(frame.down.z, 9);
    expect(a.z - frame.z).toBeCloseTo(-frame.down.x, 9);
  });

  it('stand about their height over the core and nothing past the box round their foot', () => {
    const top = frameAt(frame, 0, 20);
    expect(moundHeight(mound, top.x, top.z)).toBeGreaterThan(3 * 0.8);
    const [x0, z0, x1, z1] = moundBox(mound);
    for (let x = x0! - 5; x <= x1! + 5; x += 0.5)
      for (const z of [z0! - 0.01, z1! + 0.01]) expect(moundHeight(mound, x, z)).toBe(0);
  });

  it('heap on any cut and ask for detail only in the cells they touch', () => {
    const flat: TerrainCut = { detail: () => 0, cutAt: (_x, _z, b) => b },
      cut = withMounds(flat, [mound]),
      top = frameAt(frame, 0, 20);
    expect(cut.cutAt(top.x, top.z, 5, () => 5)).toBeCloseTo(5 + moundHeight(mound, top.x, top.z), 9);
    expect(cut.detail(top.x - 1, top.z - 1, top.x + 1, top.z + 1)).toBeGreaterThan(8);
    expect(cut.detail(top.x + 500, top.z, top.x + 501, top.z + 1)).toBe(0);
  });

  it('level a pad at the ground its middle has, and leave the slope alone past its easing', () => {
    // a slope rising 0.2 m for every metre east
    const slope = (x: number, _z: number) => 0.2 * (x - 100) + 10,
      sloped: TerrainCut = { detail: () => 0, cutAt: (_x, _z, b) => b },
      pad: Pad = { frame, halfAcrossM: 4, halfDownM: 2, blendM: 3 },
      cut = withPads(sloped, [pad]),
      at = (a: number, d: number) => {
        const p = frameAt(frame, a, d);
        return cut.cutAt(p.x, p.z, slope(p.x, p.z), slope);
      };
    for (const [a, d] of [
      [0, 0],
      [4, 2],
      [-4, -2],
      [3.9, -1.9],
    ] as const)
      expect(at(a, d)).toBeCloseTo(10, 9);
    const past = frameAt(frame, 4 + 3.01, 0);
    expect(at(4 + 3.01, 0)).toBeCloseTo(slope(past.x, past.z), 9);
    // the box round it holds its easing, and it asks for detail only there
    const [x0, z0, x1, z1] = padBox(pad);
    for (let a = -7; a <= 7; a += 0.5)
      for (const d of [-5, 5]) {
        const p = frameAt(frame, a, d);
        expect(p.x).toBeGreaterThanOrEqual(x0! - 1e-9);
        expect(p.x).toBeLessThanOrEqual(x1! + 1e-9);
        expect(p.z).toBeGreaterThanOrEqual(z0! - 1e-9);
        expect(p.z).toBeLessThanOrEqual(z1! + 1e-9);
      }
    expect(cut.detail(frame.x - 1, frame.z - 1, frame.x + 1, frame.z + 1)).toBeGreaterThan(8);
    expect(cut.detail(frame.x + 500, frame.z, frame.x + 501, frame.z + 1)).toBe(0);
  });
});
