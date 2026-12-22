import { describe, expect, it } from 'vitest';
import { clampHeading, easeHeading, watchTarget } from '#game/render/watch';

const DEG = Math.PI / 180;

describe('easeHeading', () => {
  it('closes the given share of the gap per second', () => {
    expect(easeHeading(0, 1, 0.1, 3)).toBeCloseTo(0.3);
  });

  it('lands on the target, not past it, after a long step', () => {
    expect(easeHeading(0, 1, 2, 3)).toBeCloseTo(1);
  });

  it('turns the short way round across ±π', () => {
    const h = easeHeading(170 * DEG, -170 * DEG, 0.1, 3);
    expect(h).toBeGreaterThan(170 * DEG); // on through 180°, not back through 0°
  });
});

describe('clampHeading', () => {
  it('leaves a target within reach as it is', () => {
    expect(clampHeading(20 * DEG, 0, 35 * DEG)).toBeCloseTo(20 * DEG);
  });

  it('holds a target past the reach at its edge, on its own side', () => {
    expect(clampHeading(80 * DEG, 0, 35 * DEG)).toBeCloseTo(35 * DEG);
    expect(clampHeading(-80 * DEG, 0, 35 * DEG)).toBeCloseTo(-35 * DEG);
  });

  it('measures the reach from the rest facing, across ±π', () => {
    expect(clampHeading(-170 * DEG, Math.PI, 35 * DEG)).toBeCloseTo(190 * DEG);
  });
});

describe('watchTarget', () => {
  // as the kiosk keeper: resting at 0, seeing 20 m, turning 35° either way
  const target = (dx: number, dz: number) => watchTarget(Math.atan2(dx, dz), Math.hypot(dx, dz), 20, 0, 35 * DEG);

  it('looks straight at someone right in front', () => {
    expect(target(0, 5)).toBeCloseTo(0);
  });

  it('turns towards someone off to one side, held to the reach', () => {
    expect(target(2, 5)).toBeCloseTo(Math.atan2(2, 5));
    expect(target(10, 1)).toBeCloseTo(35 * DEG);
    expect(target(-10, 1)).toBeCloseTo(-35 * DEG);
  });

  it('rests for someone behind or out of sight', () => {
    expect(target(3, -2)).toBe(0);
    expect(target(0, 25)).toBe(0);
  });
});
