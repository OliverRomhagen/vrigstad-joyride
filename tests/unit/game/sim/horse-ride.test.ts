import { describe, expect, it } from 'vitest';
import {
  GALLOP_HOLD_S,
  Gait,
  newRein,
  RIDE_GALLOP_MS,
  RIDE_TROT_MS,
  RIDE_WALK_MS,
  type RideWorld,
  rideHorse,
  STEP_OFF_MS,
} from '#game/sim/horse-ride';
import { Keeper, type Rideable, type RideIntent } from '#game/sim/riding';

const DT = 1 / 60;
const OPEN: RideWorld = { collide: () => false, bounds: [-1000, -1000, 1000, 1000] };

const horse = (): Rideable => ({ x: 0, z: 0, h: 0, v: 0, keeper: Keeper.PLAYER, dmg: 0 });
const keys = (ahead: number, o: Partial<RideIntent> = {}): RideIntent => ({
  ahead,
  steer: 0,
  rush: false,
  stick: false,
  ...o,
});

// rides `k` for `s` seconds with the same intent; gives its rein
function ride(k: Rideable, intent: RideIntent, s: number, world = OPEN, rein = newRein()) {
  for (let t = 0; t < s - 1e-9; t += DT) rideHorse(k, rein, intent, DT, world);
  return rein;
}

describe('riding a horse', () => {
  it('walks on W, trots with Shift, and gallops only once Shift has been held a while', () => {
    const k = horse();
    ride(k, keys(1), 3);
    expect(k.v).toBeCloseTo(RIDE_WALK_MS);
    expect(k.z).toBeLessThan(0); // h 0 faces north, along −z
    const rein = ride(k, keys(1, { rush: true }), GALLOP_HOLD_S - 0.1);
    expect(rein.gait).toBe(Gait.TROT);
    expect(k.v).toBeLessThanOrEqual(RIDE_TROT_MS);
    ride(k, keys(1, { rush: true }), 5, OPEN, rein);
    expect(rein.gait).toBe(Gait.GALLOP);
    expect(k.v).toBeCloseTo(RIDE_GALLOP_MS);
    // Shift let go: back down to a walk, and the wait for a gallop starts over
    ride(k, keys(1), 5, OPEN, rein);
    expect(k.v).toBeCloseTo(RIDE_WALK_MS);
    expect(rein.rushS).toBe(0);
  });

  it('on a touch stick, picks the gait by how far you push, with the same wait for a gallop', () => {
    const k = horse(),
      stick = (ahead: number) => keys(ahead, { stick: true });
    let rein = ride(k, stick(0.3), 3);
    expect(rein.gait).toBe(Gait.WALK);
    rein = ride(k, stick(0.7), 3, OPEN, rein);
    expect(rein.gait).toBe(Gait.TROT);
    expect(k.v).toBeCloseTo(RIDE_TROT_MS);
    rein = ride(k, stick(1), GALLOP_HOLD_S / 2, OPEN, rein);
    expect(rein.gait).toBe(Gait.TROT);
    rein = ride(k, stick(1), 5, OPEN, rein);
    expect(rein.gait).toBe(Gait.GALLOP);
    // a thumb resting just under the line keeps the gallop; well under it, it trots
    rein = ride(k, stick(0.88), 0.5, OPEN, rein);
    expect(rein.gait).toBe(Gait.GALLOP);
    rein = ride(k, stick(0.8), 0.5, OPEN, rein);
    expect(rein.gait).toBe(Gait.TROT);
  });

  it('reins in to a stand on S, and only then backs a step', () => {
    const k = horse(),
      rein = ride(k, keys(1, { rush: true }), 6);
    expect(k.v).toBeCloseTo(RIDE_GALLOP_MS);
    ride(k, keys(-1), 1, OPEN, rein);
    expect(k.v).toBeGreaterThan(0); // 12 m/s takes 2 s to rein in
    ride(k, keys(-1), 1.2, OPEN, rein);
    expect(k.v).toBe(0);
    ride(k, keys(-1), 1, OPEN, rein);
    expect(k.v).toBeLessThan(0);
    ride(k, keys(0), 2, OPEN, rein);
    expect(k.v).toBe(0);
  });

  it('turns on the spot at a stand, and wider at a gallop than at a walk', () => {
    const k = horse();
    ride(k, keys(0, { steer: 1 }), 1);
    expect(k.h).toBeGreaterThan(1); // right, towards the east
    expect(k.x).toBe(0);
    const turnIn = (intent: RideIntent) => {
      const h = horse(),
        rein = ride(h, intent, 6);
      const before = h.h;
      ride(h, { ...intent, steer: 1 }, 0.5, OPEN, rein);
      return h.h - before;
    };
    expect(turnIn(keys(1, { rush: true }))).toBeLessThan(turnIn(keys(1)));
  });

  it('stops dead running into a wall head on at a gallop, and slides on along one it meets at a slant', () => {
    // a wall along x = 5, east of the horse
    const wall: RideWorld = {
      collide: (o, r) => {
        if (o.x + r <= 5) return false;
        o.x = 5 - r;
        return true;
      },
      bounds: OPEN.bounds,
    };
    const head = horse();
    head.x = -40;
    head.h = Math.PI / 2; // east, at the wall
    ride(head, keys(1, { rush: true }), 8, wall);
    expect(head.v).toBe(0);
    const slant = horse();
    slant.x = 2;
    slant.h = Math.PI / 2 - 0.3; // north-east, glancing off it
    const rein = ride(slant, keys(1), 3, wall);
    ride(slant, keys(1), 0.5, wall, rein);
    expect(slant.v).toBeGreaterThan(0);
    expect(slant.z).toBeLessThan(0);
  });

  it('stays inside the world', () => {
    const k = horse();
    k.z = -990;
    ride(k, keys(1, { rush: true }), 10);
    expect(k.z).toBe(-1000);
  });

  it('lets you step off at a walk, but not at a trot', () => {
    expect(RIDE_WALK_MS).toBeLessThanOrEqual(STEP_OFF_MS);
    expect(RIDE_TROT_MS).toBeGreaterThan(STEP_OFF_MS);
  });
});
