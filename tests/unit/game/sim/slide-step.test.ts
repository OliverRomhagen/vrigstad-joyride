import { describe, expect, it } from 'vitest';
import { SLIDE_TURNS, slideProbe } from '#game/sim/slide-step';

describe('a step that slides along what is in its way', () => {
  it('tries straight first, then a little either way, then more', () => {
    expect(SLIDE_TURNS[0]).toBe(0);
    expect(SLIDE_TURNS.slice(1).map(Math.abs)).toEqual([0.6, 0.6, 1.2, 1.2]);
  });

  it('steps straight along the heading, north being −z', () => {
    const at = { x: 0, z: 0 };
    slideProbe(at, 2, 3, 0, 0, 1);
    expect(at.x).toBeCloseTo(2, 10);
    expect(at.z).toBeCloseTo(2, 10);
    slideProbe(at, 2, 3, Math.PI / 2, 0, 1); // east, +x
    expect(at.x).toBeCloseTo(3, 10);
    expect(at.z).toBeCloseTo(3, 10);
  });

  it('shortens a turned step to its share along the way wanted', () => {
    const at = { x: 0, z: 0 };
    for (const turn of SLIDE_TURNS) {
      slideProbe(at, 0, 0, 0, turn, 2);
      expect(-at.z).toBeCloseTo(2 * Math.cos(turn) ** 2, 10); // along north
      expect(Math.hypot(at.x, at.z)).toBeCloseTo(2 * Math.cos(turn), 10);
    }
  });
});
