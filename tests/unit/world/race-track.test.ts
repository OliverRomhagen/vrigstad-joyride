import { describe, expect, it } from 'vitest';
import { RaceTrackIndex, TABLE_H_M, TRACK_LIFT_M } from '../../../src/world/race-track';

// A rectangle sampled every 2 m, as process.py writes a loop (its last point is not repeated). Its corners are sharp, so
// each gets a berm; its long sides get a table or rollers.
const rect = (w: number, h: number) => {
  const pts: number[] = [];
  for (let x = 0; x < w; x += 2) pts.push(x, 0);
  for (let z = 2; z <= h; z += 2) pts.push(w, z);
  for (let x = w - 2; x >= 0; x -= 2) pts.push(x, h);
  for (let z = h - 2; z >= 2; z -= 2) pts.push(0, z);
  return pts;
};
// a start straight from (-20, 0) to (0, 0), sampled every 2 m
const startLine = Array.from({ length: 11 }, (_, k) => [-20 + 2 * k, 0]).flat();
const ground = { heightAt: () => 10 };
const flatBase = 10 + TRACK_LIFT_M;

describe('RaceTrackIndex: the dirt', () => {
  const index = new RaceTrackIndex([{ i: 1, loop: rect(100, 40), start: startLine }], ground);

  it('is on the dirt along the line, and off it beyond the track', () => {
    expect(index.onTrack(50, 0)).toBe(true);
    expect(index.onTrack(50, 3)).toBe(true);
    expect(index.onTrack(50, 20)).toBe(false);
  });

  it('includes the start straight', () => {
    expect(index.onTrack(-15, 0)).toBe(true);
  });

  it('keeps a margin off its edge, for trees', () => {
    // the dirt's edge is 3.5 m from the line; a 4 m margin reaches 7.5 m out
    expect(index.onTrack(50, 7, 4)).toBe(true);
    expect(index.onTrack(50, 9, 4)).toBe(false);
  });

  it('puts nothing off the track', () => {
    expect(index.surfaceAt(50, 20)).toBeNull();
  });
});

describe('RaceTrackIndex: features', () => {
  const index = new RaceTrackIndex([{ i: 1, loop: rect(100, 40) }], ground);

  it('raises a table on a long straight, flat at its top', () => {
    // the table is centred on the 100 m side, so its flat top is round its middle
    expect(index.heightAt(50, 0)).toBeCloseTo(flatBase + TABLE_H_M, 1);
  });

  it('marks only the take-off ramp of a table as a launch', () => {
    // the 100 m side's table starts its ramp about x 41 and tops out at x 44, so x 42.5 is on the lip
    expect(index.launchAt(42.5, 0)).toBe(true);
    expect(index.launchAt(50, 0)).toBe(false);
    expect(index.launchAt(56, 0)).toBe(false);
  });

  it('builds a berm on the outside of a corner, and none on the inside', () => {
    // the corner at (100, 0) turns towards +z, so its outside is z < 0 and x > 100
    expect(index.heightAt(100, -3)).toBeGreaterThan(flatBase + 0.3);
    expect(index.heightAt(100, 3)).toBeCloseTo(flatBase, 1);
  });

  it('puts rollers on a straight of 25 to 45 m', () => {
    // 56 m wide leaves about 30 m of straight between the corners' reach (their berms and turns start about 10 m in)
    const r = new RaceTrackIndex([{ i: 2, loop: rect(56, 40) }], ground);
    const lifts = Array.from({ length: 10 }, (_, k) => r.heightAt(20 + 2 * k, 0) - flatBase);
    expect(Math.max(...lifts)).toBeGreaterThan(0.3);
    expect(Math.max(...lifts)).toBeLessThanOrEqual(0.5 + 1e-6);
  });

  it('leaves a short straight flat', () => {
    const short = new RaceTrackIndex([{ i: 3, loop: rect(30, 40) }], ground);
    expect(short.heightAt(15, 0)).toBeCloseTo(flatBase, 1);
  });
});

describe('RaceTrackIndex: continuous height', () => {
  it('changes height smoothly along a table, with no step between samples', () => {
    const index = new RaceTrackIndex([{ i: 1, loop: rect(100, 40) }], ground);
    let worst = 0;
    for (let x = 30; x < 70; x += 0.1)
      worst = Math.max(worst, Math.abs(index.heightAt(x + 0.1, 0) - index.heightAt(x, 0)));
    // a 0.1 m step along a table's ramp (its steepest is about 0.6 m per m) is at most 0.06 m; a 2 m sample step was 1.25 m
    expect(worst).toBeLessThan(0.1);
  });
});
