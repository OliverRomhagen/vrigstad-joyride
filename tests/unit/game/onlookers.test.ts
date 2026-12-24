import { describe, expect, it } from 'vitest';
import {
  CHASE_MOVING_MS,
  CHASE_NEAR_YOU_M,
  CHASE_SEEN_M,
  CHASE_STARE_S,
  CRASH_GAP_S,
  CRASH_SEEN_MS,
  DRIFT_SEEN_S,
  FAST_SEEN_MS,
  LOOK_EVERY_S,
  type OnlookerDeps,
  Onlookers,
} from '#game/onlookers';
import { Crowd } from '#game/pedestrians';
import type { PoliceCar } from '#game/police';

const STEP_S = 1 / 60;
const police = (x: number, z: number, o: Partial<PoliceCar> = {}): PoliceCar => ({
  x,
  z,
  h: 0,
  vh: 0,
  v: 10,
  rev: 0,
  stuck: 0,
  revSteer: 0,
  dmg: 0,
  ...o,
});

// The crowd's stare, as it decides who stares, on hand-placed people: one standing at each x along z = 0.
function village(o: Partial<Omit<OnlookerDeps, 'stare'>> = {}) {
  const people = [0, 10, 25, 60].map(x => ({ x, z: 0, down: 0, mad: 0, gawk: 0, idle: 0 }));
  const stare = Crowd.prototype.stare.bind({ npcs: people } as unknown as Crowd);
  const calls: { r: number; s: number }[] = [];
  const deps = {
    started: true,
    stars: 0,
    you: { x: 0, z: 0 },
    police: [] as PoliceCar[],
    yourCar: null,
    ...o,
  } as OnlookerDeps;
  deps.stare = (at, r, s) => {
    calls.push({ r, s });
    stare(at, r, s);
  };
  const look = new Onlookers(deps);
  const run = (secs: number) => {
    for (let t = 0; t < secs - 1e-9; t += STEP_S) look.update(STEP_S);
  };
  return { look, people, calls, deps, run };
}

describe('Onlookers', () => {
  it('stops the people near a chasing police car, and only them', () => {
    const v = village({ stars: 1, police: [police(0, 0)] });
    v.run(STEP_S);
    const staring = v.people.filter(n => n.gawk > 0).map(n => n.x);
    expect(staring).toEqual(v.people.filter(n => n.x < CHASE_SEEN_M).map(n => n.x));
    expect(staring).toEqual([0, 10]);
    expect(v.people[0]!.gawk).toBe(CHASE_STARE_S);
  });

  it('leaves the street alone with no stars, and with the police car out of the chase', () => {
    const idle = village({ stars: 0, police: [police(0, 0)] });
    idle.run(2);
    expect(idle.calls).toEqual([]);
    const wreck = village({ stars: 2, police: [police(0, 0, { dmg: 1e9 })] });
    wreck.run(2);
    expect(wreck.calls).toEqual([]);
  });

  it('leaves the street alone around a police car standing still: waiting outside a safehouse, stuck or busting you', () => {
    const v = village({ stars: 3, police: [police(0, 0, { v: CHASE_MOVING_MS / 2 })] });
    v.run(10);
    expect(v.calls).toEqual([]);
    expect(v.people.every(n => n.gawk === 0 && n.idle === 0)).toBe(true);
  });

  it('leaves the street alone around a police car far from you, whose onlookers could not see you', () => {
    const v = village({ stars: 3, you: { x: CHASE_NEAR_YOU_M + 90, z: 0 }, police: [police(0, 0)] });
    v.run(2);
    expect(v.calls).toEqual([]);
  });

  it('leaves the angry and the knocked-down alone: one is after you, the other getting up', () => {
    const v = village({ stars: 1, police: [police(0, 0)] });
    v.people[0]!.mad = 5;
    v.people[1]!.down = 1;
    v.run(STEP_S);
    expect(v.calls.length).toBe(1);
    expect(v.people[0]!.gawk).toBe(0);
    expect(v.people[1]!.gawk).toBe(0);
  });

  it('keeps a longer stare running: a short look does not cut it short', () => {
    const v = village();
    v.people[0]!.gawk = 5; // cash rain's
    v.look.crashed({ x: 0, z: 0 }, 20);
    expect(v.people[0]!.gawk).toBe(5);
    expect(v.people[1]!.gawk).toBeGreaterThan(0);
  });

  it('draws a look from a chase at most once every LOOK_EVERY_S', () => {
    const v = village({ stars: 3, police: [police(0, 0)] });
    v.run(2);
    expect(v.calls.length).toBe(Math.ceil(2 / LOOK_EVERY_S));
  });

  it('watches nothing before Start', () => {
    const v = village({ started: false, stars: 3, police: [police(0, 0)], yourCar: { x: 0, z: 0, v: 40, drift: 1 } });
    v.run(2);
    v.look.crashed({ x: 0, z: 0 }, 30);
    expect(v.calls).toEqual([]);
  });

  it('looks at a held drift, not a flick of the tail', () => {
    const car = { x: 0, z: 0, v: 12, drift: 1 };
    const v = village({ yourCar: car });
    v.run(DRIFT_SEEN_S / 2);
    car.drift = 0;
    v.run(STEP_S);
    car.drift = -1;
    v.run(DRIFT_SEEN_S / 2);
    expect(v.calls).toEqual([]);
    v.run(DRIFT_SEEN_S);
    expect(v.calls.length).toBe(1);
  });

  it('looks at a car flying past, not one driving through', () => {
    const car = { x: 0, z: 0, v: FAST_SEEN_MS - 1, drift: 0 };
    const v = village({ yourCar: car });
    v.run(1);
    expect(v.calls).toEqual([]);
    car.v = -FAST_SEEN_MS; // backwards counts too
    v.run(STEP_S);
    expect(v.calls.length).toBe(1);
  });

  it('turns heads once per hard crash, not for a scrape or the scraping along after it', () => {
    const v = village();
    v.look.crashed({ x: 0, z: 0 }, CRASH_SEEN_MS - 1);
    expect(v.calls).toEqual([]);
    v.look.crashed({ x: 0, z: 0 }, CRASH_SEEN_MS);
    v.run(CRASH_GAP_S / 2);
    v.look.crashed({ x: 0, z: 0 }, 20);
    expect(v.calls.length).toBe(1);
    expect(v.people.filter(n => n.gawk > 0).map(n => n.x)).toEqual([0, 10, 25]);
    v.run(CRASH_GAP_S);
    v.look.crashed({ x: 0, z: 0 }, 20);
    expect(v.calls.length).toBe(2);
  });
});
