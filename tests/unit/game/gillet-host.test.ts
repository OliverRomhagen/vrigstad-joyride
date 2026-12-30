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
  // further off, out of sight of a jump, still near enough that his walk runs
  FAR_OFF = rangeAt(40, -40),
  apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

// Gunnar among the range's walls, as main.ts collides him: the pavilion's, with its doorway, the cottage's and the rest
function gunnar(o: Partial<GilletHostDeps> = {}) {
  const buildings = new BuildingIndex(makeWorld());
  for (const p of rangeSolids()) buildings.addSolid(p);
  const g = {
    collide: (p: { x: number; z: number }, r: number) => buildings.collide(p, r),
    you: { ...NEARBY },
    riding: false,
    isOpen: true,
    walkers: [] as GilletHostDeps['walkers'],
    cars: [] as GilletHostDeps['cars'],
    ...o,
  };
  const host = new GilletHost(g);
  buildings.addBarrier(host);
  host.update(DT); // his first step puts him where the clock says, before a test turns the hours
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
    const { g, run, o } = gunnar({ isOpen: false });
    run(60, () => o.mode === Mode.INSIDE && o.indoors >= 1);
    g.isOpen = true;
    expect(run(5, () => o.indoors < 1)).toBe(true);
    expect(o.door).toBe(1); // open before he steps out
    expect(run(60, () => o.mode === Mode.POST)).toBe(true);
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
    const { g, run, o } = gunnar();
    g.isOpen = false;
    run(6); // out of the pavilion and on his way
    expect(o.mode).toBe(Mode.WALK);
    expect(apart(o, POST)).toBeGreaterThan(2);
    g.isOpen = true;
    expect(run(30, () => o.mode === Mode.POST)).toBe(true);
    expect(apart(o, POST)).toBeLessThan(0.3);
    expect(o.indoors).toBe(0);
  });

  it('takes up his post where he stands when you stand on his spot', () => {
    const { g, run, o } = gunnar({ isOpen: false });
    run(60, () => o.indoors >= 1);
    g.you = { ...POST };
    g.isOpen = true;
    expect(run(60, () => o.mode === Mode.POST)).toBe(true);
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

  it('is in the cottage from the first step on a page that starts near him at night, not walking out', () => {
    const { host, run, o } = gunnar({ isOpen: false });
    expect(o.mode).toBe(Mode.INSIDE);
    expect(o.indoors).toBe(1);
    expect(o.door).toBe(0);
    expect(host.body).toBeNull();
    run(5);
    expect(o.mode).toBe(Mode.INSIDE);
    expect(apart(o, DOOR)).toBeLessThan(1e-9);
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

  // a Volvo-sized car at p, pointing along heading h (0 north), as the cars he stops for are
  const car = (p: { x: number; z: number }, h = 0) => ({ ...p, h, T: { lengthM: 4.8, widthM: 1.8 } });

  it('takes up his post where you stop him in his ring at opening, then steps onto his spot once you go', () => {
    const { host, g, run, o } = gunnar({ isOpen: false });
    run(60, () => o.indoors >= 1);
    const toDoorway = rangeAt(PAVILION.acrossM + PAVILION.widthM / 2, PAVILION.downM - 1.8),
      d = apart(toDoorway, POST);
    g.you = { x: POST.x + ((toDoorway.x - POST.x) / d) * 1.3, z: POST.z + ((toDoorway.z - POST.z) / d) * 1.3 };
    g.isOpen = true;
    expect(run(60, () => o.mode === Mode.POST)).toBe(true);
    expect(host.atPost).toBe(true); // E on him, and his ring
    expect(apart(o, POST)).toBeGreaterThan(1.3);
    run(10);
    expect(o.mode).toBe(Mode.POST); // not shuffling at you
    g.you = { ...NEARBY };
    run(10);
    expect(o.mode).toBe(Mode.POST);
    expect(apart(o, POST)).toBeLessThan(0.3);
  });

  it('is put in the cottage when a parked car holds him up on his way home too long, out of your sight', () => {
    const { g, run, o } = gunnar({ you: { ...FAR_OFF } });
    g.cars = [car(rangeAt(-21.4, -9), 0.3)];
    g.isOpen = false;
    expect(run(15, () => o.mode === Mode.INSIDE)).toBe(false); // held up by it,
    expect(run(30, () => o.mode === Mode.INSIDE && o.indoors >= 1)).toBe(true); // and put in, not stuck all night
    expect(apart(o, DOOR)).toBeLessThan(1e-9);
    expect(o.door).toBe(0);
  });

  it('is put at his post when a car parked on the cottage step keeps him in its doorway too long, out of your sight', () => {
    const { g, run, o } = gunnar({ isOpen: false, you: { ...FAR_OFF } });
    run(60, () => o.indoors >= 1);
    g.cars = [car(DOOR)];
    g.isOpen = true;
    expect(run(15, () => o.mode !== Mode.INSIDE)).toBe(false); // waiting in the doorway,
    expect(run(20, () => o.mode === Mode.POST)).toBe(true); // then at his post
    expect(apart(o, POST)).toBeLessThan(1e-9);
    expect(o.indoors).toBe(0);
  });

  it('is not put at his post, held in the cottage doorway, while you are in sight of the post', () => {
    const { g, run, o } = gunnar({ isOpen: false, you: { ...FAR_OFF } });
    run(60, () => o.indoors >= 1);
    g.cars = [car(DOOR)];
    // 26 m past his post, seen from the cottage door: further than 40 m from him, nearer than 40 m to the post
    const d = apart(POST, DOOR);
    g.you = { x: POST.x + ((POST.x - DOOR.x) / d) * 26, z: POST.z + ((POST.z - DOOR.z) / d) * 26 };
    expect(apart(g.you, o)).toBeGreaterThan(40);
    expect(apart(g.you, POST)).toBeLessThan(40);
    g.isOpen = true;
    expect(run(40, () => o.mode === Mode.POST)).toBe(false);
    expect(o.mode).toBe(Mode.INSIDE);
  });

  it('waits on, never jumping, while you sit nearby in the car that holds him up', () => {
    const { g, run, o } = gunnar();
    const blocker = car(rangeAt(-21.4, -9), 0.3);
    g.cars = [blocker];
    g.you = blocker;
    g.riding = true;
    g.isOpen = false;
    expect(run(60, () => o.mode === Mode.INSIDE)).toBe(false);
    expect(o.mode).toBe(Mode.WAIT);
  });

  it('waits on, held up by a car, facing along his way, not at you far off', () => {
    const { g, run, o } = gunnar();
    g.cars = [car(rangeAt(-21.4, -9), 0.3)];
    g.isOpen = false;
    expect(run(15, () => o.mode === Mode.WAIT)).toBe(true);
    run(1);
    const along = Math.atan2(DOOR.x - o.x, -(DOOR.z - o.z)),
      toYou = Math.atan2(NEARBY.x - o.x, -(NEARBY.z - o.z)),
      off = (a: number) => Math.abs(Math.atan2(Math.sin(a - o.h), Math.cos(a - o.h)));
    expect(off(along)).toBeLessThan(0.2);
    expect(off(toYou)).toBeGreaterThan(0.5);
  });

  it('turns to the cottage door a step at a time before he steps through it', () => {
    const { g, run, o } = gunnar();
    g.isOpen = false;
    run(60, () => o.mode === Mode.INSIDE);
    let h = o.h,
      most = 0;
    run(3, () => {
      most = Math.max(most, Math.abs(Math.atan2(Math.sin(o.h - h), Math.cos(o.h - h))));
      h = o.h;
      return o.indoors >= 1;
    });
    expect(most).toBeLessThanOrEqual(4 * DT + 1e-9); // his gait's turn, never a snap
    expect(o.indoors).toBe(1);
  });

  it('keeps his walk running between 150 and 160 m from you, and is put on his spot once he sleeps', () => {
    const { g, run, o } = gunnar();
    const off = (m: number) => ({ x: POST.x + m, z: POST.z });
    g.you = off(155);
    g.isOpen = false;
    run(3);
    expect(o.mode).toBe(Mode.WALK); // awake: he walks
    g.you = off(170);
    run(DT);
    expect(o.mode).toBe(Mode.INSIDE); // asleep: where the clock says
    g.isOpen = true;
    g.you = off(155);
    run(DT);
    expect(o.mode).toBe(Mode.POST); // still asleep at 155 m, so on his spot at once
    expect(apart(o, POST)).toBeLessThan(1e-9);
  });
});
