import { describe, expect, it } from 'vitest';
import { type FootInput, type PlayerState, RUN_MS, walk } from '#game/player';
import { LILLEBROR, newLillebror, paceLillebror } from '#game/sim/lillebror';
import type { WorldBounds } from '#world/data';

const DT = 1 / 60;
const WORLD: WorldBounds = [-1100, -1100, 1500, 1250];
const running = (jump = false): FootInput => ({
  jump,
  jumpHeld: false,
  run: true,
  push: 1,
  standing: true,
  wading: false,
});

describe("EPA-lillebror's sneakers (#1538)", () => {
  it('bursts on a Jump while he runs, and takes the press so he doesn’t also hop', () => {
    const s = newLillebror(),
      input = running(true);
    expect(paceLillebror(s, DT, input)).toBe(LILLEBROR.BURST_K);
    expect(input.jump).toBe(false);
    expect(s.charges).toBe(LILLEBROR.CHARGES - 1);
  });

  it('hops as anyone does when he stands, walks, barely pushes or is in the air', () => {
    for (const input of [
      { ...running(true), run: false },
      { ...running(true), push: 0.3 },
      { ...running(true), standing: false },
      { ...running(true), wading: true },
    ]) {
      const s = newLillebror();
      expect(paceLillebror(s, DT, input)).toBe(1);
      expect(input.jump).toBe(true);
      expect(s.bursts).toBe(0);
    }
  });

  it('carries him about 19 m in a burst, three times his run', () => {
    const s = newLillebror(),
      p: PlayerState = { x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0 };
    let steps = 0;
    for (let i = 0; i === 0 || s.burstS > 0; i++, steps++) {
      const pace = paceLillebror(s, DT, running(i === 0));
      walk(p, DT, 0, 1, 0, { run: true, wet: false, still: false, pace }, WORLD);
    }
    expect(-p.z).toBeCloseTo(RUN_MS * LILLEBROR.BURST_K * LILLEBROR.BURST_S, 0); // north, 19.2 m
    expect(steps).toBe(Math.round(LILLEBROR.BURST_S / DT) + 1);
  });

  it('makes two bursts in a row, then waits for a charge to come back', () => {
    const s = newLillebror(),
      burst = () => {
        paceLillebror(s, DT, running(true));
        while (s.burstS > 0) paceLillebror(s, DT, running());
      };
    burst();
    burst();
    expect(s.bursts).toBe(2);
    expect(paceLillebror(s, DT, running(true))).toBe(1); // no charge left
    for (let t = 0; t < LILLEBROR.RECHARGE_S; t += DT) paceLillebror(s, DT, running());
    expect(paceLillebror(s, DT, running(true))).toBe(LILLEBROR.BURST_K);
  });

  it('takes every Jump during a burst, so he never hops at its pace', () => {
    const s = newLillebror();
    paceLillebror(s, DT, running(true));
    const input = running(true);
    paceLillebror(s, DT, input);
    expect(input.jump).toBe(false);
    expect(s.bursts).toBe(1);
  });

  it('refills nothing during a burst', () => {
    const s = newLillebror();
    paceLillebror(s, DT, running(true));
    const left = s.charges;
    paceLillebror(s, DT, running());
    expect(s.charges).toBe(left);
  });
});
