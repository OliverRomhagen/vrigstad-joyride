import { describe, expect, it } from 'vitest';
import {
  type ClearLine,
  MUFFLE_FLOOR,
  MUFFLE_TESTS_MAX,
  muffledReachM,
  NOISE_HOLD_S,
  NOISE_RADIUS_M,
  NOISES_MAX,
  NoiseKind,
  NoiseSource,
  Noises,
  newHeardNoise,
  newSenseMemory,
  PLAINLY_SEEN_SHARE,
  remember,
  SENSES,
  Sensed,
  SenseKind,
  type SenseSpec,
  SightPose,
  type SightTarget,
  seenByAny,
  stepMemory,
  VIEW_MARGIN_RAD,
  VIEW_START_M,
  visibleShare,
} from '#game/sim/senses';

const walker = SENSES[SenseKind.PEDESTRIAN]; // sight 35 m, half angle 1.2 rad, near 8 m
const EYE_Y = 1.6; // a standing person's eyes, on flat ground at 0
const northward = { x: 0, y: EYE_Y, z: 0, h: 0, clearM: 0 }; // looks towards −z
const open: ClearLine = () => true; // nothing in the way

/** Whether a viewer sees any of someone standing on the ground at (x, z): the old 2D question, on flat ground. */
const sees = (
  eye: { x: number; z: number; h: number },
  spec: Readonly<SenseSpec>,
  at: { x: number; z: number },
  light: number,
  line: ClearLine,
) =>
  visibleShare({ y: EYE_Y, clearM: 0, ...eye }, spec, { ...at, baseY: 0, pose: SightPose.STANDING }, light, line) > 0;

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
    expect(blocked.calls()).toBe(4); // the chest, then the head, each time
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

describe('visibleShare in 3D', () => {
  // A line test with a wall across z = −10, `topM` high on flat ground: a line passes over it only if it is above the
  // top where it crosses.
  const wall =
    (topM: number): ClearLine =>
    (_ax, ay, az, _bx, by, bz) => {
      if ((az + 10) * (bz + 10) > 0) return true; // both ends on one side
      const t = (az + 10) / (az - bz);
      return ay + (by - ay) * t > topM;
    };
  const standing = (z: number, baseY = 0): SightTarget => ({ x: 0, z, baseY, pose: SightPose.STANDING });

  it('sees all of someone in the open, with one ray', () => {
    let calls = 0;
    const share = visibleShare(northward, walker, standing(-20), 1, () => {
      calls++;
      return true;
    });
    expect(share).toBe(1);
    expect(calls).toBe(1);
  });

  it('sees only the head over a hedge, which is less than plainly seen', () => {
    const share = visibleShare(northward, walker, standing(-20), 1, wall(1.4)); // a board fence's height
    expect(share).toBeCloseTo(0.4);
    expect(share).toBeLessThan(PLAINLY_SEEN_SHARE);
  });

  it('sees nothing behind a wall taller than the head', () => {
    expect(visibleShare(northward, walker, standing(-20), 1, wall(2.5))).toBe(0);
  });

  it('sees over a hedge from higher up: a window', () => {
    const window = { ...northward, y: 5 };
    expect(visibleShare(window, walker, standing(-20), 1, wall(1.6))).toBe(1);
  });

  it('looks at someone where they stand: on a roof, over the wall', () => {
    expect(visibleShare(northward, walker, standing(-20, 3), 1, wall(2.5))).toBe(1);
  });

  it('looks at a car at its cabin, one point', () => {
    const car: SightTarget = { x: 0, z: -20, baseY: 0, pose: SightPose.IN_CAR };
    expect(visibleShare(northward, walker, car, 1, wall(1.1))).toBe(1);
    expect(visibleShare(northward, walker, car, 1, wall(1.5))).toBe(0); // the line from 1.6 m to 1.2 m crosses it at 1.4 m
  });

  it("starts the ray past the viewer's own body, along the line", () => {
    const starts: number[] = [];
    visibleShare({ ...northward, clearM: 3 }, walker, standing(-20), 1, (ax, ay, az) => {
      starts.push(ax, ay, az);
      return true;
    });
    expect(starts[0]).toBeCloseTo(0);
    expect(starts[2]).toBeCloseTo(-3);
    // 3 m of 20 along the line down from 1.6 m to the chest at 1.1 m
    expect(starts[1]).toBeCloseTo(1.6 - 0.5 * 0.15);
  });

  it('counts someone within its own body as seen, with no ray, unless they are hidden outright', () => {
    const noRay = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) =>
      ax === bx && ay === by && az === bz; // the physics world: a line of no length is clear, any other is blocked here
    expect(visibleShare({ ...northward, clearM: 3 }, walker, standing(-2), 1, noRay)).toBe(1);
    expect(visibleShare({ ...northward, clearM: 3 }, walker, standing(-2), 1, () => false)).toBe(0); // in a safehouse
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

describe('Noises over time', () => {
  const heard = newHeardNoise();
  const shot = (noises: Noises, x = 0) =>
    noises.raise(x, 0, NOISE_RADIUS_M[NoiseKind.SHOT], NoiseKind.SHOT, NoiseSource.PLAYER);

  it('keeps a noise for NOISE_HOLD_S, so a listener that thinks less often still hears it', () => {
    const noises = new Noises();
    shot(noises);
    noises.step(NOISE_HOLD_S - 0.01);
    expect(noises.clearestHeard(10, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    noises.step(0.02);
    expect(noises.count).toBe(0);
    expect(noises.clearestHeard(10, 0, 1, NoiseSource.NONE, heard)).toBe(false);
  });

  it('keeps a noise that goes on as one, which a listener hears as new only once within a hold', () => {
    const noises = new Noises();
    shot(noises);
    const first = noises.newestSerial;
    for (let i = 1; i <= 24; i++) {
      noises.step(1 / 60);
      shot(noises, i * 0.125); // a burst, walking 3 m in 0.4 s
    }
    expect(noises.count).toBe(1);
    expect(noises.newestSerial).toBe(first);
    expect(noises.clearestHeard(10, 0, 1, NoiseSource.NONE, heard, 0)).toBe(true);
    expect(heard.x).toBeCloseTo(3);
    expect(noises.clearestHeard(10, 0, 1, NoiseSource.NONE, heard, first)).toBe(false); // heard up to it: nothing new
    shot(noises, 40); // a shot elsewhere is a new noise
    expect(noises.clearestHeard(10, 0, 1, NoiseSource.NONE, heard, first)).toBe(true);
    expect(heard.x).toBe(40);
  });

  it('makes a noise that goes on news again every hold, so a listener that comes into earshot hears it', () => {
    const noises = new Noises(),
      sprint = NOISE_RADIUS_M[NoiseKind.SPRINT];
    let heardUpTo = 0,
      heardAt = -1;
    // you sprint at 6 m/s from 3 m past its reach towards a listener at x 0, which marks everything up to the newest
    // serial as heard each step, heard or not, as stepPoliceEyes does
    for (let i = 0; i < 60; i++) {
      noises.raise(sprint + 3 - (i * 6) / 60, 0, sprint, NoiseKind.SPRINT, NoiseSource.PLAYER);
      if (heardAt < 0 && noises.clearestHeard(0, 0, 1, NoiseSource.NONE, heard, heardUpTo)) heardAt = i;
      heardUpTo = noises.newestSerial;
      noises.step(1 / 60);
    }
    expect(heardAt).toBeGreaterThan(0); // not while out of earshot …
    expect(heardAt).toBeLessThanOrEqual(31); // … but as it comes into it, at step 30, a hold after the run began
  });

  it('is muffled by each house between, never below MUFFLE_FLOOR', () => {
    let houses = 0;
    const noises = new Noises((_ax, _az, _bx, _bz, max) => Math.min(houses, max));
    shot(noises); // 60 m in the open
    houses = 1;
    expect(noises.clearestHeard(31, 0, 1, NoiseSource.NONE, heard)).toBe(false); // past 30 m behind one house
    expect(noises.clearestHeard(29, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.houses).toBe(1);
    expect(heard.marginM).toBeCloseTo(1);
    houses = 9;
    expect(muffledReachM(60, 2)).toBeCloseTo(60 * MUFFLE_FLOOR); // 0.25 under the 0.3 floor
    expect(noises.clearestHeard(17, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.houses).toBe(2); // counted no further
    expect(noises.clearestHeard(19, 0, 1, NoiseSource.NONE, heard)).toBe(false);
  });

  it('counts houses only for a noise within its open reach', () => {
    let asked = 0;
    const noises = new Noises(() => {
      asked++;
      return 0;
    });
    shot(noises);
    noises.clearestHeard(100, 0, 1, NoiseSource.NONE, heard);
    expect(asked).toBe(0);
    noises.clearestHeard(50, 0, 1, NoiseSource.NONE, heard);
    expect(asked).toBe(1);
  });

  it('counts houses at most MUFFLE_TESTS_MAX times a step, and takes the rest as muffled by every house', () => {
    let asked = 0;
    const noises = new Noises(() => {
      asked++;
      return 0;
    });
    shot(noises);
    for (let i = 1; i < MUFFLE_TESTS_MAX; i++) noises.clearestHeard(50, 0, 1, NoiseSource.NONE, heard);
    expect(noises.clearestHeard(50, 0, 1, NoiseSource.NONE, heard)).toBe(true); // the last one counted: in the open
    expect(heard.houses).toBe(0);
    expect(noises.clearestHeard(50, 0, 1, NoiseSource.NONE, heard)).toBe(false); // over the cap: muffled
    expect(noises.clearestHeard(10, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.houses).toBe(2);
    expect(asked).toBe(MUFFLE_TESTS_MAX);
    noises.step(0);
    noises.clearestHeard(50, 0, 1, NoiseSource.NONE, heard);
    expect(asked).toBe(MUFFLE_TESTS_MAX + 1); // a new step, a new budget
  });
});

describe('SenseMemory', () => {
  it('counts from the step it remembered in, when stepped after the senses', () => {
    const mem = newSenseMemory();
    remember(mem, 3, 4, Sensed.SIGHT);
    stepMemory(mem, 0.5, walker);
    expect(mem.sinceS).toBe(0.5);
    expect(mem).toMatchObject({ known: true, x: 3, z: 4 });
  });

  it('keeps the last known position for memoryS, then forgets it', () => {
    const cat = SENSES[SenseKind.CAT]; // 3 s
    const mem = newSenseMemory();
    remember(mem, 4, -2, Sensed.HEARING);
    expect(mem).toEqual({ known: true, x: 4, z: -2, via: 'hearing', sinceS: 0 });
    stepMemory(mem, 2, cat);
    expect(mem.known).toBe(true);
    stepMemory(mem, 1.5, cat);
    expect(mem.known).toBe(false);
    remember(mem, 1, 1, Sensed.SIGHT);
    expect(mem.known).toBe(true);
    expect(mem.via).toBe('sight');
    expect(mem.sinceS).toBe(0);
  });
});

describe('seenByAny', () => {
  // a camera at the origin, 3 m up, looking north (−z), 0.6 rad either side across the screen
  const north = { x: 0, y: 3, z: 0, h: 0, halfFovRad: 0.6 },
    east = { x: 0, y: 3, z: 0, h: Math.PI / 2, halfFovRad: 0.6 },
    TOP_Y = 22; // the line ends at the top of a tall tree

  it('sees a point ahead, in range, with the line clear', () => {
    expect(seenByAny([north], { x: 0, y: TOP_Y, z: -20 }, 60, open)).toBe(true);
  });

  it('casts the line from the camera’s own height to the target’s', () => {
    const casts: number[][] = [];
    const line: ClearLine = (...ends) => {
      casts.push(ends);
      return true;
    };
    // 20 m across and 19 up: the line starts VIEW_START_M out along it, past a camera inside a hedge or a wall
    expect(seenByAny([north], { x: 0, y: 3 + 19, z: -20 }, 60, line)).toBe(true);
    const out = VIEW_START_M / Math.hypot(20, 19);
    expect(casts[0]![0]).toBe(0);
    expect(casts[0]![1]).toBeCloseTo(3 + 19 * out);
    expect(casts[0]![2]).toBeCloseTo(-20 * out);
    expect(casts[0]!.slice(3)).toEqual([0, 22, -20]);
  });

  it('is not blocked by what the camera itself stands inside', () => {
    // blocks only a line that starts within VIEW_START_M of the camera
    const insideHedge: ClearLine = (ax, ay, az) => Math.hypot(ax, ay - 3, az) >= VIEW_START_M - 1e-9;
    expect(seenByAny([north], { x: 0, y: TOP_Y, z: -20 }, 60, insideHedge)).toBe(true);
  });

  it('counts a target nearer than the line’s start as seen, with no ray', () => {
    const { line, calls } = countingLine(false);
    expect(seenByAny([{ ...north, y: TOP_Y }], { x: 0, y: TOP_Y, z: -2 }, 60, line)).toBe(true);
    expect(calls()).toBe(0);
  });

  it('does not see through what blocks the line', () => {
    expect(seenByAny([north], { x: 0, y: TOP_Y, z: -20 }, 60, () => false)).toBe(false);
  });

  it('does not see behind or beside the view, past its margin', () => {
    expect(seenByAny([north], { x: 0, y: TOP_Y, z: 20 }, 60, open)).toBe(false);
    const past = 0.6 + VIEW_MARGIN_RAD + 0.05; // just outside the widened view
    expect(seenByAny([north], { x: Math.sin(past) * 20, y: TOP_Y, z: -Math.cos(past) * 20 }, 60, open)).toBe(false);
    const inside = 0.6 + VIEW_MARGIN_RAD - 0.05; // just inside: the margin errs towards seen
    expect(seenByAny([north], { x: Math.sin(inside) * 20, y: TOP_Y, z: -Math.cos(inside) * 20 }, 60, open)).toBe(true);
  });

  it('widens the view by a wide target’s own width, so its edge on screen counts', () => {
    const past = 0.6 + VIEW_MARGIN_RAD + 0.01, // the middle just outside the widened view, at 14 m
      at = { x: Math.sin(past) * 14, y: TOP_Y, z: -Math.cos(past) * 14 };
    expect(seenByAny([north], at, 60, open)).toBe(false);
    expect(seenByAny([north], at, 60, open, 4.8)).toBe(true); // a crown 4.8 m wide still reaches into it
    const far = 0.6 + VIEW_MARGIN_RAD + Math.asin(4.8 / 14) + 0.01; // past even the crown's edge
    expect(seenByAny([north], { x: Math.sin(far) * 14, y: TOP_Y, z: -Math.cos(far) * 14 }, 60, open, 4.8)).toBe(false);
    expect(seenByAny([north], { x: 0, y: TOP_Y, z: 2 }, 60, open, 4.8)).toBe(true); // behind, but the crown reaches over the camera
  });

  it('does not see past its range', () => {
    expect(seenByAny([north], { x: 0, y: TOP_Y, z: -61 }, 60, open)).toBe(false);
  });

  it('casts the line only for a view that passed the cheap checks', () => {
    const { line, calls } = countingLine(true);
    seenByAny([north], { x: 0, y: TOP_Y, z: 20 }, 60, line); // behind
    seenByAny([north], { x: 0, y: TOP_Y, z: -80 }, 60, line); // too far
    expect(calls()).toBe(0);
  });

  it('is seen when any one of two players looks, and not when neither does', () => {
    const target = { x: 20, y: TOP_Y, z: 0 }; // east of both
    expect(seenByAny([north, east], target, 60, open)).toBe(true);
    expect(seenByAny([north, north], target, 60, open)).toBe(false);
    expect(seenByAny([], target, 60, open)).toBe(false);
  });
});
