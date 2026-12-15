import { describe, expect, it } from 'vitest';
import { PATTERN_STEPS_MAX, patternHarmonics, patternProblem } from '#game/sim/sounds/pattern';

// the wave the harmonics add up to, at a point of the cycle (0 to 1)
const waveAt = ({ real, imag }: ReturnType<typeof patternHarmonics>, t: number) => {
  let sum = 0;
  for (let k = 1; k < real.length; k++)
    sum += real[k] * Math.cos(2 * Math.PI * k * t) + imag[k] * Math.sin(2 * Math.PI * k * t);
  return sum;
};

describe('patternHarmonics', () => {
  it('holds each level for its step, about the pattern’s mean', () => {
    const levels = [1, 0.2, 0.6, 0.4];
    const h = patternHarmonics(levels);
    for (const [j, level] of levels.entries()) expect(waveAt(h, (j + 0.5) / 4)).toBeCloseTo(level - 0.55, 1);
  });

  it('adds nothing at the step rate or its multiples: the firing rate stays the bangs’ own', () => {
    const h = patternHarmonics([1, 0, 0, 1, 0, 1, 1, 0]); // a cross-plane V8's banks
    for (const k of [8, 16, 24]) {
      expect(h.real[k]).toBeCloseTo(0, 6);
      expect(h.imag[k]).toBeCloseTo(0, 6);
    }
    expect(Math.hypot(h.real[1], h.imag[1]) + Math.hypot(h.real[2], h.imag[2])).toBeGreaterThan(0.1);
  });
});

describe('patternProblem', () => {
  it('takes 2 to 16 levels of 0 to 1 that aren’t all alike', () => {
    expect(patternProblem([1, 0.5])).toBeNull();
    expect(patternProblem([1])).not.toBeNull();
    expect(patternProblem(Array.from({ length: PATTERN_STEPS_MAX + 1 }, (_, i) => i % 2))).not.toBeNull();
    expect(patternProblem([1, 2])).not.toBeNull();
    expect(patternProblem([0.5, 0.5, 0.5])).not.toBeNull();
    expect(patternProblem('1,0')).not.toBeNull();
  });
});
