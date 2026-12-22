import { describe, expect, it } from 'vitest';
import {
  lineArc,
  RaceTrackIndex,
  startSpot,
  TABLE_H_M,
  TRACK_APRON_M,
  TRACK_HALF_W_M,
  TRACK_LIFT_M,
} from '#world/race-track';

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
// the largest change in height between neighbouring points 1 cm apart from (x0, z0) to (x1, z1)
const worstStep = (index: RaceTrackIndex, x0: number, z0: number, x1: number, z1: number) => {
  const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.01);
  let worst = 0,
    prev = index.heightAt(x0, z0);
  for (let k = 1; k <= n; k++) {
    const h = index.heightAt(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n);
    worst = Math.max(worst, Math.abs(h - prev));
    prev = h;
  }
  return worst;
};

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
    // a sample of the line (2 m apart) reaches √(3.5² + 1²) ≈ 3.64 m, to cover the dirt between samples; a 4 m margin adds to that, ≈ 7.64 m out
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

  it("marks only a table's take-off ramp and its lip as a launch", () => {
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

describe('RaceTrackIndex: where the loop starts', () => {
  it('builds the same features when the loop starts mid-straight', () => {
    const loop = rect(100, 40);
    const shift = 2 * 20; // start 40 m along the first long side, inside its table
    const moved = [...loop.slice(shift), ...loop.slice(0, shift)];
    const a = new RaceTrackIndex([{ i: 1, loop }], ground),
      b = new RaceTrackIndex([{ i: 1, loop: moved }], ground);
    for (let x = 0; x <= 100; x += 2) expect(b.heightAt(x, 0)).toBeCloseTo(a.heightAt(x, 0), 6);
    for (let x = 0; x <= 100; x += 2) expect(b.heightAt(x, 40)).toBeCloseTo(a.heightAt(x, 40), 6);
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

  it('raises a berm smoothly round a corner, with no step between samples', () => {
    // a stadium: 60 m straights joined by half circles of 12 m, tight enough for a berm, sampled about every 2 m
    const R = 12,
      L = 60,
      arcN = Math.round((Math.PI * R) / 2);
    const loop: number[] = [];
    for (let k = 0; k < L / 2; k++) loop.push(2 * k, 0);
    for (let k = 0; k < arcN; k++) {
      const a = -Math.PI / 2 + (Math.PI * k) / arcN;
      loop.push(L + R * Math.cos(a), R + R * Math.sin(a));
    }
    for (let k = 0; k < L / 2; k++) loop.push(L - 2 * k, 2 * R);
    for (let k = 0; k < arcN; k++) {
      const a = Math.PI / 2 + (Math.PI * k) / arcN;
      loop.push(R * Math.cos(a), R + R * Math.sin(a));
    }
    const index = new RaceTrackIndex([{ i: 1, loop }], ground);
    // round the east bend, 3 m outside the line, where the berm rises
    const at = (a: number) => index.heightAt(L + (R + 3) * Math.cos(a), R + (R + 3) * Math.sin(a));
    let worst = 0,
      highest = 0;
    for (let a = -Math.PI / 2; a < Math.PI / 2; a += 0.005) {
      worst = Math.max(worst, Math.abs(at(a + 0.005) - at(a)));
      highest = Math.max(highest, at(a) - flatBase);
    }
    expect(highest).toBeGreaterThan(0.5); // there is a berm
    expect(worst).toBeLessThan(0.05); // 0.005 rad is 7.5 cm along the outer edge
  });
});

describe('RaceTrackIndex: a hairpin', () => {
  // a stadium with 4 m bends: each bend turns 180 degrees inside the 20 m window, where a single wrapped difference
  // of the headings would read as no turn, or the wrong way, and put the berm on the inside
  const R = 4,
    L = 60,
    arcN = 6;
  const loop: number[] = [];
  for (let k = 0; k < L / 2; k++) loop.push(2 * k, 0);
  for (let k = 0; k < arcN; k++) {
    const a = -Math.PI / 2 + (Math.PI * k) / arcN;
    loop.push(L + R * Math.cos(a), R + R * Math.sin(a));
  }
  for (let k = 0; k < L / 2; k++) loop.push(L - 2 * k, 2 * R);
  for (let k = 0; k < arcN; k++) {
    const a = Math.PI / 2 + (Math.PI * k) / arcN;
    loop.push(R * Math.cos(a), R + R * Math.sin(a));
  }
  const index = new RaceTrackIndex([{ i: 1, loop }], ground);

  it('raises the outside of the bend and not the inside, all the way round', () => {
    for (const [cx, first] of [
      [L, -Math.PI / 2],
      [0, Math.PI / 2],
    ]) {
      // the middle of the bend, clear of the straights that join it
      for (let a = first + 0.6; a <= first + Math.PI - 0.6; a += 0.1) {
        const outside = index.heightAt(cx + (R + 2.5) * Math.cos(a), R + (R + 2.5) * Math.sin(a));
        const inside = index.heightAt(cx + (R - 2) * Math.cos(a), R + (R - 2) * Math.sin(a));
        expect(outside).toBeGreaterThan(flatBase + 0.2);
        expect(inside).toBeCloseTo(flatBase, 1);
      }
    }
  });

  it('has no step round the bermed bend, across both legs of the hairpin', () => {
    // the legs' aprons overlap, and the berm round the bend reaches both: walk across them, and along, every 0.5 m
    let worst = 0;
    for (let x = L - 12; x <= L + R + 6; x += 0.5) worst = Math.max(worst, worstStep(index, x, -7, x, 2 * R + 7));
    for (let z = -7; z <= 2 * R + 7; z += 0.5) worst = Math.max(worst, worstStep(index, L - 12, z, L + R + 6, z));
    expect(worst).toBeLessThan(0.02);
  });
});

describe('RaceTrackIndex: a loop that is all bend', () => {
  it('banks the whole of a small circle on its outside', () => {
    // a 10 m circle, sampled about every 2 m: one corner run that is the whole loop, longer than half of it
    const R = 10,
      n = 31;
    const loop = Array.from({ length: n }, (_, k) => [
      R * Math.cos((2 * Math.PI * k) / n),
      R * Math.sin((2 * Math.PI * k) / n),
    ]).flat();
    const index = new RaceTrackIndex([{ i: 1, loop }], ground);
    for (let a = 0; a < 2 * Math.PI; a += 0.25) {
      expect(index.heightAt((R + 2.5) * Math.cos(a), (R + 2.5) * Math.sin(a))).toBeGreaterThan(flatBase + 0.2);
      expect(index.heightAt((R - 2) * Math.cos(a), (R - 2) * Math.sin(a))).toBeCloseTo(flatBase, 1);
    }
  });
});

describe('RaceTrackIndex: a loop that is mostly bend', () => {
  // three quarters of a 10 m circle sampled every metre, closed by a 14 m chord: the bend is a run longer than half the
  // loop, with a start and an end, and the chord is the straight that ends it
  const R = 10,
    arcN = 47,
    chordN = 14;
  const angle = (k: number) => (Math.PI / 4) * (1 + (6 * k) / arcN); // from 45 deg to 315 deg
  const a0 = angle(0),
    a1 = angle(arcN);
  const loop: number[] = [];
  for (let k = 0; k < arcN; k++) loop.push(R * Math.cos(angle(k)), R * Math.sin(angle(k)));
  for (let k = 0; k < chordN; k++) {
    const t = k / chordN;
    loop.push(
      R * Math.cos(a1) + t * (R * Math.cos(a0) - R * Math.cos(a1)),
      R * Math.sin(a1) + t * (R * Math.sin(a0) - R * Math.sin(a1)),
    );
  }
  const index = new RaceTrackIndex([{ i: 1, loop }], ground);

  it('banks the bend on its outside from end to end, and eases to nothing at the straight', () => {
    for (let a = a0 - 0.3; a <= a1 + 0.3; a += 0.1) {
      const h = index.heightAt((R + 2.5) * Math.cos(a), (R + 2.5) * Math.sin(a));
      if (a > a0 + 0.5 && a < a1 - 0.5) expect(h).toBeGreaterThan(flatBase + 0.2);
      expect(h).toBeLessThan(flatBase + 1.5); // the berm's own height, never the runaway an ease below 0 gives
    }
    // the middle of the chord is on the x = R cos(45 deg) line, 4 m of berm clear of the bend
    expect(index.heightAt(R * Math.cos(a0) + 2.5, 0)).toBeCloseTo(flatBase, 1);
  });
});

describe('RaceTrackIndex: the apron', () => {
  const index = new RaceTrackIndex([{ i: 1, loop: rect(100, 40) }], ground);
  const top = flatBase + TABLE_H_M;

  it('slopes a table down to the terrain across the apron, as the mesh draws it', () => {
    expect(index.onTrack(50, TRACK_HALF_W_M + 1.5)).toBe(false); // the apron isn't dirt: no dirt grip or speed
    expect(index.surfaceAt(50, TRACK_HALF_W_M)).toBeCloseTo(top, 1);
    expect(index.surfaceAt(50, TRACK_HALF_W_M + TRACK_APRON_M / 2)).toBeCloseTo(flatBase + TABLE_H_M / 2, 1);
    expect(index.surfaceAt(50, TRACK_HALF_W_M + TRACK_APRON_M)).toBeCloseTo(flatBase, 6);
  });

  it('puts nothing past the apron', () => {
    expect(index.surfaceAt(50, TRACK_HALF_W_M + TRACK_APRON_M + 1)).toBeNull();
  });
});

describe('RaceTrackIndex: two stretches close together', () => {
  // a straight along z = -9, from x0 to x1, sampled every 2 m: 9 m off the loop's first side, so their aprons overlap
  const beside = (x0: number, x1: number) =>
    Array.from({ length: (x1 - x0) / 2 + 1 }, (_, k) => [x0 + 2 * k, -9]).flat();

  it('has no step between a table and a flat stretch 9 m beside it', () => {
    const index = new RaceTrackIndex([{ i: 1, loop: rect(100, 40), start: beside(30, 70) }], ground);
    expect(index.heightAt(50, 0)).toBeCloseTo(flatBase + TABLE_H_M, 1); // the table is still there
    expect(index.heightAt(50, -9)).toBeCloseTo(flatBase, 1); // and the start straight still flat
    // an apron falls about 0.53 m per m, 5 mm per cm: a switch from one stretch to the other stepped by over 1 m
    let worst = 0;
    for (let x = 40; x <= 60; x += 1) worst = Math.max(worst, worstStep(index, x, 0, x, -9));
    expect(worst).toBeLessThan(0.02);
  });

  it('has no step between a bermed corner and a flat stretch beside it', () => {
    // the corner at (100, 0) has its berm outside, towards z < 0, where the straight passes
    const index = new RaceTrackIndex([{ i: 1, loop: rect(100, 40), start: beside(84, 116) }], ground);
    let worst = 0;
    for (let x = 92; x <= 108; x += 0.5) worst = Math.max(worst, worstStep(index, x, 0, x, -9));
    expect(worst).toBeLessThan(0.02);
  });
});

describe('startSpot', () => {
  it('stands 6 m past the gate, heading down the straight', () => {
    // startLine runs east from (-20, 0); east is heading π/2, as a car with heading h points at (sin h, -cos h)
    expect(startSpot({ i: 1, loop: rect(60, 30), start: startLine })).toEqual({ x: -14, z: 0, h: Math.PI / 2 });
  });

  it('heads south down a straight that runs south', () => {
    const south = Array.from({ length: 6 }, (_, k) => [0, 2 * k]).flat();
    expect(startSpot({ i: 1, loop: [], start: south })?.h).toBeCloseTo(Math.PI);
  });

  it('stops at the end of a straight shorter than the spot', () => {
    expect(startSpot({ i: 1, loop: [], start: [0, 0, 2, 0] })).toMatchObject({ x: 2, z: 0 });
  });

  it('is null without a start straight', () => {
    expect(startSpot({ i: 1, loop: rect(60, 30) })).toBeNull();
  });
});

describe('lineArc', () => {
  const square = [0, 0, 10, 0, 10, 10, 0, 10]; // a 10 m square, as x, z pairs

  it('measures a loop back to its first point, and an open line only to its last', () => {
    expect(lineArc(square, true)).toBe(40);
    expect(lineArc(square, false)).toBe(30);
  });

  it('gives each point its distance along the line from the first', () => {
    const arc: number[] = [];
    lineArc(square, true, arc);
    expect(arc).toEqual([0, 10, 20, 30]);
  });
});
