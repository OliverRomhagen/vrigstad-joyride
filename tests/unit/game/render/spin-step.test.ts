import { describe, expect, it } from 'vitest';
import { spinStep } from '#game/render/spin-step';

describe('spin step', () => {
  it('turns by the turns a second at a slow spin', () => {
    expect(spinStep(0, 1, 0.1)).toBeCloseTo(Math.PI * 0.2);
    expect(spinStep(0, -1, 0.1)).toBeCloseTo(-Math.PI * 0.2);
  });

  it('turns under a quarter turn a frame however fast, either way, so it never reads as turning backwards', () => {
    expect(spinStep(0, 22, 1 / 60)).toBeLessThan(Math.PI / 2);
    expect(spinStep(0, 22, 1 / 60)).toBeGreaterThan(0);
    expect(spinStep(0, -45, 1 / 60)).toBeGreaterThan(-Math.PI / 2);
    expect(spinStep(0, -45, 1 / 60)).toBeLessThan(0);
  });

  it('keeps the angle within a turn', () => {
    let a = 0;
    for (let i = 0; i < 10000; i++) a = spinStep(a, 22, 1 / 60);
    expect(Math.abs(a)).toBeLessThan(Math.PI * 2);
  });
});
