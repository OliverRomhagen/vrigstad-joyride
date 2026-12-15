import { describe, expect, it } from 'vitest';
import { type Car, newCar } from '#game/cars';
import { type CarMessage, ENTER_REACH_M, MAX_ADDED_CARS, SharedCars } from '#game/net/shared-cars';
import { blankSnapshot, type CarLook, type Snapshot } from '#game/net/snapshots';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const look: CarLook = { type: 'volvo', model: null, color: '#27406b' };
const parked = (x: number) => newCar('volvo', x, 0, 0, 'parked', VEHICLE_SPECS.volvo, look.color);

/** One player's client: a village of two parked cars, 10 m apart, as every client builds it. */
function client(me: string, hosting: boolean) {
  const cars: Car[] = [parked(0), parked(10)],
    sent: CarMessage[] = [],
    state = { driven: null as Car | null, lost: 0, hosting, x: 0 };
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
    hosting: () => state.hosting,
    send: m => void sent.push(m),
  });
  const getIn = (c: Car) => {
    c.mode = 'player';
    state.driven = c;
  };
  /** this player as the others get them: at x in the car they drive, or on foot */
  const snap = (x = 0): Snapshot => {
    state.x = x;
    return { ...blankSnapshot(), x, car: shared.local() };
  };
  /** what this player sent since the last call */
  const take = () => sent.splice(0);
  return { cars, state, shared, getIn, snap, take };
}

/** A host and a guest, and delivery between them: everything sent so far reaches the other side, in order. */
function pair() {
  const host = client('a', true),
    guest = client('b', false),
    link = { handingOver: false };
  const deliver = () => {
    for (let moved = true; moved; ) {
      const up = guest.take(),
        down = host.take();
      for (const m of up) host.shared.fromGuest('b', m, { x: guest.state.x, z: 0 }, link.handingOver);
      for (const m of down) guest.shared.fromHost(m);
      moved = up.length + down.length > 0;
    }
  };
  return { host, guest, deliver, link };
}

describe('SharedCars', () => {
  it("gives a guest the car they ask for, and puts it where they left it on the host's word", () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[1]);
    const asking = guest.snap(10);
    deliver();
    host.shared.show('b', asking);
    expect(host.cars[1].mode).toBe('remote');
    guest.cars[1].x = 30;
    host.shared.show('b', guest.snap(30));
    guest.state.driven = null;
    guest.cars[1].mode = 'idle';
    guest.snap(30);
    host.shared.show('b', guest.snap(30));
    deliver();
    expect(host.cars[1]).toMatchObject({ mode: 'idle', x: 30, v: 0 });
    expect(guest.state.lost).toBe(0);
  });

  it('makes a car the host has never seen, such as one a guest took from traffic, when the guest asks for it', () => {
    const { host, guest, deliver } = pair();
    const traffic = newCar('volvo', 40, 5, 1, 'ai', VEHICLE_SPECS.volvo, look.color);
    guest.cars.push(traffic);
    guest.getIn(traffic);
    guest.snap(40);
    deliver();
    expect(host.cars).toHaveLength(3);
    expect(host.cars[2]).toMatchObject({ x: 40, z: 5 });
    expect(guest.state.lost).toBe(0);
  });

  it('refuses a car that someone else has, and the guest gets out without saying where it stands', () => {
    const { host, guest, deliver } = pair();
    host.getIn(host.cars[0]);
    host.snap();
    guest.getIn(guest.cars[0]);
    guest.snap();
    deliver();
    expect(guest.state.lost).toBe(1);
    expect(host.state.driven).toBe(host.cars[0]);
    guest.snap(); // got out because the car went to another: nothing to tell of where it stands
    const told = guest.take();
    expect(told.flatMap(m => [...(m.cars ?? []), ...(m.exit?.rest ? [m.exit.rest] : [])])).toEqual([]);
  });

  it("moves no car for a snapshot that names one the host's table doesn't give its sender", () => {
    const { host } = pair();
    host.shared.show('b', { ...blankSnapshot(), x: 300, car: { id: 'p1', dmg: 0, look } });
    host.shared.show('b', { ...blankSnapshot(), x: 300, car: { id: 'b:7', dmg: 0, look } });
    expect(host.cars).toHaveLength(2);
    expect(host.cars[1]).toMatchObject({ mode: 'parked', x: 10 });
  });

  it('takes where cars stand only from a guest who just handed over hosting, not from any guest', () => {
    const { host } = pair();
    const rest = { id: 'p1', x: 200, z: 0, h: 0, dmg: 0, look, gone: true };
    host.shared.fromGuest('b', { cars: [rest] }, { x: 0, z: 0 }, false);
    expect(host.cars).toHaveLength(2);
    host.shared.fromGuest('b', { cars: [rest] }, { x: 0, z: 0 }, true);
    expect(host.cars).toHaveLength(1);
  });

  it('refuses a request from a guest it has not seen yet', () => {
    const { host } = pair();
    host.shared.fromGuest('b', { enter: { seq: 0, car: { id: 'p0', dmg: 0, look }, x: 0, z: 0, h: 0 } }, null, false);
    host.getIn(host.cars[0]);
    host.snap();
    expect(host.state.lost).toBe(0);
  });

  it('refuses a request for a car further off than a guest can reach', () => {
    const { host, guest, deliver } = pair();
    host.cars[1].x = 10 + ENTER_REACH_M + 5; // the host has the car somewhere the guest has not seen yet
    guest.getIn(guest.cars[1]);
    guest.snap(10);
    deliver();
    expect(guest.state.lost).toBe(1);
  });

  it('puts a car nobody has left anywhere back where the village started it, when the host refuses a guest it', () => {
    const { guest, deliver } = pair();
    const far = ENTER_REACH_M + 20;
    guest.cars[0].x = far; // the guest's copy is off where the host's, never moved, isn't
    guest.getIn(guest.cars[0]);
    guest.snap(far);
    deliver();
    expect(guest.state.lost).toBe(1);
    expect(guest.cars[0]).toMatchObject({ mode: 'idle', x: 0 });
  });

  it('reads a table as the answer to a request only once it names that request', () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[0]);
    guest.snap();
    const asked = guest.take();
    host.getIn(host.cars[1]); // the host's own table goes out before the guest's request reaches it
    host.snap();
    deliver();
    expect(guest.state.lost).toBe(0);
    for (const m of asked) host.shared.fromGuest('b', m, { x: 0, z: 0 }, false);
    deliver();
    expect(guest.state.lost).toBe(0);
    expect(guest.state.driven).toBe(guest.cars[0]);
  });

  it('tells a player who joins later where cars were left, and which were sold', () => {
    const { host, guest, deliver } = pair();
    host.getIn(host.cars[0]);
    host.snap();
    host.cars[0].x = 55;
    host.state.driven = null;
    host.cars[0].mode = 'idle';
    host.snap();
    host.getIn(host.cars[1]);
    host.snap();
    host.cars.splice(1, 1); // sold at Skroten while driving it
    host.state.driven = null;
    host.snap();
    host.take();
    for (const m of host.shared.welcome()) guest.shared.fromHost(m);
    deliver();
    expect(guest.cars).toHaveLength(1);
    expect(guest.cars[0].x).toBe(55);
  });

  it('leaves the car of a player who vanished where it stood, free for the next', () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[0]);
    host.shared.show('b', guest.snap(0));
    deliver();
    host.shared.show('b', { ...guest.snap(0), x: 20 });
    host.shared.remove('b');
    expect(host.cars[0]).toMatchObject({ mode: 'idle', x: 20 });
    host.getIn(host.cars[0]);
    host.snap();
    expect(host.state.lost).toBe(0);
  });

  it('leaves the car of a player who vanished where they last drove it, not where they parked it before, and tells everyone', () => {
    const { host, guest, deliver } = pair();
    const drive = (x: number) => {
      guest.getIn(guest.cars[1]);
      guest.snap(guest.cars[1].x);
      deliver();
      guest.cars[1].x = x;
      host.shared.show('b', guest.snap(x));
    };
    drive(30);
    guest.state.driven = null;
    guest.cars[1].mode = 'idle';
    host.shared.show('b', guest.snap(30));
    deliver();
    expect(host.cars[1]).toMatchObject({ mode: 'idle', x: 30 });
    drive(50);
    expect(host.cars[1]).toMatchObject({ mode: 'remote', x: 50 });
    host.take();
    host.shared.remove('b');
    expect(host.cars[1]).toMatchObject({ mode: 'idle', x: 50 });
    expect(host.take().flatMap(m => m.cars ?? [])).toMatchObject([{ id: 'p1', x: 50 }]);
  });

  it('puts a car where the host said, when the word came while a guest got in and the host refuses them', () => {
    const { host, guest, deliver } = pair();
    host.getIn(host.cars[1]);
    host.snap();
    host.cars[1].x = 60; // the host parks it far off; the guest hasn't heard yet
    host.state.driven = null;
    host.cars[1].mode = 'idle';
    host.snap();
    guest.getIn(guest.cars[1]);
    guest.snap(10);
    deliver();
    expect(guest.state.lost).toBe(1);
    expect(guest.cars[1]).toMatchObject({ mode: 'idle', x: 60 });
  });

  it('tells a player who joins later nothing of a car taken from traffic that the game took away since', () => {
    const h = client('a', true);
    const traffic = newCar('volvo', 40, 5, 1, 'ai', VEHICLE_SPECS.volvo, look.color);
    h.cars.push(traffic);
    h.getIn(traffic);
    h.snap();
    h.state.driven = null;
    traffic.mode = 'idle';
    h.snap();
    const told = () => h.shared.welcome().flatMap(m => m.cars ?? []);
    expect(told().map(r => r.id)).toEqual(['a:0']);
    h.cars.splice(h.cars.indexOf(traffic), 1); // the far-car prune
    expect(told()).toEqual([]);
  });

  it('keeps its own word when two hosts meet, and takes the other one’s for cars it had none about', () => {
    const { host, guest, deliver, link } = pair();
    guest.state.hosting = true; // b hosted alone before the two met
    for (const [c, x] of [
      [guest.cars[0], 70],
      [guest.cars[1], 80],
    ] as const) {
      guest.getIn(c);
      guest.snap();
      c.x = x;
      guest.state.driven = null;
      c.mode = 'idle';
      guest.snap();
    }
    host.getIn(host.cars[0]);
    host.snap();
    host.cars[0].x = 5;
    host.state.driven = null;
    host.cars[0].mode = 'idle';
    host.snap();
    guest.take();
    host.take();
    guest.state.hosting = false;
    link.handingOver = true;
    guest.shared.becomeGuest();
    for (const m of host.shared.welcome()) guest.shared.fromHost(m); // the session welcomes a new guest first
    deliver();
    expect(host.cars.map(c => c.x)).toEqual([5, 80]);
    expect(guest.cars.map(c => c.x)).toEqual([5, 80]);
  });

  it('makes a shared car again when the game took it away (the far-car prune) and another player drives it', () => {
    const h = client('a', true);
    const pruned = h.cars.splice(0, 1)[0];
    h.shared.fromGuest(
      'b',
      { enter: { seq: 0, car: { id: 'p0', dmg: 0, look }, x: 3, z: 0, h: 0 } },
      { x: 3, z: 0 },
      false,
    );
    h.shared.show('b', { ...blankSnapshot(), x: 3, car: { id: 'p0', dmg: 0, look } });
    expect(h.cars).toHaveLength(2);
    expect(h.cars[1]).not.toBe(pruned);
    expect(h.cars[1]).toMatchObject({ mode: 'remote', x: 3 });
  });

  it('makes at most MAX_ADDED_CARS cars for ids it has never seen, and frees the places of those the game took away', () => {
    const g = client('b', false);
    const many = Array.from({ length: MAX_ADDED_CARS + 50 }, (_, i) => ({
      id: 'x:' + i,
      x: i,
      z: 0,
      h: 0,
      dmg: 0,
      look,
      gone: false,
    }));
    g.shared.fromHost({ cars: many });
    expect(g.cars).toHaveLength(2 + MAX_ADDED_CARS);
    g.cars.splice(2, 10); // the far-car prune took ten of them
    g.shared.fromHost({ cars: [{ ...many[0], id: 'y:1' }] });
    expect(g.cars).toHaveLength(2 + MAX_ADDED_CARS - 10 + 1);
  });
});
