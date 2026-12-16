import { describe, expect, it } from 'vitest';
import { fromSlider, isLogRange, SLIDER_STEPS, toSlider } from '#game/sim/slider-scale';

describe('slider scale', () => {
  it('is logarithmic only for a positive range a hundredfold wide or more', () => {
    expect(isLogRange(0.5, 1000)).toBe(true);
    expect(isLogRange(1, 100)).toBe(true);
    expect(isLogRange(1, 99)).toBe(false);
    expect(isLogRange(0, 1000)).toBe(false); // a log scale can't reach 0
    expect(isLogRange(-0.6, 0.6)).toBe(false);
  });

  it('a straight range puts its middle value at the middle', () => {
    expect(toSlider(0, -0.6, 0.6)).toBeCloseTo(SLIDER_STEPS / 2);
    expect(fromSlider(SLIDER_STEPS / 2, 400, 3000)).toBe(1700);
  });

  it('wheel friction (0.5 to 1000, default 2) gets a usable share of a log slider', () => {
    // straight, 1 to 5 would be under half a percent of the slider; on a log one it is about a fifth
    const share = (toSlider(5, 0.5, 1000) - toSlider(1, 0.5, 1000)) / SLIDER_STEPS;
    expect(share).toBeGreaterThan(0.2);
    expect(fromSlider(toSlider(2, 0.5, 1000), 0.5, 1000)).toBe(2);
  });

  it('keeps the ends and clamps past them', () => {
    expect(fromSlider(0, 0.5, 1000)).toBe(0.5);
    expect(fromSlider(SLIDER_STEPS, 0.5, 1000)).toBe(1000);
    expect(fromSlider(SLIDER_STEPS + 5, 0.5, 1000)).toBe(1000);
    expect(toSlider(5000, 0.5, 1000)).toBe(SLIDER_STEPS);
    expect(fromSlider(-1, 20, 400)).toBe(20);
    expect(fromSlider(SLIDER_STEPS, -0.1, 0.2)).toBe(0.2); // -0.1 + 0.3 is 0.20000000000000004 unclamped
  });
});
