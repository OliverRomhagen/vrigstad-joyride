import { describe, expect, it } from 'vitest';
import {
  GILLET_DOORWAY,
  GILLET_HOST_R_M,
  GilletHost,
  type GilletHostDeps,
  GilletHostMode as Mode,
} from '#game/gillet-host';
import { WALL_R_M } from '#game/player';
import { arenaSite, hostSpot } from '#game/sim/gateways';
import { CLUBHOUSE, cottageStepAt, PAVILION, rangeAt, rangeLocal, rangeSolids } from '#game/sim/shooting-range';
import { BuildingIndex } from '#world/buildings';
import { makeWorld } from '../world/fixture';

const DT = 1 / 60,
  POST = hostSpot(arenaSite()),
  DOOR = GILLET_DOORWAY.out,
  // out on the grounds by the parking, near enough that his walk runs, clear of it
  NEARBY = rangeAt(10, -15),
  apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

// Gunnar among the range's walls, as main.ts collides him: the pavilion's, with its doorway, the cottage's and the rest
function gunnar(o: Partial<GilletHostDeps> = {}) {
  const buildings = new BuildingIndex(makeWorld());
  for (const p of rangeSolids()) buildings.addSolid(p);
  const g = {
    collide: (p: { x: number; z: number }, r: number) => buildings.collide(p, r),
    you: { ...NEARBY },
    inCar: false,
    isOpen: true,
    walkers: [] as GilletHostDeps['walkers'],
    cars: [] as GilletHostDeps['cars'],
    ...o,
  };
  const host = new GilletHost(g);
  buildings.addBarrier(host);
  const run = (s: number, until?: () => boolean) => {
    for (let i = 0; i < s / DT; i++) {
      host.update(DT);
      if (until?.()) return true;
    }
    return false;
  };
  return { host, g, run, o: host.host };
}

describe('Galne Gunnar going home', () => {
  it('stands at his post through the day, as the gateway', () => {
    const { host, run, o } = gunnar();
    run(30);
    expect(o.mode).toBe(Mode.POST);
    expect(host.atPost).toBe(true);
    expect(apart(o, POST)).toBeLessThan(1e-9);
  });

  it('walks home at closing, through the doorway, and goes in, the door shut behind him', () => {
    const { host, g, run, o } = gunnar();
    g.isOpen = false;
    run(DT);
    expect(host.atPost).toBe(false);
    let widest = 0; // how far off the pavilion's side wall he gets, inside it
    expect(
      run(60, () => {
        widest = Math.max(widest, rangeLocal(o.x, o.z).acrossM);
        return o.mode === Mode.INSIDE;
      }),
    ).toBe(true);
    expect(widest).toBeGreaterThan(PAVILION.acrossM + PAVILION.widthM / 2); // out through the doorway, not stuck at it
    expect(apart(o, DOOR)).toBeLessThan(0.3);
    expect(host.body).not.toBeNull(); // on the step, the door swinging open
    expect(run(5, () => o.indoors >= 1)).toBe(true);
    expect(host.body).toBeNull();
    run(1);
    expect(o.door).toBe(0);
    expect(run(600, () => o.mode !== Mode.INSIDE)).toBe(false); // all night
  });

  it('fits through the pavilion doorway with room to spare', () => {
    const doorwayM = PAVILION.doorToM - PAVILION.doorFromM;
    expect(2 * GILLET_HOST_R_M).toBeLessThan(doorwayM - 0.5);
  });

  it('comes out at opening and walks back to his post', () => {
    const { host, g, run, o } = gunnar({ isOpen: false });
    run(60, () => o.mode === Mode.INSIDE && o.indoors >= 1);
    g.isOpen = true;
    expect(run(5, () => o.indoors < 1)).toBe(true);
    expect(o.door).toBe(1); // open before he steps out
    expect(run(60, () => host.atPost)).toBe(true);
    expect(apart(o, POST)).toBeLessThan(0.3);
    run(3);
    expect(o.door).toBe(0); // shut behind him once he walked off
  });

  it('waits while you stand in the pavilion doorway, then goes on once you step away', () => {
    const { g, run, o } = gunnar();
    const doorway = rangeAt(
      PAVILION.acrossM + PAVILION.widthM / 2,
      PAVILION.downM + (PAVILION.doorFromM + PAVILION.doorToM) / 2,
    );
    g.you = { ...doorway };
    g.isOpen = false;
    expect(run(10, () => o.mode === Mode.WAIT)).toBe(true);
    let nearest = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 20 / DT; i++) {
      run(DT);
      nearest = Math.min(nearest, apart(o, g.you));
      expect(o.mode === Mode.WALK || o.mode === Mode.WAIT).toBe(true); // he never gives the trip up
    }
    expect(nearest).toBeGreaterThanOrEqual(GILLET_HOST_R_M + WALL_R_M - 1e-9); // never into you
    g.you = { ...NEARBY };
    expect(run(60, () => o.mode === Mode.INSIDE)).toBe(true);
  });

  it('turns back for his post if it opens again before he is home', () => {
    const { host, g, run, o } = gunnar();
    g.isOpen = false;
    run(6); // out of the pavilion and on his way
    expect(o.mode).toBe(Mode.WALK);
    expect(apart(o, POST)).toBeGreaterThan(2);
    g.isOpen = true;
    expect(run(30, () => host.atPost)).toBe(true);
    expect(apart(o, POST)).toBeLessThan(0.3);
    expect(o.indoors).toBe(0);
  });

  it('takes up his post where he stands when you stand on his spot', () => {
    const { host, g, run, o } = gunnar({ isOpen: false });
    run(60, () => o.indoors >= 1);
    g.you = { ...POST };
    g.isOpen = true;
    expect(run(60, () => host.atPost)).toBe(true);
    expect(apart(o, POST)).toBeLessThan(1.2);
    expect(apart(o, POST)).toBeGreaterThanOrEqual(GILLET_HOST_R_M + WALL_R_M - 1e-9);
  });

  it('is where the clock says while you are far off, as in the arena', () => {
    const far = { x: 0, z: 0 },
      { host, g, run, o } = gunnar({ you: far });
    g.isOpen = false;
    run(DT);
    expect(o.mode).toBe(Mode.INSIDE);
    expect(o.indoors).toBe(1);
    expect(o.door).toBe(0);
    expect(apart(o, DOOR)).toBeLessThan(1e-9);
    g.isOpen = true;
    run(DT);
    expect(host.atPost).toBe(true);
    expect(apart(o, POST)).toBeLessThan(1e-9);
    expect(o.h).toBe(POST.h);
  });

  it('pushes you out of him as a wall does, and only while he is out', () => {
    const { host, g, run, o } = gunnar();
    const you = { x: o.x + 0.1, z: o.z };
    expect(host.collide(you, WALL_R_M)).toBe(true);
    expect(apart(you, o)).toBeCloseTo(GILLET_HOST_R_M + WALL_R_M, 6);
    g.isOpen = false;
    run(60, () => o.indoors >= 1);
    const there = { x: o.x, z: o.z };
    expect(host.collide(there, WALL_R_M)).toBe(false);
  });

  it('stands on the cottage’s step at its door, which is level, and only there', () => {
    const ground = (x: number) => x * 0.01, // a slope
      top = ground(CLUBHOUSE.x) + CLUBHOUSE.stepM;
    expect(cottageStepAt(DOOR.x, DOOR.z, ground)).toBeCloseTo(top, 9);
    expect(cottageStepAt(NEARBY.x, NEARBY.z, ground)).toBeNull();
  });
});
