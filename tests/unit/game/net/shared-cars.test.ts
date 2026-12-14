import { describe, expect, it } from 'vitest';
import { type Car, newCar } from '../../../../src/game/cars';
import { MAX_ADDED_CARS, type RestingCar, SharedCars } from '../../../../src/game/net/shared-cars';
import { blankSnapshot, type CarLook, type Snapshot } from '../../../../src/game/net/snapshots';
import { VEHICLE_SPECS } from '../../../../src/game/sim/vehicle-spec';

const look: CarLook = { type: 'volvo', model: null, color: '#27406b' };
const parked = (x: number) => newCar('volvo', x, 0, 0, 'parked', VEHICLE_SPECS.volvo, look.color);

/** One player's client: a village of two parked cars, 10 m apart, as every client builds it. */
function client(me: string) {
  const cars: Car[] = [parked(0), parked(10)],
    told: RestingCar[] = [],
    state = { driven: null as Car | null, lost: 0 };
  const shared = new SharedCars({
    me,
    cars,
    seeded: [...cars],
    driven: () => state.driven,
    look: () => look,
    addCar: (_look, x, z, h) => {
      const c = newCar('volvo', x, z, h, 'idle', VEHICLE_SPECS.volvo, look.color);
      cars.push(c);
      return c;
    },
    removeCar: c => void cars.splice(cars.indexOf(c), 1),
    placeCar: () => {},
    lostCar: () => {
      state.lost++;
      state.driven!.mode = 'idle';
      state.driven = null;
    },
    tell: list => void told.push(...list),
  });
  const getIn = (c: Car) => {
    c.mode = 'player';
    state.driven = c;
  };
  /** this player as the others get them: at x in the car they drive, or on foot */
  const snap = (now: number, x = 0): Snapshot => ({ ...blankSnapshot(), t: now, x, car: shared.local(now) });
  return { cars, told, state, shared, getIn, snap };
}

describe('SharedCars', () => {
  it('moves the same parked car on the other client, and leaves it where the driver got out', () => {
    const a = client('a'),
      b = client('b');
    a.getIn(a.cars[1]);
    b.shared.show('a', a.snap(1000, 30));
    expect(b.cars).toHaveLength(2); // no second car
    expect(b.cars[1]).toMatchObject({ mode: 'remote', x: 30 });

    a.cars[1].x = 42; // a rolls on a little after that snapshot, then gets out
    a.cars[1].mode = 'idle';
    a.state.driven = null;
    const onFoot = a.snap(1100, 42);
    b.shared.hear(a.told); // the word on where it stands arrives before the snapshot on foot is drawn
    b.shared.show('a', onFoot);
    expect(b.cars[1]).toMatchObject({ mode: 'idle', x: 42, v: 0 });
  });

  it('makes a car the other client has never seen, such as one taken from traffic', () => {
    const a = client('a'),
      b = client('b'),
      taken = newCar('volvo', 50, 0, 0, 'ai', VEHICLE_SPECS.volvo, look.color);
    a.cars.push(taken);
    a.getIn(taken);
    const s = a.snap(1000, 50);
    expect(s.car!.id).toBe('a:0');
    b.shared.show('a', s);
    b.shared.show('a', a.snap(1066, 51));
    expect(b.cars).toHaveLength(3);
    expect(b.cars[2]).toMatchObject({ mode: 'remote', x: 51 });
  });

  it('gives a car both took to the one who got in first, on both clients', () => {
    const a = client('a'),
      b = client('b');
    a.getIn(a.cars[0]);
    const fromA = a.snap(1000);
    b.getIn(b.cars[0]);
    const fromB = b.snap(1040);
    a.shared.show('b', fromB);
    b.shared.show('a', fromA);
    expect(a.state).toMatchObject({ driven: a.cars[0], lost: 0 });
    expect(a.cars[0].mode).toBe('player');
    expect(b.state).toMatchObject({ driven: null, lost: 1 });
    expect(b.cars[0].mode).toBe('remote');
    expect(b.told).toEqual([]); // b never left it anywhere
    b.snap(1100);
    expect(b.told).toEqual([]);
  });

  it('tells a player who joins later where cars were left, and which were sold', () => {
    const a = client('a');
    a.getIn(a.cars[0]);
    a.snap(1000);
    a.cars[0].x = 77;
    a.cars[0].dmg = 3;
    a.cars[0].mode = 'idle';
    a.state.driven = null;
    a.snap(2000);
    const sold = a.cars[1];
    a.getIn(sold);
    a.snap(3000);
    a.state.driven = null;
    a.cars.splice(1, 1);
    a.snap(4000);

    const late = client('late');
    late.shared.hear(a.shared.known);
    expect(late.cars).toHaveLength(1);
    expect(late.cars[0]).toMatchObject({ x: 77, dmg: 3 });
    // an older word about the car changes nothing
    late.shared.hear([{ ...a.shared.known[0], t: 1500, x: -5 }]);
    expect(late.cars[0].x).toBe(77);
  });

  it('leaves the car of a player who vanished where it stood, and remembers it for the next one to join', () => {
    const a = client('a'),
      b = client('b');
    a.getIn(a.cars[0]);
    b.shared.show('a', a.snap(1000, 20));
    b.shared.remove('a', 5000);
    expect(b.cars[0]).toMatchObject({ mode: 'idle', x: 20 });
    expect(b.shared.known).toMatchObject([{ id: 'p0', x: 20, t: 5000, gone: false }]);
  });

  it('makes a shared car again when the game took it away (the far-car prune) and another player drives it', () => {
    const a = client('a'),
      b = client('b'),
      pruned = b.cars[1];
    b.cars.splice(1, 1); // b left it far behind: the game took it away without telling the shared cars
    a.getIn(a.cars[1]);
    b.shared.show('a', a.snap(1000, 30));
    expect(b.cars).toHaveLength(2);
    expect(b.cars[1]).not.toBe(pruned);
    expect(b.cars[1]).toMatchObject({ mode: 'remote', x: 30 });
    expect(pruned.mode).toBe('parked'); // the old one is left alone
  });

  it('frees the place of a car made here once the game took it away', () => {
    const b = client('b'),
      left = (id: string): RestingCar => ({ id, t: 1000, x: 0, z: 0, h: 0, dmg: 0, look, gone: false });
    b.shared.hear(Array.from({ length: MAX_ADDED_CARS }, (_, i) => left('x:' + i)));
    b.cars.splice(2, 1); // the game took x:0 away
    b.shared.hear([left('x:later')]);
    expect(b.cars).toHaveLength(2 + MAX_ADDED_CARS);
    expect(b.cars.at(-1)).toMatchObject({ x: 0, mode: 'idle' });
  });

  it('makes at most MAX_ADDED_CARS cars for ids it has never seen, and has room again when one is sold', () => {
    const b = client('b'),
      left = (id: string, gone = false): RestingCar => ({ id, t: 1000, x: 0, z: 0, h: 0, dmg: 0, look, gone });
    b.shared.hear(Array.from({ length: MAX_ADDED_CARS + 50 }, (_, i) => left('x:' + i)));
    expect(b.cars).toHaveLength(2 + MAX_ADDED_CARS);
    b.shared.show('x', { ...blankSnapshot(), t: 1000, car: { id: 'x:new', since: 0, dmg: 0, look } });
    expect(b.cars).toHaveLength(2 + MAX_ADDED_CARS);
    b.shared.hear([{ ...left('x:0', true), t: 2000 }]);
    b.shared.hear([left('x:later')]);
    expect(b.cars).toHaveLength(2 + MAX_ADDED_CARS);
    expect(b.cars.at(-1)).toMatchObject({ x: 0, mode: 'idle' });
  });

  it('keeps no word about a car it could not make, or one made here and sold, so the list it sends stays bounded', () => {
    const b = client('b'),
      left = (id: string, t = 1000, gone = false): RestingCar => ({ id, t, x: 0, z: 0, h: 0, dmg: 0, look, gone });
    b.shared.hear(Array.from({ length: MAX_ADDED_CARS + 50 }, (_, i) => left('x:' + i)));
    b.shared.hear(Array.from({ length: 50 }, (_, i) => left('sold:' + i, 1000, true)));
    expect(b.shared.known).toHaveLength(MAX_ADDED_CARS);
    // made and sold again and again: each sale frees its place in the list as well as its car
    for (let i = 0; i < 3 * MAX_ADDED_CARS; i++) b.shared.hear([left('x:' + i, 2000, true), left('y:' + i)]);
    expect(b.shared.known.length).toBeLessThanOrEqual(2 * MAX_ADDED_CARS); // the cars made here, and the last sales
    expect(b.cars).toHaveLength(2 + MAX_ADDED_CARS);
  });

  it('keeps the sale of a car made here, so an older word about where it stood comes too late', () => {
    const b = client('b'),
      left = (t: number, gone = false): RestingCar => ({ id: 'x:1', t, x: 30, z: 0, h: 0, dmg: 0, look, gone });
    b.shared.hear([left(1000)]);
    expect(b.cars).toHaveLength(3);
    b.shared.hear([left(2000, true)]);
    b.shared.hear([left(1500)]); // a player who joins makes everyone say where cars were left, some of it old
    expect(b.cars).toHaveLength(2);
    expect(b.shared.known).toMatchObject([{ id: 'x:1', gone: true }]);
  });

  it("moves the times it keeps when the room's clock jumps, so newer words still win", () => {
    const a = client('a'),
      b = client('b');
    a.getIn(a.cars[0]);
    a.shared.local(1000);
    a.state.driven = null;
    a.cars[0].mode = 'idle';
    a.shared.local(5000); // a left it at 5000 on a's own clock
    a.shared.shift(-10_000); // a joins a room whose clock is 10 s behind a's
    b.shared.hear(a.told);
    // b moves the car later, by the room's clock: -3000 is after a's 5000 - 10 000
    a.shared.hear([{ ...a.told[0], t: -3000, x: 77 }]);
    expect(a.cars[0].x).toBe(77);
  });

  it("leaves what it heard where it is when the room's clock jumps: that was on the room's clock already", () => {
    const b = client('b'),
      left: RestingCar = { id: 'p1', t: 1000, x: 40, z: 0, h: 0, dmg: 0, look, gone: false };
    b.shared.hear([left]);
    b.shared.shift(5000);
    b.shared.hear([{ ...left, t: 2000, x: 60 }]);
    expect(b.cars[1].x).toBe(60);
  });
});
