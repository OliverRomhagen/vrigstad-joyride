import { describe, expect, it } from 'vitest';
import {
  allowedBy,
  CAR_COLOUR_LIMITS,
  clampToGamut,
  clampToLimits,
  hexToOklch,
  inGamut,
  isHexColour,
  oklchToHex,
  parseHexInput,
} from '#game/sim/colour';

const channels = (hex: string) => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16));

describe('hexToOklch', () => {
  it('knows white, black and red', () => {
    const white = hexToOklch('#ffffff'),
      black = hexToOklch('#000000'),
      red = hexToOklch('#ff0000');
    expect(white.l).toBeCloseTo(1, 3);
    expect(white.c).toBeLessThan(0.001);
    expect(black.l).toBeCloseTo(0, 3);
    expect(red.l).toBeCloseTo(0.628, 3);
    expect(red.c).toBeCloseTo(0.2577, 3);
    expect(red.h).toBeCloseTo(29.23, 1);
  });
});

describe('oklchToHex', () => {
  it('round trips sRGB colours within a unit per channel', () => {
    for (const hex of [
      '#ffffff',
      '#000000',
      '#ff0000',
      '#00ff00',
      '#0000ff',
      '#d9c25a',
      '#6a3a9e',
      '#808080',
      '#123456',
    ]) {
      const back = channels(oklchToHex(hexToOklch(hex))),
        want = channels(hex);
      for (const [i, v] of back.entries()) expect(Math.abs(v - want[i]!)).toBeLessThanOrEqual(1);
    }
  });
  it('brings a colour outside the gamut in instead of failing', () => {
    expect(isHexColour(oklchToHex({ l: 0.5, c: 0.4, h: 140 }))).toBe(true);
    expect(isHexColour(oklchToHex({ l: 1.4, c: -1, h: -50 }))).toBe(true);
  });
});

describe('clampToGamut', () => {
  it('leaves a colour inside the gamut alone', () => {
    const o = { l: 0.6, c: 0.1, h: 200 };
    expect(clampToGamut(o)).toEqual(o);
  });
  it('keeps lightness and hue and cuts chroma to the edge', () => {
    const o = clampToGamut({ l: 0.5, c: 0.4, h: 140 });
    expect(o.l).toBe(0.5);
    expect(o.h).toBe(140);
    expect(o.c).toBeLessThan(0.4);
    expect(o.c).toBeGreaterThan(0.1);
    expect(inGamut(o)).toBe(true);
    expect(inGamut({ ...o, c: o.c + 0.01 })).toBe(false);
  });
});

describe('hex input', () => {
  it('reads what people type', () => {
    expect(parseHexInput(' #C8A2C8 ')).toBe('#c8a2c8');
    expect(parseHexInput('c8a2c8')).toBe('#c8a2c8');
    expect(parseHexInput('#c8a2c')).toBeNull();
    expect(parseHexInput('rebeccapurple')).toBeNull();
  });
});

describe('limits', () => {
  it('a car takes any colour', () => {
    expect(allowedBy(CAR_COLOUR_LIMITS, { l: 0.5, c: 0.3, h: 90 })).toBe(true);
  });
  it('clamps to the nearest allowed colour', () => {
    const limits = { minLightness: 0.3, maxLightness: 0.8, maxChroma: 0.1 };
    const o = clampToLimits(limits, { l: 0.95, c: 0.2, h: 30 });
    expect(o.l).toBe(0.8);
    expect(o.c).toBeLessThanOrEqual(0.1);
    expect(allowedBy(limits, o)).toBe(true);
  });
});
