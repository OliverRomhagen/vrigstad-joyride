import { describe, expect, it } from 'vitest';
import { type Car, newCar } from '#game/cars';
import { tooBig } from '#game/net/relay-protocol';
import { type CarMessage, ENTER_REACH_M, MAX_ADDED_CARS, SharedCars, sentCarMessage } from '#game/net/shared-cars';
import { blankSnapshot, type CarLook, type Snapshot, sentDmg } from '#game/net/snapshots';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const look: CarLook = { type: 'volvo', model: null, color: '#27406b' };
const parked = (x: number) => newCar('volvo', x, 0, 0, 'parked', VEHICLE_SPECS.volvo, look.color);

/**
 * One player's client: a village of two parked cars, 10 m apart, as every client builds it. `beforeJoining` runs
 * between building the village and joining the room.
 */
function client(me: string, hosting: boolean, beforeJoining: (cars: Car[]) => void = () => {}) {
  const cars: Car[] = [parked(0), parked(10)],
    sent: CarMessage[] = [],
    state = {
      driven: null as Car | null,
      lost: 0,
      hosting,
      x: 0,
      replacements: new Map<Car, Car>(),
      canSell: true,
      replaceable: new Set<Car>(), // made as one whose sale or the prune parks a new one
    };
  const seededAt = cars.map(c => ({ x: c.x, z: c.z, h: c.h, dmg: c.dmg }));
  beforeJoining(cars);
  const shared = new SharedCars({
    me,
    cars,
    seeded: [...cars],
    seededAt,
    replacementOf: c => state.replacements.get(c) ?? null,
    canSell: () => state.canSell,
    driven: () => state.driven,
    look: c => ({ ...look, type: c.type }),
    modelOf: () => null,
    replaces: c => !c.saleKr, // as the game has it: a car on Skroten's lot parks no new one when sold
    addCar: (l, x, z, h, replaceable) => {
      const c = newCar(l.type, x, z, h, 'idle', VEHICLE_SPECS[l.type], l.color);
      cars.push(c);
      if (replaceable) state.replaceable.add(c);
      return c;
    },
    setReplaceable: (c, replaceable) => void (replaceable ? state.replaceable.add(c) : state.replaceable.delete(c)),
    removeCar: c => void cars.splice(cars.indexOf(c), 1),
    rebuilt: () => {},
    placeCar: () => {},
    placeAfterSteps: () => {},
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
  /** gets out of the car they drive, where it stands */
  const getOut = () => {
    state.driven!.mode = 'idle';
    state.driven = null;
  };
  return { cars, state, shared, getIn, getOut, snap, take };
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
  /** the guest gets into car `i` where it stands and out again: the host has settled a request of theirs since */
  const settleOne = (i: number) => {
    guest.getIn(guest.cars[i]);
    guest.snap(guest.cars[i].x);
    deliver();
    guest.getOut();
    guest.snap(guest.cars[i].x);
    deliver();
  };
  return { host, guest, deliver, link, settleOne };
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

  it("gives another player's car the slip its snapshot shows, so it is drawn sliding, and none once they let go of it", () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[1]);
    host.shared.show('b', guest.snap(10));
    deliver();
    // the nose half a radian off the way it goes: slip is h - vh, as drive() and the Rapier car keep it
    host.shared.show('b', { ...guest.snap(10), h: 0.2, vh: 0.7, v: 12 });
    expect(host.cars[1].slip).toBeCloseTo(-0.5, 10);
    host.shared.show('b', { ...guest.snap(10), h: 3.1, vh: -3.1, v: 12 }); // either side of the turn's seam
    expect(host.cars[1].slip).toBeCloseTo(6.2 - 2 * Math.PI, 10);
    guest.getOut();
    host.shared.show('b', guest.snap(10));
    expect(host.cars[1]).toMatchObject({ mode: 'idle', slip: 0 });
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

  it('takes where a guest who just came in left cars only for cars it has never seen, and from no other guest', () => {
    const { host } = pair();
    const theirs = { id: 'b:0', x: 40, z: 0, h: 0, dmg: 0, look, gone: false };
    host.shared.fromGuest('b', { cars: [theirs] }, { x: 0, z: 0 }, false);
    expect(host.cars).toHaveLength(2);
    // the village's own cars have ids anyone can guess: a peer saying it just came in can't sell or move them
    const sold = { ...theirs, id: 'p1', gone: true },
      moved = { ...theirs, id: 'p0', x: 300 };
    host.shared.fromGuest('b', { cars: [sold, moved, theirs] }, { x: 0, z: 0 }, true);
    expect(host.cars.map(c => c.x)).toEqual([0, 10, 40]);
  });

  it('holds a request from a guest it has no snapshot of yet, and settles it when one comes', () => {
    const { host } = pair();
    host.shared.fromGuest('b', { enter: { seq: 0, car: { id: 'p0', dmg: 0, look }, x: 0, z: 0, h: 0 } }, null, false);
    expect(host.take()).toEqual([]);
    host.shared.seen('b', { x: 0, z: 0 }, false);
    expect(host.take()).toMatchObject([{ drivers: { table: [['p0', 'b']], settled: [['b', 0]] } }]);
  });

  it('waits for a fresh snapshot before dropping where a guest says they left a car, after snapshots were lost', () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[1]);
    host.shared.show('b', guest.snap(10));
    deliver();
    guest.cars[1].x = 10 + ENTER_REACH_M + 20; // driven on while every snapshot was lost
    guest.getOut();
    guest.snap(guest.cars[1].x);
    for (const m of guest.take()) host.shared.fromGuest('b', m, { x: 10, z: 0 }, false);
    expect(host.cars[1].x).toBe(10);
    host.shared.seen('b', { x: guest.cars[1].x, z: 0 }, false); // the next snapshot, on foot beside the car
    expect(host.cars[1].x).toBe(guest.cars[1].x);
  });

  it('gives a guest the car they first ask for, wherever the host has it, and checks later requests against it', () => {
    const { guest, deliver } = pair();
    const far = 10 + ENTER_REACH_M + 5;
    guest.cars[1].x = far; // driven there alone, before joining
    guest.getIn(guest.cars[1]);
    guest.snap(far);
    deliver();
    expect(guest.state.lost).toBe(0);
    guest.getOut();
    guest.snap(far);
    deliver();
    guest.cars[0].x = far; // the guest's copy of the other car is off where the host's isn't
    guest.getIn(guest.cars[0]);
    guest.snap(far);
    deliver();
    expect(guest.state.lost).toBe(1);
  });

  it('refuses a request for a car further off than a guest can reach', () => {
    const { host, guest, deliver, settleOne } = pair();
    settleOne(0);
    host.cars[1].x = 10 + ENTER_REACH_M + 5; // the host has the car somewhere the guest has not seen yet
    guest.getIn(guest.cars[1]);
    guest.snap(10);
    deliver();
    expect(guest.state.lost).toBe(1);
  });

  it('puts a car nobody has left anywhere back where the village started it, when the host refuses a guest it', () => {
    const { guest, deliver, settleOne } = pair();
    settleOne(1);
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

  it('still tells the room of a sale when a rider names the sold car before the next snapshot', () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[1]);
    guest.snap();
    deliver();
    const sold = host.cars[1];
    guest.cars.splice(1, 1); // sold at Skroten while driving it
    expect(guest.shared.carWithId('p1')).toBeNull(); // a rider on its roof, drawn this frame
    guest.state.driven = null;
    guest.snap();
    deliver();
    expect(host.cars).toHaveLength(1); // the host heard of the sale
    expect(host.cars).not.toContain(sold);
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

  it('takes where the village started a car from when it was built, not from when the room was joined', () => {
    const g = client('b', false, cars => {
      cars[0].x = 7; // pushed by traffic before the connector was ready
    });
    g.cars[0].x = ENTER_REACH_M + 20;
    g.getIn(g.cars[0]);
    g.snap();
    g.shared.fromHost({ drivers: { table: [], settled: [['b', 0]] } });
    expect(g.state.lost).toBe(1);
    expect(g.cars[0].x).toBe(0);
  });

  it('puts a car where the host said, when the word came while a guest got in and the host refuses them', () => {
    const { host, guest, deliver, settleOne } = pair();
    settleOne(0);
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

  it('takes the host’s word for the village’s cars when a player who hosted alone comes in, and theirs for cars only they had', () => {
    const { host, guest, deliver, link } = pair();
    guest.state.hosting = true; // b hosted alone before the two met
    const traffic = newCar('volvo', 30, 0, 0, 'ai', VEHICLE_SPECS.volvo, look.color);
    guest.cars.push(traffic);
    for (const [c, x] of [
      [guest.cars[0], 70],
      [guest.cars[1], 80],
      [traffic, 40],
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
    expect(host.cars.map(c => c.x)).toEqual([5, 10, 40]);
    expect(guest.cars.map(c => c.x)).toEqual([5, 10, 40]);
  });

  it('keeps the sale of a car taken from traffic for a player who joins later', () => {
    const h = client('a', true);
    const traffic = newCar('volvo', 40, 5, 1, 'ai', VEHICLE_SPECS.volvo, look.color);
    h.cars.push(traffic);
    h.getIn(traffic);
    h.snap();
    h.cars.splice(h.cars.indexOf(traffic), 1); // sold at Skroten while driving it
    h.state.driven = null;
    h.snap();
    expect(h.shared.welcome().flatMap(m => m.cars ?? [])).toMatchObject([{ id: 'a:0', gone: true }]);
  });

  it('gives everyone the car the village parked in place of one sold, whoever sold it', () => {
    const { host, guest, deliver } = pair();
    const sell = (c: typeof host, i: number, x: number) => {
      const sold = c.cars[i];
      c.getIn(sold);
      c.snap(sold.x);
      deliver();
      c.cars.splice(c.cars.indexOf(sold), 1);
      c.state.replacements.set(sold, parked(x));
      c.cars.push(c.state.replacements.get(sold)!);
      c.state.driven = null;
      c.snap(sold.x);
      deliver();
    };
    sell(host, 1, 300);
    expect(guest.cars.map(c => c.x)).toEqual([0, 300]);
    sell(guest, 0, 400);
    expect(host.cars.map(c => c.x).sort()).toEqual([300, 400]);
    expect(guest.cars.map(c => c.x).sort()).toEqual([300, 400]);
  });

  it('makes the car parked in place of one sold a village car on every screen, so selling it parks one in turn', () => {
    const { host, guest, deliver } = pair();
    const sold = guest.cars[1];
    guest.getIn(sold);
    guest.snap(10);
    deliver();
    guest.cars.splice(guest.cars.indexOf(sold), 1);
    const standIn = parked(300);
    guest.state.replacements.set(sold, standIn);
    guest.cars.push(standIn);
    guest.state.driven = null;
    guest.snap(10);
    deliver();
    const onHost = host.cars.find(c => c.x === 300)!;
    expect(host.state.replaceable.has(onHost)).toBe(true);
    expect(host.shared.isVillageCar(onHost)).toBe(true); // the prune spares it in a room
    expect(guest.shared.isVillageCar(standIn)).toBe(true);
    // a player who joins later hears it is one
    const late = client('c', false);
    for (const m of host.shared.welcome()) late.shared.fromHost(m);
    expect(late.state.replaceable.has(late.cars.find(c => c.x === 300)!)).toBe(true);
    // the seller's own, made again in the model the host drives it in, stays replaceable
    host.getIn(onHost);
    host.snap(300);
    for (const m of host.take()) guest.shared.fromHost(m);
    const s = host.snap(302);
    guest.shared.show('a', { ...s, car: s.car && { ...s.car, look: { ...s.car.look, type: 'saab' } } });
    const remade = guest.cars.find(c => c.x === 302)!;
    expect(remade).toMatchObject({ type: 'saab' });
    expect(guest.state.replaceable.has(remade)).toBe(true);
  });

  it('makes no stand-in from the word of a guest who says they just came in', () => {
    const { host } = pair();
    const r = { id: 'b:9', x: 50, z: 0, h: 0, dmg: 0, look, gone: false, standIn: true as const };
    host.shared.fromGuest('b', { cars: [r] }, null, true);
    const made = host.cars.find(c => c.x === 50)!;
    expect(made).toBeDefined(); // taken, as a car the host has never seen
    expect(host.state.replaceable.has(made)).toBe(false);
    expect(host.shared.isVillageCar(made)).toBe(false); // the prune may take it, which frees its place
    const { standIn: _, ...plain } = r;
    expect(host.take().flatMap(m => m.cars ?? [])).toEqual([plain]); // told on without the flag
  });

  it('takes no stand-in for a car whose sale parks none, such as one taken from traffic', () => {
    const { host, guest, deliver } = pair();
    const traffic = newCar('volvo', 40, 5, 1, 'ai', VEHICLE_SPECS.volvo, look.color);
    guest.cars.push(traffic);
    guest.getIn(traffic);
    guest.snap(40);
    deliver();
    guest.cars.splice(guest.cars.indexOf(traffic), 1); // sold
    guest.state.replacements.set(traffic, parked(300)); // a cheat's stand-in
    guest.cars.push(guest.state.replacements.get(traffic)!);
    guest.state.driven = null;
    guest.snap(40);
    deliver();
    expect(host.cars.map(c => c.x)).toEqual([0, 10]); // sold, and nothing parked in its place
  });

  it('keeps the car parked in place of one a guest sold out of the village until the host takes it as a stand-in', () => {
    const { host, guest, deliver } = pair();
    const traffic = newCar('volvo', 40, 5, 1, 'ai', VEHICLE_SPECS.volvo, look.color);
    guest.cars.push(traffic);
    guest.getIn(traffic);
    guest.snap(40);
    deliver();
    guest.cars.splice(guest.cars.indexOf(traffic), 1); // sold
    const standIn = parked(300); // the guest's game parked one, made replaceable, which the host's game doesn't
    guest.state.replacements.set(traffic, standIn);
    guest.state.replaceable.add(standIn);
    guest.cars.push(standIn);
    guest.state.driven = null;
    guest.snap(40);
    deliver();
    expect(host.cars.map(c => c.x)).toEqual([0, 10]); // the host refused it
    expect(guest.state.replaceable.has(standIn)).toBe(false); // its sale parks none
    expect(guest.shared.isVillageCar(standIn)).toBe(false); // the prune may take it
  });

  it('turns its stand-ins into plain cars when it comes into another’s room, as the host takes them', () => {
    const { host, guest, deliver, link } = pair();
    guest.state.hosting = true; // b hosted alone before the two met
    const sold = guest.cars[1];
    guest.getIn(sold);
    guest.snap(10);
    guest.cars.splice(guest.cars.indexOf(sold), 1);
    const standIn = parked(300);
    guest.state.replacements.set(sold, standIn);
    guest.state.replaceable.add(standIn);
    guest.cars.push(standIn);
    guest.state.driven = null;
    guest.snap(10);
    expect(guest.shared.isVillageCar(standIn)).toBe(true);
    guest.take();
    host.take();
    guest.state.hosting = false;
    link.handingOver = true;
    guest.shared.becomeGuest();
    for (const m of host.shared.welcome()) guest.shared.fromHost(m);
    deliver();
    const onHost = host.cars.find(c => c.x === 300)!;
    expect(host.state.replaceable.has(onHost)).toBe(false);
    expect(guest.state.replaceable.has(standIn)).toBe(false);
    expect(guest.shared.isVillageCar(standIn)).toBe(false);
  });

  it('makes a stand-in whose sale the host refused again as one, from a word it had but no car', () => {
    const g = client('b', false);
    const word = { id: 'a:3', x: 50, z: 0, h: 0, dmg: 0, look, gone: false, standIn: true as const };
    g.shared.fromHost({ cars: [word] });
    g.shared.fromHost({ cars: [{ ...word, gone: true }] }); // sold: the car goes, its word stays
    expect(g.cars.some(c => c.x === 50)).toBe(false);
    g.shared.fromHost({ cars: [word] }); // the host refused the sale: it stands again
    const again = g.cars.find(c => c.x === 50)!;
    expect(g.state.replaceable.has(again)).toBe(true);
    expect(g.shared.isVillageCar(again)).toBe(true);
  });

  it('makes a car it already has replaceable when the host says it stands in for one sold', () => {
    const g = client('b', false);
    const word = { id: 'a:3', x: 50, z: 0, h: 0, dmg: 0, look, gone: false };
    g.shared.fromHost({ cars: [word] });
    const made = g.cars.find(c => c.x === 50)!;
    expect(g.state.replaceable.has(made)).toBe(false);
    g.shared.fromHost({ cars: [{ ...word, standIn: true }] });
    expect(g.state.replaceable.has(made)).toBe(true);
    expect(g.shared.isVillageCar(made)).toBe(true);
  });

  it('takes no guest’s word that a car they left is a stand-in', () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[1]);
    guest.snap(10);
    deliver();
    guest.getOut();
    guest.snap(10);
    for (const m of guest.take()) {
      const rest = m.exit?.rest;
      host.shared.fromGuest(
        'b',
        rest ? { exit: { ...m.exit!, rest: { ...rest, standIn: true } } } : m,
        { x: 10, z: 0 },
        false,
      );
    }
    const told = host.take().flatMap(m => m.cars ?? []);
    expect(told.length).toBeGreaterThan(0);
    expect(told.every(r => r.standIn === undefined)).toBe(true);
  });

  it('refuses a car the host sold, to a guest who got into it before they heard, and keeps it sold', () => {
    const { host, guest, deliver, settleOne } = pair();
    settleOne(0);
    host.getIn(host.cars[1]);
    host.snap(10);
    host.cars.splice(1, 1); // sold
    host.state.driven = null;
    host.snap(10);
    guest.getIn(guest.cars[1]); // before the sale reached them
    guest.snap(10);
    deliver();
    expect(guest.state.lost).toBe(1);
    expect(host.cars).toHaveLength(1);
    expect(guest.cars).toHaveLength(1);
  });

  it('tells nobody where a car someone drives now was parked before, when a player joins', () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[1]);
    host.shared.show('b', guest.snap(10));
    deliver();
    guest.cars[1].x = 30;
    guest.getOut();
    host.shared.show('b', guest.snap(30));
    deliver();
    guest.getIn(guest.cars[1]);
    host.shared.show('b', guest.snap(30));
    deliver();
    expect(host.shared.welcome().flatMap(m => m.cars ?? [])).toEqual([]);
  });

  it('takes a sale only where a car can be sold, and no car parked in its place otherwise', () => {
    const { host, guest, deliver } = pair();
    host.state.canSell = false; // not at Skroten
    guest.getIn(guest.cars[0]);
    guest.snap(0);
    deliver();
    const sold = guest.cars[0];
    guest.cars.splice(0, 1);
    guest.state.replacements.set(sold, parked(300));
    guest.cars.push(guest.state.replacements.get(sold)!);
    guest.state.driven = null;
    guest.snap(0);
    deliver();
    expect(host.cars.map(c => c.x)).toEqual([0, 10]);
    expect(guest.cars.map(c => c.x).sort()).toEqual([0, 10, 300]); // theirs back, where the host has it
  });

  it("checks a guest's first request against the car as drawn here when it has a word about that car", () => {
    const { host, guest, deliver } = pair();
    host.getIn(host.cars[1]);
    host.snap(10);
    host.cars[1].x = 10 + ENTER_REACH_M + 20; // parked far off; the guest hasn't heard yet
    host.state.driven = null;
    host.cars[1].mode = 'idle';
    host.snap();
    host.take();
    guest.getIn(guest.cars[1]);
    guest.snap(10);
    deliver();
    expect(guest.state.lost).toBe(1);
  });

  it('retries a waiting exit only on a snapshot newer than the one it was checked against', () => {
    const { host, guest, deliver } = pair();
    guest.getIn(guest.cars[1]);
    host.shared.show('b', guest.snap(10));
    deliver();
    const far = 10 + ENTER_REACH_M + 20;
    guest.cars[1].x = far;
    guest.getOut();
    guest.snap(far);
    guest.getIn(guest.cars[0]); // straight into the other car, before a snapshot reaches the host
    guest.snap(0);
    for (const m of guest.take()) host.shared.fromGuest('b', m, { x: 10, z: 0 }, false);
    expect(host.cars[1].x).toBe(10);
    host.shared.seen('b', { x: far, z: 0 }, false);
    expect(host.cars[1].x).toBe(far);
  });

  it('sends where cars stand in pieces any data channel carries', () => {
    const h = client('a', true);
    const many = Array.from({ length: 450 }, (_, i) => ({
      id: 'x'.repeat(70) + i,
      x: i,
      z: 0,
      h: 0,
      dmg: 0,
      look,
      gone: false,
    }));
    h.state.hosting = false;
    h.shared.fromHost({ cars: many });
    h.state.hosting = true;
    const pieces = h.shared.welcome().filter(m => m.cars);
    expect(pieces.flatMap(m => m.cars ?? [])).toHaveLength(MAX_ADDED_CARS);
    for (const m of pieces) {
      expect(JSON.stringify(m).length).toBeLessThan(16_384);
      // with the longest host id a session takes, the relay passes it on
      expect(tooBig(JSON.stringify({ ...m, host: 'x'.repeat(79) }))).toBe(false);
    }
    expect(pieces.length).toBeGreaterThan(1);
  });

  it('keeps a car that passed from one guest to another with the new driver, whatever order their snapshots come in', () => {
    // #1398: a late snapshot from the guest who let a car go mustn't put it back where it was left, under the new driver
    const host = client('a', true),
      b = client('b', false),
      c = client('c', false);
    const deliver = () => {
      for (let moved = true; moved; ) {
        const fromB = b.take(),
          fromC = c.take(),
          down = host.take();
        for (const m of fromB) host.shared.fromGuest('b', m, { x: b.state.x, z: 0 }, false);
        for (const m of fromC) host.shared.fromGuest('c', m, { x: c.state.x, z: 0 }, false);
        for (const m of down) {
          b.shared.fromHost(m);
          c.shared.fromHost(m);
        }
        moved = fromB.length + fromC.length + down.length > 0;
      }
    };
    b.getIn(b.cars[0]);
    host.shared.show('b', b.snap(0));
    deliver();
    host.shared.show('b', b.snap(0));
    expect(host.cars[0].mode).toBe('remote');
    b.getOut();
    const late = b.snap(0); // on foot now: the host draws it only after C's next snapshot
    deliver();
    c.getIn(c.cars[0]);
    host.shared.show('c', c.snap(0));
    deliver();
    // the frame where it flickered: C's snapshot in the car first, then one of B's that names no car
    c.cars[0].x = 7;
    host.shared.show('c', c.snap(7));
    host.shared.show('b', late);
    expect(host.cars[0]).toMatchObject({ mode: 'remote', x: 7 });
  });

  it('shows a car in the model the room has it in, under the same id, where it stands (#1400)', () => {
    // as ?vehicle= does to the car by Torget: the guest's car 1 is a Saab, the host's a Volvo
    const host = client('a', true),
      guest = client('b', false, cars => {
        cars[1] = newCar('saab', 10, 0, 0, 'parked', VEHICLE_SPECS.saab, look.color);
      });
    const saab = guest.cars[1];
    host.getIn(host.cars[1]);
    host.snap(10);
    for (const m of host.take()) guest.shared.fromHost(m);
    guest.shared.show('a', host.snap(12));
    const now = guest.cars.find(c => c.x === 12);
    expect(now).toMatchObject({ type: 'volvo', mode: 'remote' });
    expect(guest.cars).not.toContain(saab);
    expect(guest.cars).toHaveLength(2);
  });

  it('keeps a village car made again in the room’s model replaceable, as the car it stands in for was', () => {
    const host = client('a', true),
      guest = client('b', false, cars => {
        cars[1] = newCar('saab', 10, 0, 0, 'parked', VEHICLE_SPECS.saab, look.color);
      });
    host.getIn(host.cars[1]);
    host.snap(10);
    for (const m of host.take()) guest.shared.fromHost(m);
    guest.shared.show('a', host.snap(12));
    const now = guest.cars.find(c => c.x === 12)!;
    expect(guest.state.replaceable.has(now)).toBe(true);
  });

  it('keeps a car from Skroten’s lot made again in the room’s model from parking a new one when sold', () => {
    const onLot = (cars: Car[]) => {
      cars[1].saleKr = 5000;
    };
    const host = client('a', true, onLot),
      guest = client('b', false, cars => {
        cars[1] = newCar('saab', 10, 0, 0, 'parked', VEHICLE_SPECS.saab, look.color);
        onLot(cars);
      });
    host.getIn(host.cars[1]);
    host.snap(10);
    for (const m of host.take()) guest.shared.fromHost(m);
    guest.shared.show('a', host.snap(12));
    const now = guest.cars.find(c => c.x === 12)!;
    expect(now.type).toBe('volvo');
    expect(guest.state.replaceable.has(now)).toBe(false);
  });

  it("tries a model this build can't make once, not at every snapshot", () => {
    const host = client('a', true),
      guest = client('b', false);
    host.getIn(host.cars[1]);
    host.snap(10);
    for (const m of host.take()) guest.shared.fromHost(m);
    const odd = (x: number): Snapshot => {
      const s = host.snap(x);
      return { ...s, car: s.car && { ...s.car, look: { ...s.car.look, model: 'no-such-model' } } };
    };
    guest.shared.show('a', odd(11)); // made again once, and still comes out without that model
    const once = guest.cars.find(c => c.x === 11);
    guest.shared.show('a', odd(12));
    expect(guest.cars.find(c => c.x === 12)).toBe(once);
    expect(guest.cars).toHaveLength(2);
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
    expect(h.state.replaceable.has(h.cars[1])).toBe(true); // still the village's: selling it parks a new one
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
    expect(g.cars.some(c => g.state.replaceable.has(c))).toBe(false); // never the village's: selling one parks none
    g.cars.splice(2, 10); // the far-car prune took ten of them
    g.shared.fromHost({ cars: [{ ...many[0], id: 'y:1' }] });
    expect(g.cars).toHaveLength(2 + MAX_ADDED_CARS - 10 + 1);
  });

  it('counts as the village’s own, which the far-car prune spares in a room, only the cars every player started with', () => {
    const { host, guest, deliver } = pair();
    expect(host.shared.isVillageCar(host.cars[0])).toBe(true);
    const traffic = newCar('volvo', 40, 5, 1, 'ai', VEHICLE_SPECS.volvo, look.color);
    guest.cars.push(traffic);
    guest.getIn(traffic);
    guest.snap(40);
    deliver();
    expect(guest.shared.isVillageCar(traffic)).toBe(false); // named b:0 by the guest who took it
    expect(host.shared.isVillageCar(host.cars[2])).toBe(false); // made on the host for the guest's b:0
    const pruned = host.cars.splice(0, 1)[0];
    host.shared.fromGuest(
      'c',
      { enter: { seq: 0, car: { id: 'p0', dmg: 0, look }, x: 0, z: 0, h: 0 } },
      { x: 0, z: 0 },
      false,
    );
    const again = host.cars.at(-1)!;
    expect(again).not.toBe(pruned);
    expect(host.shared.isVillageCar(again)).toBe(true); // p0, made again under its id
  });
});

describe('a message about cars as sent', () => {
  const rest = (id: string) => ({ id, x: 12.345678, z: -0.333333, h: 1.23456789, dmg: 12.3456789, look, gone: false });

  it("rounds a guest's places and damage, and leaves the message as it was", () => {
    const m: CarMessage = {
        enter: { seq: 1, car: { id: 'p0', dmg: 50.009, look }, x: 1.23456, z: 7.891011, h: -2.6543219 },
        exit: { seq: 2, rest: rest('p0'), replacement: rest('p1') },
        cars: [rest('p2')],
        drivers: { table: [['p0', 'b']], settled: [['b', 2]] },
      },
      was = structuredClone(m),
      rounded = { x: 12.35, z: -0.33, h: 1.235, dmg: 12.34 };
    expect(sentCarMessage(m)).toEqual({
      enter: { seq: 1, car: { id: 'p0', dmg: 50, look }, x: 1.23, z: 7.89, h: -2.654 },
      exit: { seq: 2, rest: { ...rest('p0'), ...rounded }, replacement: { ...rest('p1'), ...rounded } },
      cars: [{ ...rest('p2'), ...rounded }],
      drivers: m.drivers,
    });
    expect(m).toEqual(was);
    expect(sentCarMessage({ exit: { seq: 3, rest: null } })).toEqual({ exit: { seq: 3, rest: null } });
  });

  it('rounds damage down, and keeps one already rounded as it is when it is passed on', () => {
    expect(sentDmg(99.999)).toBe(99.99); // never wrecked on another screen before its own
    expect(sentDmg(100)).toBe(100);
    for (const d of [0.29, 0.57, 1.13, 12.34, 64.33]) expect(sentDmg(sentDmg(d))).toBe(d);
  });
});
