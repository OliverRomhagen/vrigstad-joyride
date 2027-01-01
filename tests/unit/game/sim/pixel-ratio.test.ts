import { describe, expect, it } from 'vitest';
import { AdaptivePixelRatio } from '#game/sim/pixel-ratio';

/** Draws `seconds` of frames at `fps`, with `work` ms of our own in each. */
function run(rule: AdaptivePixelRatio, seconds: number, fps: number, work = 3) {
  for (let i = 0; i < Math.round(seconds * fps); i++) rule.push(1000 / fps, work);
}

/**
 * Draws `seconds` of frames on a GPU whose frame takes `msAt1` ms at ratio 1 and grows with the pixels, on a 60 Hz
 * screen. Returns every ratio it was drawn at, in order, without repeats.
 */
function onGpu(rule: AdaptivePixelRatio, seconds: number, msAt1: number) {
  const seen = [rule.ratio];
  for (let t = 0; t < seconds * 1000; ) {
    const ms = Math.max(1000 / 60, msAt1 * rule.ratio ** 2);
    rule.push(ms, 3);
    t += ms;
    if (rule.ratio !== seen.at(-1)) seen.push(rule.ratio);
  }
  return seen;
}

describe('AdaptivePixelRatio', () => {
  it('keeps the ratio while the frames are fast enough', () => {
    const rule = new AdaptivePixelRatio(2);
    run(rule, 30, 60);
    expect(rule.ratio).toBe(2);
  });

  it('steps down only once the frames have been slow for a while', () => {
    const rule = new AdaptivePixelRatio(2);
    run(rule, 1, 40);
    expect(rule.ratio).toBe(2);
    run(rule, 1.1, 40);
    expect(rule.ratio).toBe(1.75);
  });

  it('steps down until the frames are fast enough, and stays there', () => {
    const rule = new AdaptivePixelRatio(2);
    // 9 ms at 1x: 36 ms at 2x, 20.25 ms (49 fps) at 1.5x, 14 ms at 1.25x
    expect(onGpu(rule, 9, 9)).toEqual([2, 1.75, 1.5, 1.25]);
  });

  it('leaves the ratio alone when our own work fills the frame', () => {
    const rule = new AdaptivePixelRatio(2);
    run(rule, 30, 20, 45);
    expect(rule.ratio).toBe(2);
  });

  it('never goes below 1, or above where it started', () => {
    const rule = new AdaptivePixelRatio(1.5);
    onGpu(rule, 30, 30); // 30 ms at 1x: slow at every ratio, but faster for each step
    expect(rule.ratio).toBe(1);
    run(rule, 120, 60);
    expect(rule.ratio).toBe(1.5);
  });

  it('leaves a screen under 1x as it is', () => {
    const rule = new AdaptivePixelRatio(0.8);
    run(rule, 30, 20);
    expect(rule.ratio).toBe(0.8);
  });

  it('steps back up once there has been headroom for a while', () => {
    const rule = new AdaptivePixelRatio(2);
    run(rule, 2.1, 40);
    run(rule, 4, 60);
    expect(rule.ratio).toBe(1.75);
    run(rule, 1.1, 60);
    expect(rule.ratio).toBe(2);
  });

  it('holds between the two thresholds', () => {
    const rule = new AdaptivePixelRatio(2);
    run(rule, 2.1, 40);
    run(rule, 60, 53);
    expect(rule.ratio).toBe(1.75);
  });

  it('waits longer each time a step up turns out too much', () => {
    const rule = new AdaptivePixelRatio(2);
    // 9 ms at 1x: 60 fps at 1.25x, so it tries 1.5x again, where 49 fps sends it back
    const seen = onGpu(rule, 300, 9);
    const stepsUp = seen.filter((r, i) => i > 0 && r > seen[i - 1]).length;
    expect(stepsUp).toBeGreaterThan(1); // it does try again
    expect(stepsUp).toBeLessThan(10); // 5 s, 10 s, 20 s, 40 s, then every 80 s: not every 7 s
  });

  it('waits only the usual time again once a step up has held', () => {
    const rule = new AdaptivePixelRatio(2);
    onGpu(rule, 300, 9); // steps up to 1.5x that don't hold: the wait has grown to 80 s
    onGpu(rule, 200, 2); // a light spot: back to 2x, and it holds
    expect(rule.ratio).toBe(2);
    run(rule, 2.1, 40); // a heavy moment steps down
    expect(rule.ratio).toBe(1.75);
    run(rule, 5.5, 60); // and the recovery takes 5 s again, not 80
    expect(rule.ratio).toBe(2);
  });

  it("doesn't step down for a few hitches, such as shaders compiling", () => {
    const rule = new AdaptivePixelRatio(2);
    for (let s = 0; s < 3; s++) {
      run(rule, 0.6, 60);
      rule.push(400, 3);
    }
    expect(rule.ratio).toBe(2);
  });

  it('still steps down when every frame is that slow, or hitches keep coming', () => {
    const slowEveryFrame = new AdaptivePixelRatio(2);
    for (let i = 0; i < 20; i++) slowEveryFrame.push(300, 3);
    expect(slowEveryFrame.ratio).toBeLessThan(2);
    const hitchy = new AdaptivePixelRatio(2);
    let lowest = hitchy.ratio; // these frames don't get faster with fewer pixels, so the ratio is put back at the floor
    for (let i = 0; i < 100; i++) {
      hitchy.push(1000 / 60, 3);
      hitchy.push(300, 3);
      lowest = Math.min(lowest, hitchy.ratio);
    }
    expect(lowest).toBeLessThan(2);
  });

  it('waits at most four minutes before trying fewer pixels again', () => {
    const rule = new AdaptivePixelRatio(2);
    run(rule, 1000, 30, 8); // a screen held at 30 Hz for a long while: the wait would have doubled past 4 min
    expect(rule.ratio).toBe(2);
    let tried = false;
    for (let s = 0; s < 250 && !tried; s++) {
      run(rule, 1, 30, 8);
      tried = rule.ratio < 2;
    }
    expect(tried).toBe(true);
  });

  it('puts the ratio back when fewer pixels did not help, and leaves it for longer each time', () => {
    const rule = new AdaptivePixelRatio(2);
    run(rule, 11, 30, 8); // a screen held at 30 Hz (a phone saving power)
    expect(rule.ratio).toBe(2);
    run(rule, 55, 30, 8);
    expect(rule.ratio).toBe(2);
    run(rule, 8, 30, 8); // a minute on, it tries again
    expect(rule.ratio).toBeLessThan(2);
    run(rule, 8, 30, 8);
    expect(rule.ratio).toBe(2);
    run(rule, 100, 30, 8); // and the next wait is two minutes
    expect(rule.ratio).toBe(2);
  });

  it("doesn't count a stall, such as a hidden tab's, as slow frames", () => {
    const rule = new AdaptivePixelRatio(2);
    for (let i = 0; i < 20; i++) rule.push(5000, 3);
    expect(rule.ratio).toBe(2);
  });
});
