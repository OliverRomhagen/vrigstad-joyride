import { describe, expect, it } from 'vitest';
import { explainSight, hearingReach, SIGHT_RAYS_KEPT, SightRays, viewshed } from '#game/sim/sense-debug';
import { fillEye, SENSES, SenseKind, SightPose } from '#game/sim/senses';

const walker = SENSES[SenseKind.PEDESTRIAN]; // 35 m by day, 1.2 rad either side
const flat = () => 0;

describe('viewshed', () => {
  it('reaches the full range where nothing blocks, and stops where something does', () => {
    const eye = fillEye({ x: 0, y: 0, z: 0, h: 0, clearM: 0 }, walker, 0, 0, 0, 0);
    const out = new Float32Array(3 * 2);
    // a wall across everything east of x 0 at half the way
    viewshed(eye, walker, 1, 3, (_ax, _ay, _az, bx) => (bx > 1 ? 0.5 : 1), flat, 1.1, out);
    const far = (i: number) => Math.hypot(out[i * 2]!, out[i * 2 + 1]!);
    expect(far(0)).toBeCloseTo(35); // the west edge of its view
    expect(far(1)).toBeCloseTo(35); // straight ahead, north
    expect(far(2)).toBeCloseTo(0.4 + (35 - 0.4) * 0.5); // the east edge: half way past its own body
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
