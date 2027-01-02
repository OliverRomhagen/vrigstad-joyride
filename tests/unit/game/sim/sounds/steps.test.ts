import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import { PRIORITY } from '#game/sim/sounds/patch';
import { footLanded, STEPS, StepGround, stepGround, stepLand, stepWeight } from '#game/sim/sounds/steps';
import { Surface } from '#world/data';

describe('footLanded', () => {
  it('lands a foot at each end of the legs’ swing, every half turn of the walk cycle', () => {
    expect(footLanded(0, 1.5)).toBe(false);
    expect(footLanded(1.5, 1.6)).toBe(true); // past a quarter turn
    expect(footLanded(1.6, 4.6)).toBe(false);
    expect(footLanded(4.6, 4.8)).toBe(true); // past three quarters
  });

  it('lands none as the phase eases back standing still', () => {
    expect(footLanded(1.6, 1.5)).toBe(false);
  });
});

describe('stepGround', () => {
  it('hears the ground as the tyres do, water when wading, and metal on a car', () => {
    const on = (surface: Surface, more: { wet?: boolean; onCar?: boolean } = {}) =>
      stepGround({ wet: false, onCar: false, surface, ...more });
    expect(on(Surface.ASPHALT)).toBe(StepGround.HARD);
    expect(on(Surface.PAVING)).toBe(StepGround.HARD);
    expect(on(Surface.GRAVEL)).toBe(StepGround.GRAVEL);
    expect(on(Surface.GRASS)).toBe(StepGround.GRASS);
    expect(on(Surface.GRASS, { wet: true })).toBe(StepGround.WATER);
    expect(on(Surface.GRASS, { wet: true, onCar: true })).toBe(StepGround.METAL);
  });
});

describe('stepWeight', () => {
  it('is a little over half walking and all of it running', () => {
    expect(stepWeight(4.6, false)).toBeCloseTo(0.575);
    expect(stepWeight(8, false)).toBe(1);
    expect(stepWeight(0, false)).toBe(0);
  });

  it('is all of it sprinting through water, and a little over half walking through it (#2831)', () => {
    expect(stepWeight(2.8, true)).toBe(1);
    expect(stepWeight(1.6, true)).toBeCloseTo(1.6 / 2.8);
  });
});

describe('the step sounds', () => {
  it('pass the patch checks, as short one-shots at the feet on the lowest tier', () => {
    for (const patch of [...Object.values(STEPS), stepLand]) {
      expect(checkPatch(patch)).toEqual([]);
      expect(patch.isLoop).toBe(false);
      expect(patch.mix).toMatchObject({ positional: true, priority: PRIORITY.AMBIENT });
    }
  });
});
