import { describe, expect, it } from 'vitest';
import {
  type ClearLine,
  NOISE_RADIUS_M,
  NOISES_MAX,
  NoiseKind,
  Noises,
  newHeardNoise,
  newSenseMemory,
  remember,
  SENSES,
  SenseKind,
  sees,
  stepMemory,
} from '#game/sim/senses';

const walker = SENSES[SenseKind.PEDESTRIAN]; // sight 35 m, half angle 1.2 rad, near 8 m
const northward = { x: 0, z: 0, h: 0 }; // looks towards −z

/** A line test that counts how often it is cast and answers `clear`. */
function countingLine(clear: boolean): { line: ClearLine; calls: () => number } {
  let calls = 0;
  return {
    line: () => {
      calls++;
      return clear;
    },
    calls: () => calls,
  };
}

describe('sees', () => {
  it('sees what is in front within range', () => {
    expect(sees(northward, walker, { x: 0, z: -30 }, 1)).toBe(true);
    expect(sees(northward, walker, { x: 10, z: -20 }, 1)).toBe(true); // about 0.46 rad off its gaze
  });

  it('follows the heading: π/2 looks east', () => {
    const eastward = { x: 0, z: 0, h: Math.PI / 2 };
    expect(sees(eastward, walker, { x: 30, z: 0 }, 1)).toBe(true);
    expect(sees(eastward, walker, { x: 0, z: -30 }, 1)).toBe(false);
  });

  it("doesn't see past its range", () => {
    expect(sees(northward, walker, { x: 0, z: -36 }, 1)).toBe(false);
  });

  it("doesn't see behind or outside its half angle", () => {
    expect(sees(northward, walker, { x: 0, z: 20 }, 1)).toBe(false);
    expect(sees(northward, walker, { x: 20, z: -5 }, 1)).toBe(false); // about 1.33 rad off, past 1.2
  });

  it('senses what is behind it within near range', () => {
    expect(sees(northward, walker, { x: 0, z: 7 }, 1)).toBe(true);
  });

  it('sees only near range in the dark', () => {
    expect(sees(northward, walker, { x: 0, z: -30 }, 0)).toBe(false);
    expect(sees(northward, walker, { x: 0, z: -7 }, 0)).toBe(true);
    // at half light the range is halfway: 8 + (35 − 8) / 2 = 21.5 m
    expect(sees(northward, walker, { x: 0, z: -21 }, 0.5)).toBe(true);
    expect(sees(northward, walker, { x: 0, z: -22 }, 0.5)).toBe(false);
  });

  it('is hidden by a blocked line, also within near range', () => {
    const blocked = countingLine(false);
    expect(sees(northward, walker, { x: 0, z: -30 }, 1, blocked.line)).toBe(false);
    expect(sees(northward, walker, { x: 0, z: 5 }, 1, blocked.line)).toBe(false);
    expect(blocked.calls()).toBe(2);
  });

  it('casts the line only for what passed distance and angle', () => {
    const clear = countingLine(true);
    sees(northward, walker, { x: 0, z: -50 }, 1, clear.line); // too far
    sees(northward, walker, { x: 0, z: 20 }, 1, clear.line); // behind
    sees(northward, walker, { x: 0, z: -30 }, 0, clear.line); // too dark
    expect(clear.calls()).toBe(0);
    expect(sees(northward, walker, { x: 0, z: -30 }, 1, clear.line)).toBe(true);
    expect(clear.calls()).toBe(1);
  });
});

describe('sees, at the edges', () => {
  it('works for a field of view wider than half a circle, as a cat has', () => {
    const cat = SENSES[SenseKind.CAT]; // half angle 1.6 rad
    const at = (a: number) => ({ x: Math.sin(a) * 10, z: -Math.cos(a) * 10 }); // 10 m out, `a` rad off its heading
    expect(sees(northward, cat, at(1.5), 1)).toBe(true);
    expect(sees(northward, cat, at(1.7), 1)).toBe(false);
  });

  it('clamps the light to 0..1, and takes a light that is no number as dark', () => {
    const far = { x: 0, z: -30 }; // ahead, past the near range, within full sight
    expect(sees(northward, walker, far, 2)).toBe(true);
    expect(sees(northward, walker, far, -1)).toBe(false);
    expect(sees(northward, walker, far, Number.NaN)).toBe(false);
    expect(sees(northward, walker, { x: 0, z: -500 }, Number.NaN)).toBe(false);
  });
});

describe('Noises', () => {
  it('holds at most NOISES_MAX a step, and clear empties it', () => {
    const noises = new Noises();
    for (let i = 0; i < NOISES_MAX + 3; i++) noises.raise(i * 100, 0, 10, NoiseKind.SPRINT);
    expect(noises.count).toBe(NOISES_MAX);
    const heard = newHeardNoise();
    // the oldest were overwritten: the first noise, at x 0, is gone; the last, at x 1000, is there
    expect(noises.loudestHeard(0, 0, 1, heard)).toBe(false);
    expect(noises.loudestHeard(1000, 0, 1, heard)).toBe(true);
    noises.clear();
    expect(noises.count).toBe(0);
    expect(noises.loudestHeard(1000, 0, 1, heard)).toBe(false);
  });

  it('when full, overwrites the quietest noise, not a louder older one', () => {
    const noises = new Noises();
    noises.raise(0, 0, NOISE_RADIUS_M[NoiseKind.SHOT], NoiseKind.SHOT); // the oldest, and the loudest
    for (let i = 1; i < NOISES_MAX + 4; i++)
      noises.raise(i * 100, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT);
    expect(noises.count).toBe(NOISES_MAX);
    const heard = newHeardNoise();
    expect(noises.loudestHeard(0, 0, 1, heard)).toBe(true);
    expect(heard.kind).toBe('shot');
    // among the equally quiet sprints, the oldest went first: the one at x 100 is gone, the last is there
    expect(noises.loudestHeard(100, 0, 1, heard)).toBe(false);
    expect(noises.loudestHeard((NOISES_MAX + 3) * 100, 0, 1, heard)).toBe(true);
    // a noise quieter than every one held is dropped
    noises.raise(5000, 0, NOISE_RADIUS_M[NoiseKind.LANDING], NoiseKind.LANDING);
    expect(noises.loudestHeard(5000, 0, 1, heard)).toBe(false);
  });

  it('hears within the radius times hearScale', () => {
    const noises = new Noises();
    noises.raise(0, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT); // 10 m
    const heard = newHeardNoise();
    expect(noises.loudestHeard(12, 0, SENSES[SenseKind.PEDESTRIAN].hearScale, heard)).toBe(false);
    expect(noises.loudestHeard(12, 0, SENSES[SenseKind.CAT].hearScale, heard)).toBe(true); // 15 m
    expect(heard.marginM).toBeCloseTo(3);
  });

  it('picks the noise heard best, the furthest inside its radius', () => {
    const noises = new Noises();
    noises.raise(5, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT); // 5 m inside
    noises.raise(50, 0, NOISE_RADIUS_M[NoiseKind.SHOT], NoiseKind.SHOT); // 10 m inside
    noises.raise(90, 0, NOISE_RADIUS_M[NoiseKind.HORN], NoiseKind.HORN); // not heard
    const heard = newHeardNoise();
    expect(noises.loudestHeard(0, 0, 1, heard)).toBe(true);
    expect(heard.kind).toBe('shot');
    expect(heard.x).toBe(50);
    expect(heard.marginM).toBeCloseTo(10);
  });
});

describe('SenseMemory', () => {
  it('counts from the step it remembered in, when stepped after the senses', () => {
    const mem = newSenseMemory();
    remember(mem, 3, 4);
    stepMemory(mem, 0.5, walker);
    expect(mem.sinceS).toBe(0.5);
    expect(mem).toMatchObject({ known: true, x: 3, z: 4 });
  });

  it('keeps the last known position for memoryS, then forgets it', () => {
    const cat = SENSES[SenseKind.CAT]; // 3 s
    const mem = newSenseMemory();
    remember(mem, 4, -2);
    expect(mem).toEqual({ known: true, x: 4, z: -2, sinceS: 0 });
    stepMemory(mem, 2, cat);
    expect(mem.known).toBe(true);
    stepMemory(mem, 1.5, cat);
    expect(mem.known).toBe(false);
    remember(mem, 1, 1);
    expect(mem.known).toBe(true);
    expect(mem.sinceS).toBe(0);
  });
});
