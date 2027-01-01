import { describe, expect, it } from 'vitest';
import {
  bumpHorse,
  GALLOP_HOLD_S,
  Gait,
  HORSE_R_M,
  newRein,
  PACE_GALLOP,
  PACE_TROT,
  RIDE_GALLOP_MS,
  RIDE_TROT_MS,
  RIDE_WALK_MS,
  type RideWorld,
  rideHorse,
  STEP_OFF_MS,
} from '#game/sim/horse-ride';
import { Keeper, type Rideable, type RideIntent } from '#game/sim/riding';

const DT = 1 / 60;
const OPEN: RideWorld = { collide: () => false, bounds: [-1000, -1000, 1000, 1000], others: [] };
const WALK_PACE = 0.3, // W alone, as the loop asks
  FULL = 1; // W with Shift, or a stick pushed all the way

const horse = (): Rideable => ({ x: 0, z: 0, h: 0, v: 0, keeper: Keeper.PLAYER, dmg: 0 });
const ask = (ahead: number, pace = WALK_PACE, steer = 0): RideIntent => ({ ahead, steer, pace });

// rides `k` for `s` seconds with the same intent; gives its rein
function ride(k: Rideable, intent: RideIntent, s: number, world = OPEN, rein = newRein()) {
  for (let t = 0; t < s - 1e-9; t += DT) rideHorse(k, rein, intent, DT, world);
  return rein;
}

// a wall along x = 5, east of the horse
const WALL: RideWorld = {
  collide: (o, r) => {
    if (o.x + r <= 5) return false;
    o.x = 5 - r;
    return true;
  },
  bounds: OPEN.bounds,
  others: [],
};

describe('riding a horse', () => {
  it('walks on W, trots with Shift, and gallops only once Shift has been held a while', () => {
    const k = horse();
    ride(k, ask(1), 3);
    expect(k.v).toBeCloseTo(RIDE_WALK_MS);
    expect(k.z).toBeLessThan(0); // h 0 faces north, along −z
    const rein = ride(k, ask(1, FULL), GALLOP_HOLD_S - 0.1);
    expect(rein.gait).toBe(Gait.TROT);
    expect(k.v).toBeLessThanOrEqual(RIDE_TROT_MS);
    ride(k, ask(1, FULL), 5, OPEN, rein);
    expect(rein.gait).toBe(Gait.GALLOP);
    expect(k.v).toBeCloseTo(RIDE_GALLOP_MS);
    // Shift let go: back down to a walk, and the wait for a gallop starts over
    ride(k, ask(1), 5, OPEN, rein);
    expect(k.v).toBeCloseTo(RIDE_WALK_MS);
    expect(rein.rushS).toBe(0);
  });

  it('picks the gait by the pace asked, with a little give at each line for the gait it has', () => {
    const k = horse();
    let rein = ride(k, ask(1, PACE_TROT - 0.1), 3);
    expect(rein.gait).toBe(Gait.WALK);
    rein = ride(k, ask(1, PACE_TROT + 0.1), 3, OPEN, rein);
    expect(rein.gait).toBe(Gait.TROT);
    expect(k.v).toBeCloseTo(RIDE_TROT_MS);
    rein = ride(k, ask(1, FULL), 5, OPEN, rein);
    expect(rein.gait).toBe(Gait.GALLOP);
    // a thumb resting just under the line keeps the gallop; well under it, it trots
    rein = ride(k, ask(1, PACE_GALLOP - 0.02), 0.5, OPEN, rein);
    expect(rein.gait).toBe(Gait.GALLOP);
    rein = ride(k, ask(1, PACE_GALLOP - 0.1), 0.5, OPEN, rein);
    expect(rein.gait).toBe(Gait.TROT);
  });

  it('keeps a gallop on a stick pushed full and well to one side, and turns with it', () => {
    // a stick pushed all the way, 60° to the right: forward 0.5, right 0.87, as the loop hands it on
    const k = horse(),
      a = Math.PI / 3,
      rein = ride(k, ask(Math.cos(a), FULL, 0), 6);
    expect(rein.gait).toBe(Gait.GALLOP);
    ride(k, ask(Math.cos(a), FULL, Math.sin(a)), 1, OPEN, rein);
    expect(rein.gait).toBe(Gait.GALLOP);
    expect(k.h).toBeGreaterThan(0.4);
  });

  it('reins in to a stand on S, and only then backs a step', () => {
    const k = horse(),
      rein = ride(k, ask(1, FULL), 8);
    expect(k.v).toBeCloseTo(RIDE_GALLOP_MS);
    ride(k, ask(-1), 1, OPEN, rein);
    expect(k.v).toBeGreaterThan(0); // 16 m/s takes about 2 s to rein in
    ride(k, ask(-1), 1.2, OPEN, rein); // at a stand from about 2.1 s, and the back waits 0.3 s more
    expect(k.v).toBe(0);
    ride(k, ask(-1), 1, OPEN, rein);
    expect(k.v).toBeLessThan(0);
    ride(k, ask(0), 2, OPEN, rein);
    expect(k.v).toBe(0);
  });

  it('turns on the spot at a stand, and wider at a gallop than at a walk', () => {
    const k = horse();
    ride(k, ask(0, WALK_PACE, 1), 1);
    expect(k.h).toBeGreaterThan(1); // right, towards the east
    expect(k.x).toBe(0);
    const turnIn = (intent: RideIntent) => {
      const h = horse(),
        rein = ride(h, intent, 8);
      const before = h.h;
      ride(h, { ...intent, steer: 1 }, 0.5, OPEN, rein);
      return h.h - before;
    };
    expect(turnIn(ask(1, FULL))).toBeLessThan(turnIn(ask(1)));
  });

  it('stops dead running into a wall head on at a gallop', () => {
    const k = horse();
    k.x = -60;
    k.h = Math.PI / 2; // east, at the wall
    ride(k, ask(1, FULL), 8, WALL);
    expect(k.v).toBe(0);
  });

  it('stops at a wall met a few degrees off square, at a walk as at a gallop, and doesn’t swing along it', () => {
    for (const pace of [WALK_PACE, FULL])
      for (const off of [-0.05, 0.03]) {
        const k = horse();
        k.x = -60;
        k.h = Math.PI / 2 + off;
        ride(k, ask(1, pace), 25, WALL);
        expect(k.v).toBeLessThan(0.1);
        expect(Math.abs(k.h - (Math.PI / 2 + off))).toBeLessThan(1e-9);
      }
  });

  it('pressed into a wall at a slant, too square to turn along it, stays put', () => {
    const k = horse();
    k.x = -20;
    k.h = Math.PI / 2 - 0.9; // north-east, 0.9 rad off square into the wall
    ride(k, ask(1), 15, WALL);
    const z = k.z;
    ride(k, ask(1), 10, WALL);
    expect(Math.abs(k.z - z)).toBeLessThan(0.01);
  });

  it('backing into a wall at a slant, turns its tail along it', () => {
    const k = horse(),
      rein = ride(k, ask(-1), 1); // backing south
    expect(k.v).toBeLessThan(0);
    k.x = 5 - HORSE_R_M - 0.001;
    k.h = Math.PI + 0.3; // facing a little west of south, so it backs north and a little east, into the wall
    ride(k, ask(-1), DT, WALL, rein);
    expect(Math.abs(k.h)).toBeCloseTo(Math.PI); // its back along the wall, northwards
    expect(k.v).toBeLessThan(0);
  });

  it('meeting a wall at a slant at a gallop, turns along it and gallops on, a little slower', () => {
    const k = horse(),
      rein = ride(k, ask(1, FULL), 8); // galloping north
    k.x = 5 - HORSE_R_M - 0.01;
    k.h = 0.2; // a little east of north, glancing into the wall
    ride(k, ask(1, FULL), DT, WALL, rein);
    expect(k.h).toBeCloseTo(0); // along it
    expect(k.v).toBeGreaterThan(RIDE_GALLOP_MS * 0.85);
    const z = k.z;
    ride(k, ask(1, FULL), 0.5, WALL, rein);
    expect(z - k.z).toBeGreaterThan(RIDE_GALLOP_MS * 0.4); // on along the wall
  });

  it('pushed back by a car met head on at a gallop, stops; met at a glance, turns along it and slows', () => {
    const k = horse();
    k.v = RIDE_GALLOP_MS; // galloping north
    bumpHorse(k, k.x, k.z - 0.3); // a car ahead pushed it 0.3 m back south
    expect(k.v).toBe(0);
    expect(k.z).toBe(0); // left where the push put it

    const g = horse();
    g.v = RIDE_GALLOP_MS;
    g.h = 0.2; // a little east of north
    bumpHorse(g, g.x + 0.1, g.z); // a car along its east side pushed it west
    expect(g.h).toBeCloseTo(0); // along the car
    expect(g.v).toBeGreaterThan(0);
    expect(g.v).toBeLessThan(RIDE_GALLOP_MS);

    const still = horse();
    bumpHorse(still, 0, -0.3); // standing, it is only pushed
    expect(still.h).toBe(0);
  });

  it('doesn’t go through another horse', () => {
    const other = { x: 0, z: -10 },
      k = horse(),
      world = { ...OPEN, others: [other] };
    ride(k, ask(1), 6, world);
    expect(Math.hypot(k.x - other.x, k.z - other.z)).toBeGreaterThanOrEqual(2 * HORSE_R_M - 1e-6);
  });

  it('stays inside the world', () => {
    const k = horse();
    k.z = -990;
    ride(k, ask(1, FULL), 10);
    expect(k.z).toBe(-1000);
  });

  it('lets you step off at a walk, but not at a trot', () => {
    expect(RIDE_WALK_MS).toBeLessThanOrEqual(STEP_OFF_MS);
    expect(RIDE_TROT_MS).toBeGreaterThan(STEP_OFF_MS);
  });
});
