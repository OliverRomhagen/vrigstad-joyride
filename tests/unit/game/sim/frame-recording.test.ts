import { describe, expect, it } from 'vitest';
import { FrameRecording, percentile, RECORDING_FRAMES_MAX, RECORDING_S, summaryLine } from '#game/sim/frame-recording';
import { RendererKind } from '#game/sim/renderer-kind';

describe('percentile', () => {
  it('is 0 with no samples', () => {
    expect(percentile([], 50)).toBe(0);
  });

  it('is the only sample, whatever is asked', () => {
    expect(percentile([7], 0)).toBe(7);
    expect(percentile([7], 95)).toBe(7);
  });

  it('gives the middle sample as the median, in whatever order they came', () => {
    expect(percentile([30, 10, 20], 50)).toBe(20);
  });

  it('gives the mean of the two middle samples of an even count', () => {
    expect(percentile([40, 10, 30, 20], 50)).toBe(25);
  });

  it('falls between two samples by how far up it is', () => {
    // 21 samples, 0 to 20: 95% of the way up the 20 steps is 19
    const samples = Array.from({ length: 21 }, (_, i) => i);
    expect(percentile(samples, 95)).toBeCloseTo(19);
    // five samples: 95% of the way up four steps is 3.8, so 0.8 of the way from 40 to 100
    expect(percentile([10, 20, 30, 40, 100], 95)).toBeCloseTo(88);
  });

  it('sorts by value, not as text, and leaves the samples as they were', () => {
    const samples = new Float32Array([100, 9, 20]);
    expect(percentile(samples, 50)).toBe(20);
    expect(Array.from(samples)).toEqual([100, 9, 20]);
  });

  it('keeps p within 0 to 100', () => {
    expect(percentile([1, 2, 3], -5)).toBe(1);
    expect(percentile([1, 2, 3], 250)).toBe(3);
  });
});

describe('FrameRecording', () => {
  it('records nothing until it is started', () => {
    const r = new FrameRecording();
    expect(r.running).toBe(false);
    expect(r.push(16, 16, 2, 100)).toBe(false);
    expect(r.summary().frames).toBe(0);
    expect(r.secondsLeft(16)).toBe(0);
  });

  it('ends with the first frame at or past its time, and sums the frames up', () => {
    const r = new FrameRecording();
    r.start(1000);
    expect(r.running).toBe(true);
    expect(r.secondsLeft(1000)).toBe(RECORDING_S);
    // 99 frames of 100 ms, the game's work 4 ms and 300 draw calls in each, then one long frame that ends it
    for (let i = 1; i < 100; i++) expect(r.push(1000 + i * 100, 100, 4, 300)).toBe(false);
    expect(r.secondsLeft(1000 + 99 * 100)).toBe(1);
    expect(r.push(1000 + RECORDING_S * 1000, 500, 40, 900)).toBe(true);
    expect(r.running).toBe(false);
    expect(r.summary()).toEqual({ frames: 100, medianMs: 100, p95Ms: 100, workMs: 4, calls: 300 });
    expect(r.push(99_999, 16, 2, 100)).toBe(false); // over: a later frame isn't added
    expect(r.summary().frames).toBe(100);
  });

  it('stops before its time when told, and lets a new one start', () => {
    const r = new FrameRecording();
    r.start(0);
    r.push(16, 16, 2, 100);
    r.stop();
    expect(r.running).toBe(false);
    expect(r.secondsLeft(16)).toBe(0);
    expect(r.push(32, 16, 2, 100)).toBe(false); // stopped: a later frame isn't added
    expect(r.summary().frames).toBe(1);
    r.start(100);
    expect(r.running).toBe(true);
  });

  it('ends early when it is full', () => {
    const r = new FrameRecording(3);
    r.start(0);
    expect(r.push(1, 1, 0, 0)).toBe(false);
    expect(r.push(2, 1, 0, 0)).toBe(false);
    expect(r.push(3, 1, 0, 0)).toBe(true);
    expect(r.summary().frames).toBe(3);
  });

  it('has room for the whole time at 240 Hz', () => {
    expect(RECORDING_FRAMES_MAX).toBe(RECORDING_S * 240);
  });

  it('starts again from nothing', () => {
    const r = new FrameRecording(2);
    r.start(0);
    r.push(1, 50, 0, 0);
    r.push(2, 50, 0, 0);
    r.start(10);
    r.push(11, 8, 0, 0);
    expect(r.summary()).toMatchObject({ frames: 1, medianMs: 8 });
  });
});

describe('summaryLine', () => {
  it('is one line with the renderer, the canvas and the frame times', () => {
    expect(
      summaryLine(
        { renderer: RendererKind.WEBGPU, pixelRatio: 2, width: 780, height: 1688 },
        { frames: 601, medianMs: 16.66, p95Ms: 18.04, workMs: 3.21, calls: 312.5 },
      ),
    ).toBe('webgpu · dpr 2 · 780×1688 · 601 frames · median 16.7 ms · p95 18.0 ms · work 3.2 ms · 313 calls');
  });

  it('keeps two decimals of an uneven pixel ratio', () => {
    const line = summaryLine(
      { renderer: RendererKind.WEBGL, pixelRatio: 2.625, width: 1, height: 1 },
      { frames: 0, medianMs: 0, p95Ms: 0, workMs: 0, calls: 0 },
    );
    expect(line).toContain('webgl · dpr 2.63 · 1×1 · 0 frames');
  });
});
