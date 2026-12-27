import { describe, expect, it } from 'vitest';
import { trailDots } from '#game/render/shot-fx';

describe('trailDots', () => {
  it('drops one ball every half metre of a homing pea’s stretch', () => {
    expect(trailDots(0.5)).toBe(1);
    expect(trailDots(1.6)).toBe(3);
  });

  it('drops at least one on a short stretch, so a fast frame still leaves a trail', () => {
    expect(trailDots(0.1)).toBe(1);
    expect(trailDots(0)).toBe(1);
  });

  it('drops no more than six on a long one, however slow the frame', () => {
    expect(trailDots(40)).toBe(6);
  });
});
