import { describe, expect, it } from 'vitest';
import { HEAD, L_FOOT, type RagdollWorld } from '#game/sim/ragdoll';
import { THROW_OFF_MS, type ThrownBike, ThrownRider, throwsRider } from '#game/thrown-rider';
import { makeRnd } from '#world/random';

// Flat ground at y = 0 and no houses.
const flat: RagdollWorld = { groundAt: () => 0, collide: () => false };
const BIKE = { twoWheel: true } as const;
// The motocross at the origin riding north (towards −z) at v m/s, on the ground.
const bike = (v: number): ThrownBike => ({ x: 0, z: 0, h: 0, v, vh: 0, air: 0, T: BIKE });

/** Steps until you are up (or a minute of game time); returns the steps taken. */
function untilUp(t: ThrownRider, p: { x: number; z: number; h: number }): number {
  let steps = 0;
  while (t.down && steps < 3600) {
    t.step(p);
    steps++;
  }
  return steps;
}

describe('throwsRider', () => {
  it('throws you off a two-wheeler in a hard crash only', () => {
    expect(throwsRider({ T: BIKE }, THROW_OFF_MS)).toBe(true);
    expect(throwsRider({ T: BIKE }, THROW_OFF_MS - 0.1)).toBe(false);
  });

  it('never throws you out of a car', () => {
    expect(throwsRider({ T: {} }, 40)).toBe(false);
  });
});

describe('ThrownRider', () => {
  it('flies you on over the bars, the way the bike rolled, and stands you up where you land', () => {
    const t = new ThrownRider(flat, makeRnd(1));
    t.throwOff(bike(20), 15);
    expect(t.down).toBe(true);
    const p = { x: 0, z: 0, h: 0 };
    const steps = untilUp(t, p);
    expect(t.down).toBe(false);
    expect(steps).toBeLessThan(3600);
    expect(p.z).toBeLessThan(-3); // north, ahead of where the bike crashed
    expect(Math.abs(p.x)).toBeLessThan(Math.abs(p.z));
  });

  it('pitches you head first over the bars, not back as a car takes a pedestrian', () => {
    const t = new ThrownRider(flat, makeRnd(1)),
      p = { x: 0, z: 0, h: 0 };
    t.throwOff(bike(20), 15);
    for (let i = 0; i < 12; i++) t.step(p);
    const drawn = t.shown(1)!;
    expect(drawn[HEAD * 3 + 2]).toBeLessThan(drawn[L_FOOT * 3 + 2]); // the head is further north than the feet
  });

  it('starts you on the saddle, above the ground', () => {
    const t = new ThrownRider(flat, makeRnd(1));
    t.throwOff(bike(20), 15);
    expect(t.shown(1)![L_FOOT * 3 + 1]).toBeGreaterThan(0.4);
  });

  it('starts you higher off a jump', () => {
    const low = new ThrownRider(flat, makeRnd(1)),
      high = new ThrownRider(flat, makeRnd(1));
    low.throwOff(bike(20), 15);
    high.throwOff({ ...bike(20), air: 2 }, 15);
    expect(high.shown(1)![L_FOOT * 3 + 1] - low.shown(1)![L_FOOT * 3 + 1]).toBeCloseTo(2);
  });

  it('throws you backwards off a bike that was reversing', () => {
    const t = new ThrownRider(flat, makeRnd(1)),
      p = { x: 0, z: 0, h: 0 };
    t.throwOff(bike(-14), 14);
    untilUp(t, p);
    expect(p.z).toBeGreaterThan(1);
  });

  it('throws you at the crash speed when the hit already took the bike to a stop', () => {
    const t = new ThrownRider(flat, makeRnd(1)),
      p = { x: 0, z: 0, h: 0 };
    t.throwOff(bike(0), 18);
    untilUp(t, p);
    expect(p.z).toBeLessThan(-3);
  });

  it('draws between the last two steps', () => {
    const t = new ThrownRider(flat, makeRnd(1));
    t.throwOff(bike(20), 15);
    t.step({ x: 0, z: 0, h: 0 });
    const before = t.shown(0)![L_FOOT * 3 + 2],
      after = t.shown(1)![L_FOOT * 3 + 2],
      half = t.shown(0.5)![L_FOOT * 3 + 2];
    expect(after).toBeLessThan(before);
    expect(half).toBeCloseTo((before + after) / 2);
  });

  it('stands you up at once when cancelled', () => {
    const t = new ThrownRider(flat, makeRnd(1));
    t.throwOff(bike(20), 15);
    t.cancel();
    expect(t.down).toBe(false);
    expect(t.shown(1)).toBeNull();
  });
});
