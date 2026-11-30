import { describe, expect, it } from 'vitest';
import { RaceTrackIndex, TRACK_LIFT_M } from '../../../src/world/race-track';

// a straight track along x from (0, 0) to (100, 0), flat ground at 10 m
// sampled every 2 m, as process.py writes it
const every2m = (from: number, to: number) =>
  Array.from({ length: (to - from) / 2 + 1 }, (_, k) => [from + 2 * k, 0]).flat();
const track = { i: 1, loop: every2m(0, 100), start: every2m(-20, 0) };
const ground = { heightAt: () => 10 };
const index = new RaceTrackIndex([track], ground);

describe('RaceTrackIndex', () => {
  it('is on the dirt along the line, and off it beyond the track', () => {
    expect(index.onTrack(50, 0)).toBe(true);
    expect(index.onTrack(50, 3)).toBe(true);
    expect(index.onTrack(50, 10)).toBe(false);
  });

  it('includes the start straight', () => {
    expect(index.onTrack(-15, 0)).toBe(true);
  });

  it('puts the dirt just above the ground, and nothing off the track', () => {
    expect(index.surfaceAt(50, 0)).toBeCloseTo(10 + TRACK_LIFT_M);
    expect(index.surfaceAt(50, 10)).toBeNull();
  });
});
