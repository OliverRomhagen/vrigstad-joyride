import { describe, expect, it } from 'vitest';
import {
  type ClearLine,
  NOISE_RADIUS_M,
  NOISES_MAX,
  NoiseKind,
  NoiseSource,
  Noises,
  newHeardNoise,
  newSenseMemory,
  remember,
  SENSES,
  SenseKind,
  seenByAny,
  sees,
  stepMemory,
  VIEW_MARGIN_RAD,
} from '#game/sim/senses';

const walker = SENSES[SenseKind.PEDESTRIAN]; // sight 35 m, half angle 1.2 rad, near 8 m
const northward = { x: 0, z: 0, h: 0 }; // looks towards −z
const open: ClearLine = () => true; // nothing in the way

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
    expect(sees(northward, walker, { x: 0, z: -30 }, 1, open)).toBe(true);
    expect(sees(northward, walker, { x: 10, z: -20 }, 1, open)).toBe(true); // about 0.46 rad off its gaze
  });

  it('follows the heading: π/2 looks east', () => {
    const eastward = { x: 0, z: 0, h: Math.PI / 2 };
    expect(sees(eastward, walker, { x: 30, z: 0 }, 1, open)).toBe(true);
    expect(sees(eastward, walker, { x: 0, z: -30 }, 1, open)).toBe(false);
  });

  it("doesn't see past its range", () => {
    expect(sees(northward, walker, { x: 0, z: -36 }, 1, open)).toBe(false);
  });

  it("doesn't see behind or outside its half angle", () => {
    expect(sees(northward, walker, { x: 0, z: 20 }, 1, open)).toBe(false);
    expect(sees(northward, walker, { x: 20, z: -5 }, 1, open)).toBe(false); // about 1.33 rad off, past 1.2
  });

  it('senses what is behind it within near range', () => {
    expect(sees(northward, walker, { x: 0, z: 7 }, 1, open)).toBe(true);
  });

  it('sees only near range in the dark', () => {
    expect(sees(northward, walker, { x: 0, z: -30 }, 0, open)).toBe(false);
    expect(sees(northward, walker, { x: 0, z: -7 }, 0, open)).toBe(true);
    // at half light the range is halfway: 8 + (35 − 8) / 2 = 21.5 m
    expect(sees(northward, walker, { x: 0, z: -21 }, 0.5, open)).toBe(true);
    expect(sees(northward, walker, { x: 0, z: -22 }, 0.5, open)).toBe(false);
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
    expect(sees(northward, cat, at(1.5), 1, open)).toBe(true);
    expect(sees(northward, cat, at(1.7), 1, open)).toBe(false);
  });

  it('clamps the light to 0..1, and takes a light that is no number as dark', () => {
    const far = { x: 0, z: -30 }; // ahead, past the near range, within full sight
    expect(sees(northward, walker, far, 2, open)).toBe(true);
    expect(sees(northward, walker, far, -1, open)).toBe(false);
    expect(sees(northward, walker, far, Number.NaN, open)).toBe(false);
    expect(sees(northward, walker, { x: 0, z: -500 }, Number.NaN, open)).toBe(false);
  });
});

describe('Noises', () => {
  it('holds at most NOISES_MAX a step, and clear empties it', () => {
    const noises = new Noises();
    for (let i = 0; i < NOISES_MAX + 3; i++) noises.raise(i * 100, 0, 10, NoiseKind.SPRINT, NoiseSource.PLAYER);
    expect(noises.count).toBe(NOISES_MAX);
    const heard = newHeardNoise();
    // the oldest were overwritten: the first noise, at x 0, is gone; the last, at x 1000, is there
    expect(noises.clearestHeard(0, 0, 1, NoiseSource.NONE, heard)).toBe(false);
    expect(noises.clearestHeard(1000, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    noises.clear();
    expect(noises.count).toBe(0);
    expect(noises.clearestHeard(1000, 0, 1, NoiseSource.NONE, heard)).toBe(false);
  });

  it('when full, overwrites the quietest noise, not a louder older one', () => {
    const noises = new Noises();
    noises.raise(0, 0, NOISE_RADIUS_M[NoiseKind.SHOT], NoiseKind.SHOT, NoiseSource.PLAYER); // the oldest, and the loudest
    for (let i = 1; i < NOISES_MAX + 4; i++)
      noises.raise(i * 100, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER);
    expect(noises.count).toBe(NOISES_MAX);
    const heard = newHeardNoise();
    expect(noises.clearestHeard(0, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.kind).toBe('shot');
    // among the equally quiet sprints, the oldest went first: the one at x 100 is gone, the last is there
    expect(noises.clearestHeard(100, 0, 1, NoiseSource.NONE, heard)).toBe(false);
    expect(noises.clearestHeard((NOISES_MAX + 3) * 100, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    // a noise quieter than every one held is dropped
    noises.raise(5000, 0, NOISE_RADIUS_M[NoiseKind.LANDING], NoiseKind.LANDING, NoiseSource.PLAYER);
    expect(noises.clearestHeard(5000, 0, 1, NoiseSource.NONE, heard)).toBe(false);
  });

  it('hears within the radius times hearScale', () => {
    const noises = new Noises();
    noises.raise(0, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER); // 10 m
    const heard = newHeardNoise();
    expect(noises.clearestHeard(12, 0, SENSES[SenseKind.PEDESTRIAN].hearScale, NoiseSource.NONE, heard)).toBe(false);
    expect(noises.clearestHeard(12, 0, SENSES[SenseKind.CAT].hearScale, NoiseSource.NONE, heard)).toBe(true); // 15 m
    expect(heard.marginM).toBeCloseTo(3);
  });

  it('picks the noise heard best, the furthest inside its radius', () => {
    const noises = new Noises();
    noises.raise(5, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER); // 5 m inside
    noises.raise(50, 0, NOISE_RADIUS_M[NoiseKind.SHOT], NoiseKind.SHOT, NoiseSource.PLAYER); // 10 m inside
    noises.raise(90, 0, NOISE_RADIUS_M[NoiseKind.HORN], NoiseKind.HORN, NoiseSource.PLAYER); // not heard
    const heard = newHeardNoise();
    expect(noises.clearestHeard(0, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.kind).toBe('shot');
    expect(heard.x).toBe(50);
    expect(heard.marginM).toBeCloseTo(10);
  });

  it('leaves out the noise the listener made, and says who made the one heard', () => {
    const noises = new Noises(),
      policeCar = 7;
    noises.raise(0, 0, NOISE_RADIUS_M[NoiseKind.SIREN], NoiseKind.SIREN, policeCar); // its own siren, right where it is
    noises.raise(30, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER); // you, 30 m off
    const heard = newHeardNoise();
    expect(noises.clearestHeard(0, 0, 1, policeCar, heard)).toBe(false); // your 10 m sprint is out of reach
    expect(noises.clearestHeard(25, 0, 1, policeCar, heard)).toBe(true);
    expect(heard.sourceId).toBe(NoiseSource.PLAYER);
    expect(noises.clearestHeard(25, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.sourceId).toBe(policeCar); // the siren is heard best by anyone else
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

describe('seenByAny', () => {
  // a camera at the origin looking north (−z), 0.6 rad either side across the screen
  const north = { x: 0, z: 0, h: 0, halfFovRad: 0.6 },
    east = { x: 0, z: 0, h: Math.PI / 2, halfFovRad: 0.6 };

  it('sees a point ahead, in range, with the line clear', () => {
    expect(seenByAny([north], { x: 0, z: -20 }, 60, open)).toBe(true);
  });

  it('does not see through what blocks the line', () => {
    expect(seenByAny([north], { x: 0, z: -20 }, 60, () => false)).toBe(false);
  });

  it('does not see behind or beside the view, past its margin', () => {
    expect(seenByAny([north], { x: 0, z: 20 }, 60, open)).toBe(false);
    const past = 0.6 + VIEW_MARGIN_RAD + 0.05; // just outside the widened view
    expect(seenByAny([north], { x: Math.sin(past) * 20, z: -Math.cos(past) * 20 }, 60, open)).toBe(false);
    const inside = 0.6 + VIEW_MARGIN_RAD - 0.05; // just inside: the margin errs towards seen
    expect(seenByAny([north], { x: Math.sin(inside) * 20, z: -Math.cos(inside) * 20 }, 60, open)).toBe(true);
  });

  it('widens the view by a wide target’s own width, so its edge on screen counts', () => {
    const past = 0.6 + VIEW_MARGIN_RAD + 0.01, // the middle just outside the widened view, at 14 m
      at = { x: Math.sin(past) * 14, z: -Math.cos(past) * 14 };
    expect(seenByAny([north], at, 60, open)).toBe(false);
    expect(seenByAny([north], at, 60, open, 4.8)).toBe(true); // a crown 4.8 m wide still reaches into it
    const far = 0.6 + VIEW_MARGIN_RAD + Math.asin(4.8 / 14) + 0.01; // past even the crown's edge
    expect(seenByAny([north], { x: Math.sin(far) * 14, z: -Math.cos(far) * 14 }, 60, open, 4.8)).toBe(false);
    expect(seenByAny([north], { x: 0, z: 2 }, 60, open, 4.8)).toBe(true); // behind, but the crown reaches over the camera
  });

  it('does not see past its range', () => {
    expect(seenByAny([north], { x: 0, z: -61 }, 60, open)).toBe(false);
  });

  it('casts the line only for a view that passed the cheap checks', () => {
    const { line, calls } = countingLine(true);
    seenByAny([north], { x: 0, z: 20 }, 60, line); // behind
    seenByAny([north], { x: 0, z: -80 }, 60, line); // too far
    expect(calls()).toBe(0);
  });

  it('is seen when any one of two players looks, and not when neither does', () => {
    const target = { x: 20, z: 0 }; // east of both
    expect(seenByAny([north, east], target, 60, open)).toBe(true);
    expect(seenByAny([north, north], target, 60, open)).toBe(false);
    expect(seenByAny([], target, 60, open)).toBe(false);
  });
});
