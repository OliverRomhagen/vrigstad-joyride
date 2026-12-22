import { describe, expect, it } from 'vitest';
import { FULL_TURNS_PER_S, spinStep } from '#game/render/spin-step';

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

describe('full turns', () => {
  it('turns a rotor at full power by the cap at 60 frames a second, so slower shares read slower', () => {
    expect(FULL_TURNS_PER_S).toBeCloseTo(9.55, 2);
    expect(spinStep(0, FULL_TURNS_PER_S, 1 / 60)).toBeCloseTo(1);
    expect(spinStep(0, 0.75 * FULL_TURNS_PER_S, 1 / 60)).toBeCloseTo(0.75); // hovering
    expect(spinStep(0, 0.3 * FULL_TURNS_PER_S, 1 / 60)).toBeCloseTo(0.3); // idle
  });
});
