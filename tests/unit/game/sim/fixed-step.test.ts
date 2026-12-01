import { describe, expect, it } from 'vitest';
import { FixedStep, MAX_STEPS_PER_FRAME, STEP_S } from '../../../../src/game/sim/fixed-step';

/** Runs `seconds` of frames at `fps` and returns how many steps they ran. */
function stepsAt(fps: number, seconds: number) {
  const clock = new FixedStep();
  let steps = 0;
  for (let i = 0; i < Math.round(fps * seconds); i++) steps += clock.advance(1 / fps);
  return steps;
}

describe('FixedStep', () => {
  it('runs the same number of steps for the same time, at 30, 60 and 144 frames a second', () => {
    expect(stepsAt(30, 2)).toBe(120);
    expect(stepsAt(60, 2)).toBe(120);
    expect(stepsAt(144, 2)).toBe(120);
  });

  it('runs no step for a frame shorter than a step, and carries it to the next', () => {
    const clock = new FixedStep();
    expect(clock.advance(STEP_S * 0.4)).toBe(0);
    expect(clock.alpha).toBeCloseTo(0.4);
    expect(clock.advance(STEP_S * 0.7)).toBe(1);
    expect(clock.alpha).toBeCloseTo(0.1);
  });

  it('catches up at most a few steps after a long frame, and drops the rest', () => {
    const clock = new FixedStep();
    expect(clock.advance(1)).toBe(MAX_STEPS_PER_FRAME);
    expect(clock.alpha).toBe(0);
    expect(clock.advance(STEP_S)).toBe(1); // the stall isn't paid back over the next frames
  });

  it('ignores a frame that goes backwards', () => {
    const clock = new FixedStep();
    expect(clock.advance(-1)).toBe(0);
    expect(clock.advance(STEP_S)).toBe(1);
  });
});
