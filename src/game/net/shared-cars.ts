// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the cars every player sees as the same car.
// A car has one id on every client: the cars parked when the village is built get theirs from the order they were
// made in, which the seed makes the same everywhere; any other car gets one from the player who first drives it.
// The driver's client moves the car; the others put it where the driver's snapshots say (mode 'remote').
// The room's host settles the rest (#732): who drives which car, so two players reaching for one car get the same
// answer, and where each car nobody drives stands. A guest gets in at once and asks the host (`enter`); the host's
// table of drivers is the answer, and a guest it gives the car to someone else gets out. No three.js or DOM here.
import { type Car, CarMode } from '#game/cars';
import type { CarLook, CarRef, Snapshot } from './snapshots';

/** Where a shared car was left, or that it is gone (sold). The host's word is the room's. */
export interface RestingCar {
  id: string;
  x: number;
  z: number;
  h: number;
  dmg: number;
  look: CarLook;
  gone: boolean;
}

/** A guest got into a car, and asks the host for it. `seq` counts the guest's requests: the host's answer names it. */
export interface Enter {
  seq: number;
  car: CarRef;
  x: number;
  z: number;
  h: number;
}

/** A guest got out of a car, which they left as `rest`; null when they got out of none the host gave them. */
export interface Exit {
  seq: number;
  rest: RestingCar | null;
}

/**
 * The host's table: which player drives each car (car id, player id), and the last request of each guest it has
 * settled. A guest reads the table as the answer to their own requests only once it names the last one they sent.
 */
export interface Drivers {
  table: [string, string][];
  settled: [string, number][];
}

/** What the cars say to the other players. Every message about cars is sent reliably. */
export interface CarMessage {
  enter?: Enter;
  exit?: Exit;
  drivers?: Drivers;
  cars?: RestingCar[];
}

/** What the shared cars read from the game. The callbacks are function properties: they are called detached. */
export interface SharedCarsDeps {
  me: string; // this player's id
  cars: readonly Car[];
  /** the cars parked when the village was built, in the order they were made: the same on every client */
  seeded: readonly Car[];
  /** the car this player drives */
  driven: () => Car | null;
  look: (c: Car) => CarLook;
  /** makes a car nobody drives and adds it to the village */
  addCar: (look: CarLook, x: number, z: number, h: number) => Car;
  removeCar: (c: Car) => void;
  placeCar: (c: Car) => void;
  /** the host gave the car this player drives to another player: this player gets out */
  lostCar: () => void;
  /** whether this player is the room's host now */
  hosting: () => boolean;
  /** sends to the other players, reliably */
  send: (m: CarMessage) => void;
}

// cars the others made here (driven out of traffic, a police car, the one Skroten put back): a room's worth, and a
// limit on what a peer that sends new ids without end can make this player build
export const MAX_ADDED_CARS = 200;
export const MAX_CARS = 500; // more resting cars than this in one message is not a village: sent in pieces
// How far from where the host has a car a guest may say they got into it, and how far from the car a guest may say
// they left it: a car moves a little between a guest's snapshots, and a cheat can't take a car across the village
export const ENTER_REACH_M = 25;
const isDriven = (c: Car) => c.mode === CarMode.PLAYER || c.mode === CarMode.REMOTE;
const NONE = -1; // no request settled yet

/** Which car is which across the players, who drives each, and where the ones nobody drives were left. */
export class SharedCars {
  private readonly g: SharedCarsDeps;
  private readonly byId = new Map<string, Car>();
  private readonly ids = new Map<Car, string>();
  private readonly resting = new Map<string, RestingCar>();
  // who drives which car, by car id: the host's own, or, on a guest, the host's last word
  private readonly driverByCar = new Map<string, string>();
  // on the host: the last request of each guest it has settled
  private readonly settledByPlayer = new Map<string, number>();
  // the car each other player drives, as their snapshots say, and the word about it there was when they took it
  private readonly shownByPeer = new Map<string, { car: Car; word: RestingCar | undefined }>();
  private mine: Car | null = null; // the car this player drove at the last look
  private seq = NONE; // this player's last request, as a guest
  private askedAgain = false; // asked a host with no record of this player for their car, and no answer yet
  // to ask at the next frame: a request goes out with the player's frames, never from hearing a message, or a page
  // with no frames would stay in the room by answering
  private askNext = false;
  private made = 0;
  private readonly madeHere = new Set<Car>(); // cars made here for another player's id, at most MAX_ADDED_CARS
  // the ids of cars made here and sold since, oldest first, at most MAX_ADDED_CARS: their word in `resting` is kept,
  // so the sale still reaches a player who joins later
  private readonly soldHere = new Set<string>();
  // where each car the village started with stood, by id: the word about one nobody has left anywhere yet
  private readonly startById = new Map<string, { x: number; z: number; h: number; dmg: number }>();

  constructor(g: SharedCarsDeps) {
    this.g = g;
    // traffic gets no id here: it drives differently on every client
    for (const [i, c] of g.seeded.entries()) {
      this.name(c, 'p' + i);
      this.startById.set('p' + i, { x: c.x, z: c.z, h: c.h, dmg: c.dmg });
    }
  }

  private name(c: Car, id: string) {
    this.byId.set(id, c);
    this.ids.set(c, id);
    return c;
  }

  private forget(c: Car, id: string) {
    this.byId.delete(id);
    this.ids.delete(c);
    this.madeHere.delete(c);
  }

  // The car with that id, if it is still in the village. The game can take a car nobody drives away without telling
  // (the far-car prune, #70, which disposes its mesh): its id is then forgotten here, and the car is made again when
  // another player drives it or the host says where it stands.
  private inVillage(id: string) {
    const c = this.byId.get(id);
    if (!c || this.g.cars.includes(c)) return c;
    this.letGo(c, id);
    return undefined;
  }

  // a car the game took away: any but the village's own takes its word with it, so cars made, stolen from traffic or
  // taken away without end don't grow the list sent to every player who joins, nor come back for them
  private letGo(c: Car, id: string) {
    if (!this.g.seeded.includes(c)) this.resting.delete(id);
    this.forget(c, id);
  }

  // the car with that id, made if this player has never seen it and there is room for one more
  private car(id: string, look: CarLook, x: number, z: number, h: number) {
    const known = this.inVillage(id);
    if (known) return known;
    // cars made here that the game took away since free their places. Once a set, not a search per car: a peer can
    // send hundreds of new ids at a time, each landing here while the cars made here are at the limit
    if (this.madeHere.size >= MAX_ADDED_CARS) {
      const inGame = new Set(this.g.cars);
      for (const c of this.madeHere) if (!inGame.has(c)) this.letGo(c, this.ids.get(c)!);
    }
    if (this.madeHere.size >= MAX_ADDED_CARS) return null;
    const c = this.name(this.g.addCar(look, x, z, h), id);
    this.madeHere.add(c);
    return c;
  }

  private ref(c: Car): CarRef {
    let id = this.ids.get(c);
    if (!id) {
      id = this.g.me + ':' + this.made++;
      this.name(c, id);
    }
    return { id, dmg: c.dmg, look: this.g.look(c) };
  }

  private restOf(c: Car, id: string): RestingCar {
    const gone = !this.g.cars.includes(c); // sold
    return { id, x: c.x, z: c.z, h: c.h, dmg: c.dmg, look: this.g.look(c), gone };
  }

  /** The car this player drives, to send. Notices getting in and out, and asks the host, or settles it as the host. */
  local(): CarRef | null {
    if (this.askNext) {
      this.askNext = false;
      this.askAgain();
    }
    const c = this.g.driven();
    if (c !== this.mine) {
      const was = this.mine;
      this.mine = c;
      if (was) this.gotOut(was);
      if (c) this.gotIn(c);
    }
    return c ? this.ref(c) : null;
  }

  private gotIn(c: Car) {
    const ref = this.ref(c);
    if (!this.g.hosting()) {
      this.g.send({ enter: { seq: ++this.seq, car: ref, x: c.x, z: c.z, h: c.h } });
      return;
    }
    const holder = this.driverByCar.get(ref.id);
    if (holder && holder !== this.g.me) {
      // a guest's request for it came first
      this.mine = null;
      this.g.lostCar();
      return;
    }
    this.take(this.g.me, ref.id);
    this.tellDrivers();
  }

  private gotOut(c: Car) {
    const id = this.ids.get(c);
    if (!id) return;
    const rest = this.restOf(c, id);
    if (!this.g.hosting()) {
      this.keep(rest);
      this.g.send({ exit: { seq: ++this.seq, rest } });
      return;
    }
    if (this.driverByCar.get(id) === this.g.me) this.driverByCar.delete(id);
    this.keep(rest);
    this.g.send({ cars: [rest] });
    this.tellDrivers();
  }

  // the host gives car `id` to `player`, who drives no other car now
  private take(player: string, id: string) {
    for (const [car, p] of this.driverByCar) if (p === player) this.driverByCar.delete(car);
    this.driverByCar.set(id, player);
  }

  private drivers(): Drivers {
    return { table: [...this.driverByCar], settled: [...this.settledByPlayer] };
  }

  private tellDrivers() {
    this.g.send({ drivers: this.drivers() });
  }

  // remembers where a car was left, and puts it there unless someone drives it
  private keep(r: RestingCar) {
    this.resting.set(r.id, r);
    if (!r.gone) this.soldHere.delete(r.id); // back: made again, and counted with the cars made here
    const c = this.inVillage(r.id);
    if (!c || !isDriven(c)) this.put(r);
  }

  /** Puts the car the player `peer` drives where their snapshot says, and lets go of the one they drove before. */
  show(peer: string, s: Snapshot) {
    // only a car the host's table gives them: a snapshot can't move, or make, any other. Until the table names them,
    // a round trip to the host after they get in, the car stands where it is and they aren't drawn at all: the
    // remote players hide a player in a car
    const ref = s.car && this.driverByCar.get(s.car.id) === peer ? s.car : null;
    let car = ref ? this.car(ref.id, ref.look, s.x, s.z, s.h) : null;
    // the host decides which of the two keeps a car both are in: until then, each drives their own
    if (car && car === this.g.driven()) car = null;
    const was = this.shownByPeer.get(peer);
    if (was && was.car !== car) this.release(peer, was);
    if (!car || !ref) return;
    if (was?.car !== car) this.shownByPeer.set(peer, { car, word: this.resting.get(ref.id) });
    car.mode = CarMode.REMOTE;
    car.x = s.x;
    car.z = s.z;
    car.h = s.h;
    car.vh = s.vh;
    car.v = s.v;
    car.dmg = ref.dmg;
    this.g.placeCar(car);
  }

  private release(peer: string, { car: c, word }: { car: Car; word: RestingCar | undefined }) {
    this.shownByPeer.delete(peer);
    if (c.mode !== CarMode.REMOTE) return; // someone else has it by now
    c.mode = CarMode.IDLE;
    c.v = 0;
    c.vh = c.h;
    this.g.placeCar(c);
    // where the host says it was left, if that word came before their last snapshot was drawn: a word from before they
    // took it is where it stood then, not where they left it
    const id = this.ids.get(c),
      r = id && this.resting.get(id);
    if (r && r !== word) this.put(r);
  }

  /**
   * The player `peer` left the room: the car they drove stays where it stands. The host lets go of it in the table,
   * and every player who saw it remembers it there, until the host's word on where that is comes: their last
   * snapshots may not have reached everyone.
   */
  remove(peer: string) {
    const shown = this.shownByPeer.get(peer);
    if (shown) this.release(peer, shown);
    this.settledByPlayer.delete(peer);
    const left: RestingCar[] = [];
    let changed = false;
    for (const [id, p] of this.driverByCar) {
      if (p !== peer) continue;
      this.driverByCar.delete(id);
      changed = true;
      const car = this.inVillage(id);
      if (!car || isDriven(car)) continue;
      const rest = this.restOf(car, id);
      this.resting.set(id, rest);
      left.push(rest);
    }
    if (!changed || !this.g.hosting()) return;
    this.tellDrivers();
    if (left.length) this.g.send({ cars: left });
  }

  /** As the host: everything a player who just joined needs, the whole table and every car's resting place. */
  welcome(): CarMessage[] {
    for (const id of [...this.resting.keys()]) this.inVillage(id); // lets go of the cars the game took away
    const known = [...this.resting.values()],
      out: CarMessage[] = [{ drivers: this.drivers() }];
    for (let i = 0; i < known.length; i += MAX_CARS) out.push({ cars: known.slice(i, i + MAX_CARS) });
    return out;
  }

  /**
   * This player gave the host's place to another: they tell the new host where they left cars, which it takes where
   * it has no word of its own, and ask it for the car they drive.
   */
  becomeGuest() {
    this.settledByPlayer.clear();
    const known = [...this.resting.values()];
    for (let i = 0; i < known.length; i += MAX_CARS) this.g.send({ cars: known.slice(i, i + MAX_CARS) });
    this.askNext = true;
  }

  /** This player is the host now (the host left): the table keeps the players still here, and this player's car. */
  becomeHost(present: ReadonlySet<string>) {
    for (const [id, p] of this.driverByCar) if (!present.has(p)) this.driverByCar.delete(id);
    const c = this.mine,
      id = c && this.ids.get(c);
    if (id) {
      const holder = this.driverByCar.get(id);
      if (holder && holder !== this.g.me) {
        this.mine = null;
        this.g.lostCar();
      } else this.take(this.g.me, id);
    }
    this.tellDrivers();
  }

  // asks the host for the car this player drives, as if they had just got in
  private askAgain() {
    const c = this.mine;
    this.askedAgain = true;
    this.askNext = false;
    // on foot, it says so: a host that took over another's table may still list this player in a car they left
    if (c) this.g.send({ enter: { seq: ++this.seq, car: this.ref(c), x: c.x, z: c.z, h: c.h } });
    else this.g.send({ exit: { seq: ++this.seq, rest: null } });
  }

  /**
   * As the host: a guest's message about cars. `at` is where the guest's last snapshot put them, if one came: a
   * request for a car far from there, or from a guest not seen yet, is refused. `handingOver`: the guest has just
   * given up hosting to this player, so where they left cars is taken where this player has no word; any other
   * guest's word on where a car stands is only the car they drove (`exit`).
   */
  fromGuest(peer: string, m: CarMessage, at: { x: number; z: number } | null, handingOver: boolean) {
    if (m.cars && handingOver) this.merge(m.cars);
    if (m.enter) this.settleEnter(peer, m.enter, at, handingOver);
    if (m.exit) this.settleExit(peer, m.exit, at);
  }

  private near(a: { x: number; z: number } | null, b: { x: number; z: number }) {
    return !a || Math.hypot(a.x - b.x, a.z - b.z) <= ENTER_REACH_M;
  }

  private settleEnter(peer: string, e: Enter, at: { x: number; z: number } | null, handingOver: boolean) {
    const { id } = e.car,
      known = this.inVillage(id),
      holder = this.driverByCar.get(id);
    // a host who just gave way may have driven the car far from where this player has it, in a room of their own
    const reached = handingOver || this.near(known ?? null, e);
    const free = (!holder || holder === peer) && !!at && reached && this.near(at, e);
    if (free && this.car(id, e.car.look, e.x, e.z, e.h)) this.take(peer, id);
    this.settledByPlayer.set(peer, e.seq);
    this.tellDrivers();
  }

  private settleExit(peer: string, x: Exit, at: { x: number; z: number } | null) {
    const r = x.rest;
    // on foot: no car is theirs any more
    if (!r) for (const [car, p] of this.driverByCar) if (p === peer) this.driverByCar.delete(car);
    if (r && this.driverByCar.get(r.id) === peer) {
      this.driverByCar.delete(r.id);
      const c = this.inVillage(r.id);
      // near the car as drawn here, or as the guest last said: the car drawn here is a moment behind
      if (this.near(c ?? null, r) || (at && this.near(at, r))) {
        this.keep(r);
        this.g.send({ cars: [r] });
      }
    }
    this.settledByPlayer.set(peer, x.seq);
    this.tellDrivers();
  }

  // As the host: where a guest who was a host themselves left cars. Its own word stays where the two differ; a car
  // it has no word about takes the guest's, and the others hear it
  private merge(cars: readonly RestingCar[]) {
    const taken: RestingCar[] = [];
    for (const r of cars) {
      if (this.resting.has(r.id) || this.driverByCar.has(r.id)) continue;
      if (!this.inVillage(r.id) && (r.gone || !this.car(r.id, r.look, r.x, r.z, r.h))) continue;
      this.keep(r);
      taken.push(r);
    }
    if (taken.length) this.g.send({ cars: taken });
  }

  /** As a guest: the host's word about cars, which is the room's. */
  fromHost(m: CarMessage) {
    if (m.cars) this.hear(m.cars);
    if (m.drivers) this.answer(m.drivers);
  }

  private answer({ table, settled }: Drivers) {
    this.driverByCar.clear();
    for (const [car, p] of table) this.driverByCar.set(car, p);
    const mineSettled = settled.find(([p]) => p === this.g.me)?.[1];
    if (mineSettled === undefined) {
      // a host who has never settled a request of this player's: a new host, or one that dropped this player while
      // they were away. Asked once; the numbers go on counting up, so an answer to an old request never passes
      if (!this.askedAgain) this.askNext = true;
      return;
    }
    this.askedAgain = false;
    if (mineSettled < this.seq) return; // an answer to an older request: the newer one is on its way
    const c = this.mine,
      id = c && this.ids.get(c);
    if (id && this.driverByCar.get(id) !== this.g.me) {
      this.mine = null; // not left by this player: they say nothing of where it stands
      this.g.lostCar();
      // back where the host's last word put it, which is where the host has it, whether that word came while this
      // player was in it or before, unless another drives it now
      const r = this.resting.get(id) ?? this.startWord(id, c);
      if (r && !this.driverByCar.has(id)) this.put(r);
    }
  }

  /**
   * Where the host says cars were left. One about a car this player has never heard of and can't make is dropped:
   * every word kept is sent on if this player hosts later, so a peer that sends new ids without end mustn't grow it.
   */
  private hear(cars: readonly RestingCar[]) {
    for (const r of cars) {
      // this player drives it: theirs is newer, unless the host refuses them the car (answer)
      if (this.mine && this.ids.get(this.mine) === r.id) {
        this.resting.set(r.id, r);
        continue;
      }
      let c = this.inVillage(r.id);
      if (!this.resting.has(r.id) && !c) {
        if (r.gone) continue; // sold before this player saw it: nothing to take away, or to tell
        c = this.car(r.id, r.look, r.x, r.z, r.h) ?? undefined;
        if (!c) continue;
      }
      this.keep(r);
    }
  }

  // a car the village started with, where it started, for one there is no word about yet: everyone has it there
  private startWord(id: string, c: Car): RestingCar | undefined {
    const at = this.startById.get(id);
    return at && { id, ...at, look: this.g.look(c), gone: false };
  }

  // makes the car as r says: gone, or standing there
  private put(r: RestingCar) {
    const { g } = this;
    let c = this.inVillage(r.id);
    if (r.gone) {
      if (!c) return;
      // a car made here for another player's id frees its place once sold, and its sale is kept among the last
      // MAX_ADDED_CARS, so making and selling cars without end doesn't grow the list either
      if (this.madeHere.has(c)) {
        this.soldHere.add(r.id);
        if (this.soldHere.size > MAX_ADDED_CARS) {
          const [oldest] = this.soldHere;
          this.soldHere.delete(oldest);
          this.resting.delete(oldest);
        }
      }
      this.forget(c, r.id);
      g.removeCar(c);
      return;
    }
    c ??= this.car(r.id, r.look, r.x, r.z, r.h) ?? undefined;
    if (!c) return;
    c.x = r.x;
    c.z = r.z;
    c.h = c.vh = r.h;
    c.v = 0;
    c.dmg = r.dmg;
    g.placeCar(c);
  }
}
