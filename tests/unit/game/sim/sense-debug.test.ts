import { describe, expect, it } from 'vitest';
import {
  explainSight,
  hearingReach,
  SeenCell,
  SIGHT_RAYS_KEPT,
  SightRays,
  viewCellM,
  viewCells,
  viewCellsPerRay,
} from '#game/sim/sense-debug';
import { fillEye, SENSES, SenseKind, SightPose } from '#game/sim/senses';

const walker = SENSES[SenseKind.PEDESTRIAN]; // 35 m by day, 1.2 rad either side
const flat = () => 0;

describe('viewCells', () => {
  const police = SENSES[SenseKind.POLICE]; // eyes 1.3 m up, 120 m by day, 0.9 rad either side
  const eyeAt = () => fillEye({ x: 0, y: 0, z: 0, h: 0, clearM: 0 }, police, 0, 0, 0, 0);
  /** a hedge across the whole view, `topM` high, 20 m north of the car: a line passes over it only above its top */
  const hedge =
    (topM: number) =>
    (_ax: number, ay: number, az: number, _bx: number, by: number, bz: number): boolean => {
      if (Math.min(az, bz) > -20 || Math.max(az, bz) < -20) return true;
      const t = (-20 - az) / (bz - az);
      return ay + (by - ay) * t > topM;
    };
  const day = () => 1;
  const cellAt = (out: Uint8Array, m: number) => out[Math.floor(m / viewCellM(police))]; // straight ahead: the first ray

  it('sees you plainly everywhere in the open, out to its range in this light', () => {
    const out = new Uint8Array(viewCellsPerRay(police));
    viewCells(eyeAt(), { ...police, sightHalfAngleRad: 0 }, day, 1, SightPose.STANDING, () => true, flat, out);
    expect(cellAt(out, 50)).toBe(SeenCell.PLAIN);
    expect(cellAt(out, 117)).toBe(SeenCell.PLAIN);
    viewCells(
      eyeAt(),
      { ...police, sightHalfAngleRad: 0 },
      () => 0.5,
      1,
      SightPose.STANDING,
      () => true,
      flat,
      out,
    );
    expect(cellAt(out, 117)).toBe(SeenCell.HIDDEN); // too far in half light
  });

  it('sees you along the very edges of its view, and in each cell by the light there', () => {
    const out = new Uint8Array(3 * viewCellsPerRay(police));
    viewCells(eyeAt(), police, day, 3, SightPose.STANDING, () => true, flat, out);
    expect([...out].every(c => c === SeenCell.PLAIN)).toBe(true);
    // dark beyond 50 m north: only the near range is seen there
    viewCells(
      eyeAt(),
      police,
      (_x, z) => (z > -50 ? 1 : 0),
      3,
      SightPose.STANDING,
      () => true,
      flat,
      out,
    );
    const ahead = out.subarray(viewCellsPerRay(police), 2 * viewCellsPerRay(police));
    expect(ahead[Math.floor(40 / viewCellM(police))]).toBe(SeenCell.PLAIN);
    expect(ahead[Math.floor(60 / viewCellM(police))]).toBe(SeenCell.HIDDEN);
  });

  it('cuts a short sight into finer cells', () => {
    expect(viewCellM(police)).toBe(5);
    expect(viewCellM(SENSES[SenseKind.CAT])).toBe(1);
    expect(viewCellsPerRay(SENSES[SenseKind.CAT])).toBe(SENSES[SenseKind.CAT].sightM);
  });

  it('behind a hedge, shows your head close behind it and you again further off, as the real check finds', () => {
    const out = new Uint8Array(viewCellsPerRay(police));
    // a 1.2 m hedge: just behind it the line to your chest meets it, the line to your head passes over it
    viewCells(eyeAt(), { ...police, sightHalfAngleRad: 0 }, day, 1, SightPose.STANDING, hedge(1.2), flat, out);
    expect(cellAt(out, 10)).toBe(SeenCell.PLAIN); // before the hedge
    expect(cellAt(out, 22)).toBe(SeenCell.HEAD);
    expect(cellAt(out, 100)).toBe(SeenCell.PLAIN); // far off, the line to the chest comes down past the hedge's top
    // a 1.5 m hedge: the head is seen behind it, not hidden as a single line to the far end would have it
    viewCells(eyeAt(), { ...police, sightHalfAngleRad: 0 }, day, 1, SightPose.STANDING, hedge(1.5), flat, out);
    expect(cellAt(out, 22)).toBe(SeenCell.HEAD);
  });
});

describe('hearingReach', () => {
  it('carries a noise as far as the houses on the way let it', () => {
    const out = new Float32Array(4 * 2);
    // one house north of the listener, none elsewhere
    hearingReach(0, 0, 60, 1, (_ax, _az, _bx, bz) => (bz < -10 ? 1 : 0), 4, out);
    expect(Math.hypot(out[0]!, out[1]!)).toBeCloseTo(30); // north, past the house: half
    expect(Math.hypot(out[2]!, out[3]!)).toBeCloseTo(60); // east, in the open
  });
});

describe('SightRays', () => {
  it('keeps the last SIGHT_RAYS_KEPT rays, and their age', () => {
    const rays = new SightRays();
    for (let i = 0; i < SIGHT_RAYS_KEPT + 5; i++) rays.record(i, 0, 0, i, 0, -10, i % 2 === 0, i, 0, -5);
    expect(rays.count).toBe(SIGHT_RAYS_KEPT);
    rays.nowS = 2;
    expect(rays.ageS(0)).toBe(2);
  });
});

describe('explainSight', () => {
  it('says how far, whether in view, each ray, and how much of you it sees', () => {
    const eye = fillEye({ x: 0, y: 0, z: 0, h: 0, clearM: 0 }, walker, 0, 0, 0, 0);
    let call = 0;
    const lines = explainSight(eye, walker, { x: 0, z: -20, baseY: 0, pose: SightPose.STANDING }, 1, () => call++ > 0);
    expect(lines[0]).toContain('distance 20.0 m');
    expect(lines[1]).toContain('in view');
    expect(lines).toContain('ray to 1.1 m up: blocked');
    expect(lines).toContain('ray to 1.6 m up: clear');
    expect(lines[lines.length - 1]).toContain('your head');
  });

  it('says when it is too dark to see that far', () => {
    const eye = fillEye({ x: 0, y: 0, z: 0, h: 0, clearM: 0 }, walker, 0, 0, 0, 0);
    const lines = explainSight(eye, walker, { x: 0, z: -20, baseY: 0, pose: SightPose.STANDING }, 0, () => true);
    expect(lines[1]).toContain('too far');
    expect(lines[lines.length - 1]).toBe('sees nothing of you');
  });
});
