import { describe, expect, it } from 'vitest';
import { pixelRatioParam } from '../../../../src/game/render/stage';

describe('pixelRatioParam', () => {
  it('takes a number as written', () => {
    expect(pixelRatioParam('2')).toBe(2);
    expect(pixelRatioParam('1.5')).toBe(1.5);
  });

  it('keeps it within 0.5 to 4', () => {
    expect(pixelRatioParam('0.1')).toBe(0.5);
    expect(pixelRatioParam('12')).toBe(4);
  });

  it('is null for what is no number above 0', () => {
    for (const raw of ['', ' ', 'high', '2x', '0', '-1', 'NaN', 'Infinity']) expect(pixelRatioParam(raw)).toBeNull();
  });
});
