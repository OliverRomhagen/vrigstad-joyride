// Multiplayer prototype (lab: multiplayer, the design in #1457): the cars every player sees as the same car.
// A car has one id on every client: the cars parked when the village is built get theirs from the order they were
// made in, which the seed makes the same everywhere; any other car gets one from the player who first drives it.
// The driver's client moves the car; the others put it where the driver's snapshots say (mode 'remote').
// The room's host settles the rest (#732): who drives which car, so two players reaching for one car get the same
// answer, and where each car nobody drives stands. A guest gets in at once and asks the host (`enter`); the host's
// table of drivers is the answer, and a guest it gives the car to someone else gets out. No three.js or DOM here.
import { type Car, CarMode } from '#game/cars';
import { wrap } from '#world/math';
import { utf8Bytes } from './relay-protocol';
import { type CarLook, type CarRef, type Snapshot, sentDmg, sentPose, sentRef } from './snapshots';

/** Where a shared car was left, or that it is gone (sold). The host's word is the room's. */
export interface RestingCar {
  id: string;
  x: number;
  z: number;
  h: number;
  dmg: number;
  look: CarLook;
  gone: boolean;
  /**
   * parked by the village in place of a car sold: it counts as one of the village's own, so its sale, or the far-car
   * prune, parks a new one in turn on every screen. Left out for any other car
   */
  standIn?: true;
}

/** A guest got into a car, and asks the host for it. `seq` counts the guest's requests: the host's answer names it. */
export interface Enter {
  seq: number;
  car: CarRef;
  x: number;
  z: number;
  h: number;
}

/**
 * A guest got out of a car, which they left as `rest`; null when they got out of none the host gave them. When they
 * sold it, `replacement` is the car the village parked in its place on their screen, for everyone to have.
 */
export interface Exit {
  seq: number;
  rest: RestingCar | null;
  replacement?: RestingCar;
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

const sentRest = (r: RestingCar): RestingCar => ({ ...sentPose(r), dmg: sentDmg(r.dmg) });

/**
 * The copy of a message about cars that is sent, its places rounded as a snapshot's are (snapshots.ts). This player
 * keeps its own word as it was: put back where it rounds to, a car left here would move by up to half a centimetre.
 * Nothing compares a place for equality: a sale is checked by where the car stands, a request by its distance.
 */
export function sentCarMessage(m: CarMessage): CarMessage {
  const out: CarMessage = { ...m };
  if (m.enter) out.enter = { ...sentPose(m.enter), car: sentRef(m.enter.car) };
  if (m.exit) {
    const { rest, replacement } = m.exit;
    out.exit = { ...m.exit, rest: rest && sentRest(rest) };
    if (replacement) out.exit.replacement = sentRest(replacement);
  }
  if (m.cars) out.cars = m.cars.map(sentRest);
  return out;
}

/** What the shared cars read from the game. The callbacks are function properties: they are called detached. */
export interface SharedCarsDeps {
  me: string; // this player's id
  cars: readonly Car[];
  /** the cars parked when the village was built, in the order they were made: the same on every client */
  seeded: readonly Car[];
  /** where each of `seeded` stood when the village was built, taken then: by the time the room is joined, one may have moved */
  seededAt: readonly Pose[];
  /** the car the village parked in place of `c` when this player sold it, if any */
  replacementOf: (c: Car) => Car | null;
  /** whether a car standing at (x, z) is where it can be sold: at Skroten, whatever this player's clock says of its hours */
  canSell: (x: number, z: number) => boolean;
  /** the car this player drives */
  driven: () => Car | null;
  look: (c: Car) => CarLook;
  /** the vehicle id of a car's model, if it wears one: the part of its look checked every frame, without making a look */
  modelOf: (c: Car) => string | null;
  /** whether selling `c`, or the far-car prune taking it, parks a new car in its place: not for a car on Skroten's lot */
  replaces: (c: Car) => boolean;
  /**
   * makes a car nobody drives and adds it to the village. `replaceable`: it stands in for a car whose sale, or the
   * far-car prune, parks a new one in its place (one of the village's own, not on Skroten's lot), and does the same; a
   * car made for another player's id is never the village's, and parks none
   */
  addCar: (look: CarLook, x: number, z: number, h: number, replaceable: boolean) => Car;
  /**
   * whether selling `c`, or the far-car prune taking it, parks a new car in its place from now on: the host's word on
   * whether it stands in for a sold car, given after the car was made
   */
  setReplaceable: (c: Car, replaceable: boolean) => void;
  removeCar: (c: Car) => void;
  /** `made` stands in for `old`, the same car in the look the room has for it: what the game holds of `old` moves to it */
  rebuilt: (old: Car, made: Car) => void;
  placeCar: (c: Car) => void;
  /**
   * has the frame place `c`'s meshes after the steps, for a car another player drives, which moves on the steps: the
   * frame draws it between its last two, as every car the game moves
   */
  placeAfterSteps: (c: Car) => void;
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
// and no piece longer than this as JSON, in bytes: 16 KiB is what every browser's data channel carries in one message
const MAX_PIECE_BYTES = 16_000;
// requests of one guest waiting for a snapshot to check them against; a newer one pushes the oldest out
const MAX_WAITING = 8;
// How far from where the host has a car a guest may say they got into it, and how far from the car a guest may say
// they left it: a car moves a little between a guest's snapshots, and a cheat can't take a car across the village
export const ENTER_REACH_M = 25;
const isDriven = (c: Car) => c.mode === CarMode.PLAYER || c.mode === CarMode.REMOTE;
const NONE = -1; // no request settled yet

/** Where a car stands, and how damaged it is. */
export interface Pose {
  x: number;
  z: number;
  h: number;
  dmg: number;
}

/** A guest's request the host holds until a snapshot of theirs can be checked against it. */
interface Waiting {
  enter?: Enter;
  exit?: Exit;
  /** an exit already checked once against a stale position, and waiting for a fresh one */
  checked: boolean;
}

// resting cars in pieces of at most MAX_CARS, and short enough for any data channel
export function pieces(cars: readonly RestingCar[]) {
  const out: RestingCar[][] = [];
  let piece: RestingCar[] = [],
    chars = 0;
  for (const r of cars) {
    const n = utf8Bytes(JSON.stringify(r)) + 1;
    if (piece.length && (piece.length >= MAX_CARS || chars + n > MAX_PIECE_BYTES)) {
      out.push(piece);
      piece = [];
      chars = 0;
    }
    piece.push(r);
    chars += n;
  }
  if (piece.length) out.push(piece);
  return out;
}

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
  // the ids of cars sold since, other than the village's own, oldest first, at most MAX_ADDED_CARS: their word in
  // `resting` is kept, so the sale still reaches a player who joins later
  private readonly soldHere = new Set<string>();
  // where each car the village started with stood, by id: the word about one nobody has left anywhere yet
  private readonly startById = new Map<string, Pose>();
  // the ids of cars whose sale, or the far-car prune, parks a new one in their place, as the game had them: the
  // village's own but those on Skroten's lot, and the stand-ins parked in place of cars sold since (RestingCar.standIn),
  // as long as they are in the village. A car made again under one of them does the same
  private readonly replaceable = new Set<string>();
  // on the host: each guest's requests that wait for a snapshot of theirs, oldest first
  private readonly waitingByPeer = new Map<string, Waiting[]>();
  // `id|type|model` of looks a car was made again in and still came out otherwise, as a model this build doesn't have:
  // tried once, not every frame a peer sends it. Emptied past a few hundred, as a peer can send any number of models
  private readonly unbuildable = new Set<string>();

  constructor(g: SharedCarsDeps) {
    this.g = g;
    // traffic gets no id here: it drives differently on every client
    for (const [i, c] of g.seeded.entries()) {
      this.name(c, 'p' + i);
      const { x, z, h, dmg } = g.seededAt[i];
      this.startById.set('p' + i, { x, z, h, dmg });
      if (g.replaces(c)) this.replaceable.add('p' + i);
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
    if (!this.startById.has(id)) {
      this.resting.delete(id);
      this.replaceable.delete(id);
    }
    this.forget(c, id);
  }

  // the car with that id, made if this player has never seen it and there is room for one more
  private car(id: string, look: CarLook, x: number, z: number, h: number) {
    const known = this.inVillage(id);
    if (known) return this.lookLike(known, id, look);
    // one of the village's own, made again: there are only so many, so they don't count against the limit
    if (this.startById.has(id)) return this.name(this.g.addCar(look, x, z, h, this.replaceable.has(id)), id);
    // cars made here that the game took away since free their places. Once a set, not a search per car: a peer can
    // send hundreds of new ids at a time, each landing here while the cars made here are at the limit
    if (this.madeHere.size >= MAX_ADDED_CARS) {
      const inGame = new Set(this.g.cars);
      for (const c of this.madeHere) if (!inGame.has(c)) this.letGo(c, this.ids.get(c)!);
    }
    if (this.madeHere.size >= MAX_ADDED_CARS) return null;
    const c = this.name(this.g.addCar(look, x, z, h, this.replaceable.has(id)), id);
    this.madeHere.add(c);
    return c;
  }

  // A car this player shows in another model than the one its driver, or the host settling who drives it, has it in,
  // such as the one by Torget under another ?vehicle= (#1400), is made again in that look, where it stands and as hurt,
  // under the same id. Not the one this player drives: they keep what they sit in. The paint isn't compared, as the
  // paints a window keeps are capped (start.ts). A parked car nobody has driven yet keeps each player's own model
  // Runs for each driving peer every frame: the checks that make nothing come first, the key only when the model differs
  private lookLike(c: Car, id: string, look: CarLook) {
    if (c === this.g.driven() || this.wears(c, look)) return c;
    const key = `${id}|${look.type}|${look.model ?? ''}`;
    if (this.unbuildable.has(key)) return c;
    const made = this.g.addCar(look, c.x, c.z, c.h, this.replaceable.has(id));
    if (!this.wears(made, look)) {
      if (this.unbuildable.size >= MAX_ADDED_CARS) this.unbuildable.clear();
      this.unbuildable.add(key);
    }
    made.mode = c.mode;
    made.dmg = c.dmg;
    made.flat = c.flat;
    made.v = c.v;
    made.vh = c.vh;
    const wasMadeHere = this.madeHere.has(c);
    this.forget(c, id);
    this.name(made, id);
    if (wasMadeHere) this.madeHere.add(made);
    for (const shown of this.shownByPeer.values()) if (shown.car === c) shown.car = made;
    if (this.mine === c) this.mine = made;
    this.g.removeCar(c);
    this.g.rebuilt(c, made);
    return made;
  }

  private wears(c: Car, look: CarLook) {
    return c.type === look.type && this.g.modelOf(c) === (look.model ?? null);
  }

  /**
   * Whether `c` is one of the village's own cars, which every player in the room has a word on: one it started with,
   * or a stand-in parked in place of one sold. The far-car prune spares them in a room, or it would park a new one
   * only this window has.
   */
  isVillageCar(c: Car) {
    const id = this.ids.get(c);
    return id !== undefined && (this.startById.has(id) || this.replaceable.has(id));
  }

  /** Whether the village started with the car `id`, which every player who joins then has too. */
  isSeeded(id: string) {
    return this.startById.has(id);
  }

  /** The id the room knows `c` by, or null for one it doesn't share, such as traffic. Never makes one. */
  idOf(c: Car) {
    return this.ids.get(c) ?? null;
  }

  /**
   * The car this player has for the id `id`, if it has one in the village. Only looks: a car the game just took away
   * keeps its id here until `local` tells the room (a sale), which a rider naming it every frame must not cut short.
   */
  carWithId(id: string) {
    const c = this.byId.get(id);
    return c && this.g.cars.includes(c) ? c : null;
  }

  private isStandIn(id: string) {
    return this.replaceable.has(id) && !this.startById.has(id);
  }

  // the word `r` as this player has it, with the stand-in flag only on a car this player knows as one: a guest's word
  // about a car they left doesn't make it one
  private asKnown(r: RestingCar): RestingCar {
    const standIn = this.isStandIn(r.id);
    if (!!r.standIn === standIn) return r;
    const { standIn: _, ...rest } = r;
    return standIn ? { ...rest, standIn } : rest;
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
    const r: RestingCar = { id, x: c.x, z: c.z, h: c.h, dmg: c.dmg, look: this.g.look(c), gone };
    if (this.isStandIn(id)) r.standIn = true;
    return r;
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
    // sold, and the village parked another in its place: everyone gets that one, or each sale leaves the others a car short
    const added = rest.gone ? this.g.replacementOf(c) : null,
      addedId = added && this.ref(added).id;
    // the game parked it as replaceable. On a guest it is one only once the host's word says so (hear): a host that
    // refuses it leaves a car only this screen has, which the prune may take and whose sale parks none
    if (added && addedId) {
      if (this.g.hosting()) this.replaceable.add(addedId);
      else this.g.setReplaceable(added, false);
    }
    const replacement = added && addedId ? this.restOf(added, addedId) : undefined;
    this.keep(rest);
    if (replacement) this.keep(replacement);
    if (!this.g.hosting()) {
      this.g.send({ exit: { seq: ++this.seq, rest, replacement } });
      return;
    }
    if (this.driverByCar.get(id) === this.g.me) this.driverByCar.delete(id);
    this.g.send({ cars: replacement ? [rest, replacement] : [rest] });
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
    // a sale goes through even when the game has taken the car away already (the seller's own), which inVillage would
    // read as a car the game took away, and take its word with it
    const c = r.gone ? this.byId.get(r.id) : this.inVillage(r.id);
    if (!c || !isDriven(c) || !this.g.cars.includes(c)) this.put(r);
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
    // a slide isn't sent, but the line of travel is: the nose off it, as the driver's own car keeps it, draws the front
    // wheels against a wide slide (drawnSlideShare). A narrow held slide's side (drift) isn't sent, so it shows only wide
    car.slip = wrap(s.h - s.vh);
    car.dmg = ref.dmg;
    this.g.placeAfterSteps(car);
  }

  /**
   * The player `peer` went silent but may come back: the car they drive stops where it stands, still theirs, so it
   * neither rolls on nor squeals and draws a slide on its last snapshot's speed and slip until they do.
   */
  stop(peer: string) {
    const shown = this.shownByPeer.get(peer);
    if (!shown || shown.car.mode !== CarMode.REMOTE) return; // someone else has it by now
    shown.car.v = shown.car.slip = 0;
    shown.car.vh = shown.car.h;
  }

  private release(peer: string, { car: c, word }: { car: Car; word: RestingCar | undefined }) {
    this.shownByPeer.delete(peer);
    if (c.mode !== CarMode.REMOTE) return; // someone else has it by now
    // another player is shown in it already: the car went from one to the other, and the one who let it go was drawn
    // after the one who took it (#1398)
    for (const other of this.shownByPeer.values()) if (other.car === c) return;
    c.mode = CarMode.IDLE;
    c.v = c.slip = 0;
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
    this.waitingByPeer.delete(peer);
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
    // not where a car someone drives now was left before: the welcome reaches the players already here too, who would
    // read it as new, and put the car back there when its driver vanishes. Its driver's snapshots say where it is
    // as this player has them now: a word kept while they were a guest can say otherwise about a stand-in
    const known = [...this.resting.values()].filter(r => !this.driverByCar.has(r.id)).map(r => this.asKnown(r));
    return [{ drivers: this.drivers() }, ...pieces(known).map(cars => ({ cars }))];
  }

  /**
   * This player came into another's room after hosting alone: they tell the host where they left cars, which it takes
   * where it has no word of its own, and ask it for the car they drive.
   */
  becomeGuest() {
    this.settledByPlayer.clear();
    this.waitingByPeer.clear();
    // The village's own cars take the host's word, which its welcome brings: until then they stand where the
    // village started them, as they do for a host with no word about them. The host takes no guest's word about them:
    // their ids are the same everywhere, and any peer could say they had just come in
    for (const [id, r] of [...this.resting]) {
      const at = this.startById.get(id);
      if (!at || (this.mine && this.ids.get(this.mine) === id)) continue;
      this.resting.delete(id);
      const c = this.inVillage(id);
      if (!c || !isDriven(c)) this.put({ ...r, ...at, gone: false });
    }
    const known = [...this.resting.values()]
      .filter(r => !this.startById.has(r.id) && !r.gone)
      .map(r => this.asKnown(r));
    for (const cars of pieces(known)) this.g.send({ cars });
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

  /** As a guest: tells the host again, at the next frame, which car this player drives. */
  askHost() {
    this.askNext = true;
  }

  // asks the host for the car this player drives, as if they had just got in
  private askAgain() {
    const c = this.mine;
    this.askedAgain = true;
    this.askNext = false;
    // on foot, it says so: the host may still list this player in a car they left while it didn't hear them
    if (c) this.g.send({ enter: { seq: ++this.seq, car: this.ref(c), x: c.x, z: c.z, h: c.h } });
    else this.g.send({ exit: { seq: ++this.seq, rest: null } });
  }

  /**
   * As the host: a guest's message about cars. `at` is where the guest's last snapshot put them, if one came: a
   * request for a car far from there, or from a guest not seen yet, is refused. `handingOver`: the guest has just
   * come into the room, so where they left cars is taken where this player has no word; any other
   * guest's word on where a car stands is only the car they drove (`exit`).
   */
  fromGuest(peer: string, m: CarMessage, at: { x: number; z: number } | null, handingOver: boolean) {
    if (m.cars && handingOver) this.merge(m.cars);
    if (!m.enter && !m.exit) return;
    // A request travels reliably, a snapshot may be lost: one that comes before any snapshot, or behind others still
    // waiting, waits for the guest's next snapshot. Behind others, not settled now: an exit already checked against
    // this snapshot waits for a newer one
    const waiting = this.waitingByPeer.get(peer) ?? [],
      queued = waiting.length > 0;
    this.waitingByPeer.set(peer, waiting);
    waiting.push({ enter: m.enter, exit: m.exit, checked: false });
    if (waiting.length > MAX_WAITING) waiting.shift();
    if (at && !queued) this.seen(peer, at, handingOver);
  }

  /**
   * As the host: a newer snapshot put the guest `peer` at `at`. Their requests waiting for one are settled, as from a
   * guest who has just come into the room if `handingOver` holds now.
   */
  seen(peer: string, at: { x: number; z: number }, handingOver: boolean) {
    const waiting = this.waitingByPeer.get(peer);
    while (waiting?.length) {
      const w = waiting[0];
      if (w.enter) this.settleEnter(peer, w.enter, at, handingOver);
      w.enter = undefined;
      if (w.exit && !this.settleExit(peer, w.exit, at, w.checked)) {
        w.checked = true;
        return;
      }
      waiting.shift();
    }
    this.waitingByPeer.delete(peer);
  }

  private near(a: { x: number; z: number } | null, b: { x: number; z: number }) {
    return !a || Math.hypot(a.x - b.x, a.z - b.z) <= ENTER_REACH_M;
  }

  private settleEnter(peer: string, e: Enter, at: { x: number; z: number }, handingOver: boolean) {
    const { id } = e.car,
      known = this.inVillage(id),
      holder = this.driverByCar.get(id);
    // A guest whose first request this is may have driven a car this player has no word about (so it is where the
    // village started it here) far off, alone before they came in. Any other request is checked against the car as drawn here
    const first = !this.settledByPlayer.has(peer) && !this.resting.has(id);
    const reached = handingOver || first || this.near(known ?? null, e);
    // a car the host's word says was sold stays sold: a request sent before the guest heard of it can't undo the sale
    const sold = !known && !!this.resting.get(id)?.gone;
    const free = (!holder || holder === peer) && !sold && reached && this.near(at, e);
    if (free && this.car(id, e.car.look, e.x, e.z, e.h)) this.take(peer, id);
    this.settledByPlayer.set(peer, e.seq);
    this.tellDrivers();
  }

  // False when where they left it is far from both the car as drawn here and the guest's last snapshot, and `last`
  // isn't set: it waits for a fresher snapshot, as a few lost ones leave both a while behind
  private settleExit(peer: string, x: Exit, at: { x: number; z: number }, last: boolean) {
    const r = x.rest;
    // on foot: no car is theirs any more
    if (!r) for (const [car, p] of this.driverByCar) if (p === peer) this.driverByCar.delete(car);
    if (r && this.driverByCar.get(r.id) === peer) {
      const c = this.inVillage(r.id);
      // near the car as drawn here, or as the guest last said: the car drawn here is a moment behind
      const near = this.near(c ?? null, r) || this.near(at, r);
      if (!near && !last) return false;
      this.driverByCar.delete(r.id);
      // sold only where a car can be sold, by the car as drawn here: anywhere else, it was parked
      const sale = r.gone && this.g.canSell(c?.x ?? r.x, c?.z ?? r.z);
      if (near) this.leftHere(r.gone && !sale ? { ...r, gone: false } : r, sale ? x.replacement : undefined);
      // refused: the guest has it where they said, so they hear where this player has it
      else if (c) this.g.send({ cars: [this.restOf(c, r.id)] });
    }
    this.settledByPlayer.set(peer, x.seq);
    this.tellDrivers();
    return true;
  }

  // As the host: a guest left a car as `r`, and, when they sold it, the village parked `replacement` in its place on
  // their screen. That one is taken only if it is new to this player: it can't move or take away a car there is
  private leftHere(left: RestingCar, replacement: RestingCar | undefined) {
    const r = this.asKnown(left),
      told = [r];
    // only a car whose sale parks a new one has a stand-in: not traffic taken or a car made here, which a cheat could
    // sell again and again with one attached. Asked before keep, which forgets a sold car's place in the set
    const replaces = this.replaceable.has(r.id);
    this.keep(r);
    const n = r.gone && replaces ? replacement : undefined;
    if (n && !n.gone && !this.startById.has(n.id) && !this.resting.has(n.id) && !this.inVillage(n.id)) {
      this.replaceable.add(n.id); // before it is made, so it is made replaceable
      if (this.car(n.id, n.look, n.x, n.z, n.h)) {
        const word: RestingCar = { ...n, standIn: true };
        this.keep(word);
        told.push(word);
      } else this.replaceable.delete(n.id);
    }
    this.g.send({ cars: told });
  }

  // As the host: where a guest who hosted alone before left cars, taken only for cars this player has never seen.
  // Any peer can say they did, so no word that would move or take away a car this player has is taken: not
  // about the village's own, whose ids anyone can guess, nor any other here. The others hear the ones taken. No word
  // makes a stand-in here either: the prune spares one, so a peer could fill the cars made here with ones never freed
  private merge(cars: readonly RestingCar[]) {
    const taken: RestingCar[] = [];
    for (const given of cars) {
      const r = this.asKnown(given); // a car this player has never seen: no stand-in to it
      if (r.gone || this.startById.has(r.id) || this.resting.has(r.id) || this.driverByCar.has(r.id)) continue;
      if (this.inVillage(r.id) || !this.car(r.id, r.look, r.x, r.z, r.h)) continue;
      this.keep(r);
      taken.push(r);
    }
    for (const piece of pieces(taken)) this.g.send({ cars: piece });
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
      // a host who has never settled a request of this player's: one they just came to, or one that dropped this player while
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
   * every word kept stays for as long as the game runs, so a peer that sends new ids without end mustn't grow it.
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
        c = this.carOf(r) ?? undefined;
        if (!c) continue;
      } else if (!r.gone && !this.startById.has(r.id) && !!r.standIn !== this.isStandIn(r.id)) {
        // The host's word decides whether it stands in for a sold car: one made before the word came, as a car whose
        // sale parks none, or one this player parked when they sold a car, until the host took it. And no longer one
        // when the host says otherwise: one who hosted alone before kept their stand-ins, which the host took as
        // plain cars (merge). Set before keep, which makes the car when this player has a word but no car, such as
        // one whose sale here the host refused
        if (r.standIn) this.replaceable.add(r.id);
        else this.replaceable.delete(r.id);
        if (c) this.g.setReplaceable(c, !!r.standIn);
      }
      this.keep(r);
    }
  }

  // the car a word from the host is about, made as a stand-in when the word says it is one
  private carOf(r: RestingCar) {
    const standIn = !!r.standIn && !this.startById.has(r.id);
    if (standIn) this.replaceable.add(r.id);
    const c = this.car(r.id, r.look, r.x, r.z, r.h);
    if (!c && standIn) this.replaceable.delete(r.id);
    return c;
  }

  // a car the village started with, where it started, for one there is no word about yet: everyone has it there
  private startWord(id: string, c: Car): RestingCar | undefined {
    const at = this.startById.get(id);
    return at && { id, ...at, look: this.g.look(c), gone: false };
  }

  // makes the car as r says: gone, or standing there
  private put(r: RestingCar) {
    const { g } = this;
    if (r.gone) {
      // a sale of any car but the village's own is kept among the last MAX_ADDED_CARS, so making and selling cars
      // without end doesn't grow the list sent to every player who joins
      if (!this.startById.has(r.id)) {
        this.replaceable.delete(r.id);
        this.soldHere.add(r.id);
        if (this.soldHere.size > MAX_ADDED_CARS) {
          const [oldest] = this.soldHere;
          this.soldHere.delete(oldest);
          this.resting.delete(oldest);
        }
      }
      // not inVillage: the seller's own car their game took away already, which would take its word with it
      const sold = this.byId.get(r.id);
      if (!sold) return;
      this.forget(sold, r.id); // a car made here frees its place
      if (g.cars.includes(sold)) g.removeCar(sold);
      return;
    }
    const c = this.inVillage(r.id) ?? this.car(r.id, r.look, r.x, r.z, r.h);
    if (!c) return;
    c.x = r.x;
    c.z = r.z;
    c.h = c.vh = r.h;
    c.v = 0;
    c.dmg = r.dmg;
    g.placeCar(c);
  }
}
