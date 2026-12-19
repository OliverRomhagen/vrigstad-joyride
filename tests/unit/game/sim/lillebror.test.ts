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
  wayOf,
} from '#game/player';
import { BURST_PACE_MAX, registerCharacterTunables } from '#game/sim/character-tunables';
import {
  LILLEBROR,
  type LillebrorState,
  newLillebror,
  paceLillebror,
  stepWall,
  WallRun,
  wallRun,
} from '#game/sim/lillebror';
import { Tunables } from '#game/sim/tunables';
import { BuildingIndex, ROOF_PITCH } from '#world/buildings';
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
  way: 0,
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

  it('takes a Jump press during a burst on the ground, and leaves one in the air for another power', () => {
    const s = newLillebror();
    paceLillebror(s, DT, running(true));
    const onGround = running(true),
      inAir = { ...running(true), standing: false };
    paceLillebror(s, DT, onGround);
    paceLillebror(s, DT, inAir);
    expect(s.burstS).toBeGreaterThan(0);
    expect(onGround.jump).toBe(false);
    expect(inAir.jump).toBe(true);
  });

  it('lets a second Jump in a burst hop at a run’s pace, with a rocket on his back to take off with', () => {
    const s = newLillebror();
    paceLillebror(s, DT, running(true), true);
    const again = running(true);
    // the hop ends the burst: at its pace he'd fly through a car's body
    expect(paceLillebror(s, DT, again, true)).toBe(1);
    expect(again.jump).toBe(true); // left for the hop
    expect(s.bursts).toBe(1);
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

  it('runs up any wall he meets in a burst, or just after it, head-on enough, from a step up', () => {
    const bursting = () => ({ ...newLillebror(), burstS: 0.5 }),
      up = Math.sqrt(2 * HOP.gravityMs2 * LILLEBROR.WALL_RUN_M),
      north = { nx: 0, nz: -1 }, // a wall he meets running north
      glance = Math.acos(0.3); // his way this far off straight at it
    expect(wallRun(bursting(), 3, 0, 0, north, HOP.gravityMs2)).toBeCloseTo(up, 5);
    expect(wallRun(bursting(), 20, 0, 0, north, HOP.gravityMs2)).toBeCloseTo(up, 5); // a block of flats: he tries anyway
    expect(wallRun({ ...newLillebror(), sinceBurstS: 0.1 }, 3, 0, 0, north, HOP.gravityMs2)).toBeGreaterThan(0); // just after
    expect(wallRun(newLillebror(), 3, 0, 0, north, HOP.gravityMs2)).toBe(0); // no burst
    expect(wallRun(bursting(), 3, 0, glance, north, HOP.gravityMs2)).toBe(0); // glancing along it
    expect(wallRun(bursting(), 3, 0, null, north, HOP.gravityMs2)).toBe(0); // standing still at it
    expect(wallRun(bursting(), 0.5, 0, 0, north, HOP.gravityMs2)).toBe(0); // a step
  });

  it('runs up no wall with wall-run-height tuned to 0, and keeps his burst', () => {
    const was = LILLEBROR.WALL_RUN_M,
      s = { ...newLillebror(), burstS: 0.5 };
    LILLEBROR.WALL_RUN_M = 0;
    try {
      expect(wallRun(s, 3, 0, 0, { nx: 0, nz: -1 }, HOP.gravityMs2)).toBe(0);
    } finally {
      LILLEBROR.WALL_RUN_M = was;
    }
    expect(s).toMatchObject({ wall: WallRun.NONE, burstS: 0.5, wallRuns: 0 });
  });

  // A burst at a house's east wall, from 14 m out on flat ground, played through the game loop's steps: the walk, the
  // wall push, the lab's wall run, the roof floor and the hop. Returns where he is after `steps` and his fastest fall
  // while on the wall, as the hop moves him: what he falls over a step, over its length.
  // `gabled`: its ridge runs north and south down its middle, so the east wall he runs at is an eave. By default he
  // starts 14 m out and runs west at it; `from` starts him elsewhere, and `yaw` gives the camera's yaw each step, as
  // the stick pushes him forward. Also returns the step he first touched the wall, and the step he ran up it.
  function burstAt(
    house: { side: number; h: number; gabled?: boolean },
    steps: number,
    from = { x: 14, z: 0, h: -Math.PI / 2 },
    yaw: (s: LillebrorState) => number = () => -Math.PI / 2,
  ) {
    const half = house.side / 2,
      world = makeWorld({
        bounds: [-100, -100, 100, 100],
        b: [
          {
            p: square(-house.side, -half, house.side),
            h: house.h,
            k: BuildingKind.OTHER,
            ...(house.gabled && { g: [-half, -half, -half, half, half] as [number, number, number, number, number] }),
          },
        ],
      }),
      index = new BuildingIndex(world),
      roofs = new Roofs(world, new Heightfield(world), index),
      onFoot: RoofsToStandOn = {
        aboveGround: (x, z) => roofs.topAt(x, z),
        edgeNear: (x, z, reach, out) => roofs.edgeNear(x, z, reach, out),
      },
      edge: RoofEdge = { x: 0, z: 0, nx: 0, nz: 0, y: 0, d: 0 },
      s = newLillebror(),
      p: PlayerState = { ...from, y: 0, vy: 0, floor: 0, landedMs: 0, speed: 0, phase: 0 };
    const how = { ...HOP };
    let fastestSlideMs = 0,
      touchedAt = -1,
      ranAt = -1;
    for (let i = 0; i < steps; i++) {
      const camYaw = yaw(s),
        input = { ...running(i === 0), standing: p.y === p.floor && p.vy <= 0, way: wayOf(0, 1, camYaw) },
        pace = paceLillebror(s, DT, input);
      walk(p, DT, 0, 1, camYaw, { run: true, wet: false, still: false, pace }, WORLD);
      index.collide(p, WALL_R_M, roofs.under(p.y)); // the ground is at 0, so his feet are at p.y
      const touching = roofs.edgeNear(p.x, p.z, WALL_TOUCH_M, edge);
      if (touching && touchedAt < 0) touchedAt = i;
      if (touching && input.standing) {
        const up = wallRun(s, touching.y - p.y, p.y, input.way, touching, HOP.gravityMs2);
        if (up > 0) p.vy = up;
        if (up > 0 && ranAt < 0) ranAt = i;
      }
      how.gravityMs2 = HOP.gravityMs2;
      stepWall(s, p, input.standing, !!touching, DT, how);
      p.floor = Math.max(0, roofFloor(p, onFoot, DT, input.standing, how.grabsEdges));
      const fromY = p.y;
      hop(p, DT, false, how);
      if (s.wall === WallRun.SLIDE && p.y > p.floor) fastestSlideMs = Math.min(fastestSlideMs, (p.y - fromY) / DT);
    }
    return { p, s, fastestSlideMs, touchedAt, ranAt };
  }

  it('runs past the top of a lower wall, keeping his speed, and lands out on the roof', () => {
    const { p, s } = burstAt({ side: 40, h: 3 }, 240);
    expect(s.wallRuns).toBe(1);
    expect(p.y).toBe(3); // on the roof
    expect(p.x).toBeLessThan(-8); // well in over it, not caught at its edge
  });

  it('runs past a gabled house’s eave and on up its pitch, on the roof, not pushed out of the house', () => {
    // 12 m across: the roof rises 0.7 m a metre from 3 m eaves to a 7.2 m ridge
    const { p, s } = burstAt({ side: 12, h: 3, gabled: true }, 70);
    expect(s.wallRuns).toBe(1);
    expect(p.x).toBeLessThan(-1); // in over the house
    expect(p.y).toBeGreaterThan(3); // up on its roof, or above it
  });

  it('slides back down a wall too high to run past, slowly, to the ground', () => {
    const { p, s, fastestSlideMs } = burstAt({ side: 20, h: 12 }, 300);
    expect(s.wallRuns).toBe(1);
    expect(p.y).toBe(0);
    expect(fastestSlideMs).toBeGreaterThanOrEqual(-LILLEBROR.WALL_SLIDE_MS - 1e-9);
  });

  it('holds his slide down a wall at its tunable speed, not faster after gravity’s step (#1681)', () => {
    const { s, fastestSlideMs } = burstAt({ side: 20, h: 12 }, 150); // on his way down, well above the ground
    expect(s.wall).toBe(WallRun.SLIDE);
    expect(fastestSlideMs).toBeCloseTo(-LILLEBROR.WALL_SLIDE_MS, 9);
  });

  it('runs up a wall a burst turns into in its last 0.1 s, on the step he meets it, though he still faces along it (#1680)', () => {
    // north alongside the house's east wall, just clear of it, then west into it as the burst runs out
    let turned = false;
    const { s, p, touchedAt, ranAt } = burstAt({ side: 40, h: 3 }, 120, { x: WALL_TOUCH_M + 0.25, z: 18, h: 0 }, s => {
      turned ||= s.burstS > 0 && s.burstS <= 0.1;
      return turned ? -Math.PI / 2 : 0;
    });
    expect(s.wallRuns).toBe(1);
    expect(touchedAt).toBeGreaterThan(0);
    expect(ranAt).toBe(touchedAt);
    expect(p.x).toBeLessThan(-1); // past the top, out over the roof
    expect(p.y).toBeGreaterThanOrEqual(3);
  });
});

describe('burst-pace (character-tunables.ts)', () => {
  // a pitch at the steepest a house's roof gets, rising 0.7 m a metre east from a 3 m eave at x = 0
  const pitch: RoofsToStandOn = {
    aboveGround: x => (x >= 0 ? 3 + ROOF_PITCH * x : -Infinity),
    edgeNear: () => null,
  };
  const upThePitch = (pace: number) => {
    const p: PlayerState = { x: 0, z: 0, y: 3, vy: 0, floor: 3, landedMs: 0, h: Math.PI / 2, speed: 0, phase: 0 };
    for (let i = 0; i < 20; i++) {
      p.x += RUN_MS * pace * DT;
      p.floor = Math.max(0, roofFloor(p, pitch, DT, true, true));
      if (p.y !== pitch.aboveGround(p.x, p.z)) return false;
    }
    return true;
  };

  it('tops out where a burst still walks him up the steepest pitch, which his own burst does', () => {
    const t = new Tunables();
    registerCharacterTunables(t, { conny: false, lillebror: true, cloak: false });
    const max = t.entry('item.dojorna.burst-pace')?.max ?? Infinity;
    expect(max).toBe(BURST_PACE_MAX);
    expect(LILLEBROR.BURST_K).toBeLessThanOrEqual(max);
    expect(upThePitch(max)).toBe(true);
    expect(upThePitch(4)).toBe(false); // the old range let him miss the roof and slide back to the eave
  });
});
