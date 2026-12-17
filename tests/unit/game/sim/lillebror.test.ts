import { describe, expect, it } from 'vitest';
import {
  type FootInput,
  HOP,
  hop,
  type PlayerState,
  type RoofsToStandOn,
  RUN_MS,
  roofFloor,
  WALL_R_M,
  WALL_TOUCH_M,
  walk,
} from '#game/player';
import { LILLEBROR, newLillebror, paceLillebror, wallRun } from '#game/sim/lillebror';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind, type WorldBounds } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { type RoofEdge, Roofs } from '#world/roofs';
import { makeWorld, square } from '../../world/fixture';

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

  it('runs up a wall only in a burst, head-on enough, where the roof edge is between a step and a house’s eaves', () => {
    const bursting = () => ({ ...newLillebror(), burstS: 0.5 });
    expect(wallRun(bursting(), 3, 1, HOP.gravityMs2)).toBeGreaterThan(0);
    expect(wallRun(newLillebror(), 3, 1, HOP.gravityMs2)).toBe(0); // no burst
    expect(wallRun(bursting(), 3, 0.3, HOP.gravityMs2)).toBe(0); // glancing off it
    expect(wallRun(bursting(), 0.5, 1, HOP.gravityMs2)).toBe(0); // a step
    expect(wallRun(bursting(), 6.5, 1, HOP.gravityMs2)).toBe(0); // a two-storey house
    const s = bursting();
    wallRun(s, 3, 1, HOP.gravityMs2);
    expect([s.burstS, s.wallRuns]).toEqual([0, 1]); // it ends the burst
  });

  it('carries a burst at a 3 m house up its wall and onto its roof, in the game loop’s order', () => {
    // a flat-roofed house 3 m high over x and z 0..10 on flat ground; he runs west at its east wall from 14 m out
    const world = makeWorld({ b: [{ p: square(0, 0, 10), h: 3, k: BuildingKind.OTHER }] }),
      index = new BuildingIndex(world),
      roofs = new Roofs(world, new Heightfield(world), index),
      onFoot: RoofsToStandOn = {
        aboveGround: (x, z) => roofs.topAt(x, z),
        edgeNear: (x, z, reach, out) => roofs.edgeNear(x, z, reach, out),
      },
      edge: RoofEdge = { x: 0, z: 0, nx: 0, nz: 0, y: 0, d: 0 },
      s = newLillebror(),
      p: PlayerState = { x: 14, z: 5, y: 0, vy: 0, floor: 0, landedMs: 0, h: -Math.PI / 2, speed: 0, phase: 0 };
    for (let i = 0; i < 180; i++) {
      const input = { ...running(i === 0), standing: p.y === p.floor && p.vy <= 0 },
        pace = paceLillebror(s, DT, input);
      walk(p, DT, 0, 1, -Math.PI / 2, { run: true, wet: false, still: false, pace }, WORLD); // forward is west
      index.collide(p, WALL_R_M, roofs.under(p.y)); // the ground is at 0, so his feet are at p.y
      const near = input.standing && s.burstS > 0 ? roofs.edgeNear(p.x, p.z, WALL_TOUCH_M, edge) : null;
      if (near) {
        const up = wallRun(s, near.y - p.y, Math.sin(p.h) * near.nx - Math.cos(p.h) * near.nz, HOP.gravityMs2);
        if (up > 0) p.vy = up;
      }
      p.floor = Math.max(0, roofFloor(p, onFoot, DT, input.standing, true));
      hop(p, DT, false, HOP);
    }
    expect(s.wallRuns).toBe(1);
    expect(p.y).toBe(3); // on the roof
    expect(p.x).toBeLessThan(10); // over the house, not beside it
  });
});
