import { describe, expect, it } from 'vitest';
import { FixedStep, MAX_STEPS_PER_FRAME, STEP_S, stepTimeMs } from '#game/sim/fixed-step';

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

describe('stepTimeMs', () => {
  const STEP_MS = STEP_S * 1000;
  /** Runs frames `frameMs` long, from 1000 ms, and returns the time of every step, frame by frame, as loop.ts times them. */
  function stepTimes(frameMs: readonly number[]) {
    const clock = new FixedStep(),
      frames: number[][] = [];
    let now = 1000;
    for (const ms of frameMs) {
      now += ms;
      const times: number[] = [];
      for (let n = clock.advance(ms / 1000); n > 0; n--) times.push(stepTimeMs(now, n - 1, clock.alpha));
      frames.push(times);
    }
    return frames;
  }

  it('times the steps of one frame a step apart, the last a leftover short of the frame', () => {
    const [first, second] = stepTimes([10, 50]);
    expect(first).toEqual([]);
    expect(second).toHaveLength(3); // 60 ms: three steps and 10 ms over
    expect(second[1] - second[0]).toBeCloseTo(STEP_MS, 9);
    expect(second[2] - second[1]).toBeCloseTo(STEP_MS, 9);
    expect(second[2]).toBeCloseTo(1060 - 10, 9);
  });

  it('never goes back across frames, and goes on a step at a time at an uneven frame rate', () => {
    const frames = [7, 16, 9, 33, 5, 21, 16.7, 40, 3, 12, 25, 16, 16, 17];
    const times = stepTimes([...frames, ...frames, ...frames]).flat();
    expect(times.length).toBeGreaterThan(20);
    for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeCloseTo(STEP_MS, 9);
  });

  it('jumps forward by the time dropped when a frame runs into the cap', () => {
    const [, , stalled] = stepTimes([16, 17, 500]);
    expect(stalled).toHaveLength(MAX_STEPS_PER_FRAME);
    const before = stepTimes([16, 17]).flat().at(-1)!;
    expect(stalled[0] - before).toBeGreaterThan(400); // not a step on from the frame before
    expect(stalled.at(-1)).toBeCloseTo(1000 + 16 + 17 + 500, 9); // the cap drops the leftover too
    for (let i = 1; i < stalled.length; i++) expect(stalled[i] - stalled[i - 1]).toBeCloseTo(STEP_MS, 9);
  });
});
