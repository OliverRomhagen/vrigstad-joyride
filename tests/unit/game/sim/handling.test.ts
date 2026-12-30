import { describe, expect, it } from 'vitest';
import { approach, drawnSlideShare, frontAxleAngle, limitYawRate, rearPivotShift, yawRate } from '#game/sim/handling';

describe('yawRate', () => {
  it('is the bicycle model: v / L · tan(lock)', () => {
    // at 13 m/s the lock has halved: 0.6 rad · 1 / 2
    expect(yawRate(13, 1, 2.75)).toBeCloseTo((13 / 2.75) * Math.tan(0.3), 10);
  });
  it('keeps the uncapped full lock under 3.5 g sideways (the ceiling for police cars; limitYawRate caps the player lower)', () => {
    for (const v of [20, 30, 38]) expect((v * yawRate(v, 1, 2.65)) / 9.81).toBeLessThan(3.5);
  });
  it('turns a longer car wider at the same speed and stick', () => {
    expect(Math.abs(yawRate(10, 1, 3.02))).toBeLessThan(Math.abs(yawRate(10, 1, 2.36)));
  });
  it('is zero standing still and flips with reversing', () => {
    expect(yawRate(0, 1, 2.6)).toBe(0);
    expect(yawRate(-5, 1, 2.6)).toBeCloseTo(-yawRate(5, 1, 2.6), 10);
  });
});

describe('approach', () => {
  it('covers 1 − 1/e of the gap in one time constant, whatever the step size', () => {
    let a = 0,
      b = 0;
    for (let i = 0; i < 10; i++) a = approach(a, 1, 0.2, 0.02);
    for (let i = 0; i < 4; i++) b = approach(b, 1, 0.2, 0.05);
    expect(a).toBeCloseTo(1 - Math.exp(-1), 10);
    expect(b).toBeCloseTo(a, 10);
  });
  it('jumps straight to the target with no lag', () => {
    expect(approach(0, 1, 0, 0.016)).toBe(1);
  });
});

describe('rearPivotShift', () => {
  it('keeps the rear axle where it was', () => {
    const r = 1.5, // an axle well off the middle, like the Duett's
      h0 = 0.4,
      h1 = 0.55;
    const p = rearPivotShift(h0, h1, r, { dx: 0, dz: 0 });
    // rear axle = centre − forward · r, forward = (sin h, −cos h)
    const rear0 = { x: -Math.sin(h0) * r, z: Math.cos(h0) * r };
    const rear1 = { x: p.dx - Math.sin(h1) * r, z: p.dz + Math.cos(h1) * r };
    expect(rear1.x).toBeCloseTo(rear0.x, 10);
    expect(rear1.z).toBeCloseTo(rear0.z, 10);
  });
  it('moves the centre into a right turn when facing north', () => {
    expect(rearPivotShift(0, 0.1, 1.3, { dx: 0, dz: 0 }).dx).toBeGreaterThan(0);
    expect(rearPivotShift(0.3, 0.3, 1.3, { dx: 0, dz: 0 })).toEqual({ dx: 0, dz: -0 });
  });
});

describe('limitYawRate', () => {
  it('leaves a turn alone when its sideways load is under the cap', () => {
    expect(limitYawRate(0.2, 20, 12)).toBe(0.2); // 4 m/s² at 20 m/s
  });
  it('caps the yaw so v · yaw stays at the cap at speed, on either side', () => {
    expect(limitYawRate(0.7, 45, 12)).toBeCloseTo(12 / 45, 10);
    expect(limitYawRate(-0.7, 45, 12)).toBeCloseTo(-12 / 45, 10);
  });
  it('does not cap a crawl: the cap is at least the cap value at 1 m/s', () => {
    expect(limitYawRate(1.3, 0, 12)).toBe(1.3);
  });
});

describe('drawnSlideShare', () => {
  it('counts all of a held slide from walking pace up, and none of a car shoved standing', () => {
    expect(drawnSlideShare(10, 0.05, 1)).toBe(1);
    expect(drawnSlideShare(-10, 0.05, -1)).toBe(1); // either side, backing up too
    expect(drawnSlideShare(0, 0.5, 1)).toBe(0);
    expect(drawnSlideShare(2, 0.5, 1)).toBeCloseTo(0.5, 10);
  });
  it("leaves out a gripping turn's slip, and counts a wide one with no slide held, as a flick's", () => {
    expect(drawnSlideShare(20, 0.22, 0)).toBe(0);
    expect(drawnSlideShare(20, -0.22, 0)).toBe(0);
    expect(drawnSlideShare(20, 0.5, 0)).toBe(1);
    expect(drawnSlideShare(20, -0.5, 0)).toBe(1);
  });
});

describe('frontAxleAngle', () => {
  const L = 2.8,
    r = 1.35;
  it("gripping, the rear axle rolls straight and it is the bicycle model's lock", () => {
    const h0 = 0.4,
      dh = 0.02, // a step's turn to the right
      h1 = h0 + dh,
      along = 0.25, // a step's travel of the rear axle, along the chord of its arc
      m = h0 + dh / 2,
      shift = rearPivotShift(h0, h1, r, { dx: 0, dz: 0 }),
      dx = shift.dx + Math.sin(m) * along,
      dz = shift.dz - Math.cos(m) * along;
    expect(frontAxleAngle(dx, dz, h1, dh, L, r)).toBeCloseTo(Math.atan((L * dh) / along), 3);
    expect(frontAxleAngle(dx, dz, h1, dh, L, r)).toBeGreaterThan(0); // turned the way it turns
  });
  it('in a slide to the right, the front points left of the nose, along the line it slides on', () => {
    const slip = 0.5, // the nose half a radian right of the way it goes
      vh = 1,
      h = vh + slip,
      dx = Math.sin(vh) * 0.25,
      dz = -Math.cos(vh) * 0.25;
    expect(frontAxleAngle(dx, dz, h, 0, L, r)).toBeCloseTo(-slip, 6);
  });
  it("backing up through a turn while gripping, it is the bicycle model's lock, its sign turned with the travel", () => {
    const h0 = 0.4,
      dh = -0.02,
      h1 = h0 + dh,
      along = -0.2, // backing up along the chord
      m = h0 + dh / 2,
      shift = rearPivotShift(h0, h1, r, { dx: 0, dz: 0 }),
      dx = shift.dx + Math.sin(m) * along,
      dz = shift.dz - Math.cos(m) * along;
    expect(frontAxleAngle(dx, dz, h1, dh, L, r)).toBeCloseTo(Math.atan((L * dh) / along), 3);
  });
  it("with no share of the slide, a sideways shove leaves it at the bicycle model's lock: straight, not full lock", () => {
    expect(frontAxleAngle(0.15, 0.002, 0, 0, L, r, 0)).toBeCloseTo(0, 10); // shoved east, its nose north
    expect(Math.abs(frontAxleAngle(0.15, 0.002, 0, 0, L, r))).toBeGreaterThan(1); // all of it: past any lock
  });
  it('backing up straight, it points straight', () => {
    expect(frontAxleAngle(0, 0.2, 0, 0, L, r)).toBeCloseTo(0, 10);
  });
});
