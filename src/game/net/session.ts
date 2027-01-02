// Multiplayer prototype (lab: multiplayer, the design in #1457): the session. It sends this player's snapshots over
// a transport, draws the others' a little in the past, and keeps the shared cars. A room has a host (#732), who
// settles who drives which car and where cars nobody drives stand; every other player is a guest. It knows the
// game's messages and nothing of how they travel, so any connector can carry it. No three.js or DOM here.
import type { Car } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { AMMOS, type Ammo, type AmmoId } from '#game/sim/ammo';
import type { GunBuild } from '#game/sim/gun-builds';
import { ToyKind } from '#game/sim/toy-kinds';
import { type GunPart, type ToyBuild, ToySlot } from '#game/sim/toy-parts';
import { type CarType, DRIVEN_TYPES } from '#game/sim/vehicle-spec';
import type { WeaponId } from '#game/sim/weapon-id';
import type { RoomEvents, SentEvent } from './room-events';
import { type FriendGunBuilds, GunBuildSender, type SentGunBuilds } from './room-guns';
import { DEFAULT_ROOM_RULES, isRoomRules, type RoomRules, ToyHits } from './room-rules';
import {
  type CarMessage,
  type Drivers,
  type Enter,
  type Exit,
  MAX_CARS,
  pieces,
  type RestingCar,
  SharedCars,
  type SharedCarsDeps,
  sentCarMessage,
} from './shared-cars';
import {
  blankSnapshot,
  type CarLook,
  fromCarFrame,
  INTERP_DELAY_MS,
  type OnCar,
  SEND_HZ,
  type Snapshot,
  SnapshotBuffer,
  sentSnapshot,
  toCarFrame,
} from './snapshots';
import { isHitsOn, ToyFights } from './toy-fights';
import {
  BuildSender,
  MAX_SEATS,
  pickSeat,
  seatHolder,
  type ToyCarState,
  type ToyHeliState,
  type ToyPlaneState,
  type Toys,
} from './toys';
import type { Transport } from './transport';

export const SILENT_MS = 3000; // a player not heard from this long has gone (closed, or a page the browser suspended)
// What a peer may say: a little past the playable square (±1100 m), past any car's top speed
const MAX_POS_M = 1500,
  MAX_SPEED_MS = 150,
  MAX_HEIGHT_M = 500,
  MAX_ON_CAR_M = 20, // a place on a car, from its middle: past half the longest
  MAX_TILT_RAD = 2 * Math.PI, // a toy plane's pitch and roll: once round either way
  MAX_AIM_RAD = Math.PI / 2, // a toy helicopter's guns' tilt: straight up or down at most; the receiver clamps it to the gimbal's
  MAX_ANGLE_RAD = 1e4, // headings aren't wrapped: a player who spins on the spot counts up
  MAX_SEQ = 2 ** 40, // a player's requests are counted; far past any session's
  SEAT_HOLD_MS = 4000, // the least time between two moves of this player's toys that one peer causes: none hops them about
  RESTART_MS = 1000, // a snapshot this much older than a sender's newest is from a new page
  // Each receiver times a sender's snapshots by its own clock: the sender's time plus the shortest delay seen lately,
  // which is the delivery with least queueing. Lately, not ever: two computers' clocks run at slightly different
  // rates, so a delay kept forever drifts
  DELAY_WINDOW_MS = 3000,
  DELAYS_KEPT = 64, // and at most this many of them: a peer that floods snapshots can't make each one cost more
  // how long after a player comes into this one's room they may say where they left cars while they were alone (they
  // come in pieces of MAX_CARS)
  HANDOVER_MS = 5000,
  // As the host: the least time between two reliable messages, on average. What the guests send makes the host answer,
  // and a message of theirs can ask for several: answered one by one, a few guests within the relay's rate would put the
  // host over it, and the relay would cut the host off and end the room. 30 a second and the snapshots are under half of it
  REPLY_GAP_MS = 1000 / 30,
  // how many snapshots in a row carry the room's rules after the host changes them: one may be lost, as a build's may
  RULES_REPEATS = 3,
  // ms between two snapshots that carry the host's rules even when they didn't change: a guest who lost all of the
  // RULES_REPEATS still settles on them, and doesn't play on by an old one once the host has left. About 28 bytes a second
  RULES_REFRESH_MS = 1000;

/**
 * What a player sends. Nothing in it says who hosts: that is the connector's to know (Transport.host), so a guest can't
 * claim it. Snapshots go 15 times a second, so one may be lost; everything about cars goes reliably. In a room with the
 * toys, the room's rules (the host's) ride the reliable welcome, the next RULES_REPEATS snapshots after they change and a
 * snapshot every RULES_REFRESH_MS; the toys' fights ride the snapshots (net/toy-fights.ts), and so do the game's events
 * that reach the room (`ev`, net/room-events.ts), which are checked apart: a bad event never costs the snapshot. So do
 * the player's own gun builds (`guns`, net/room-guns.ts), now and then, and checked apart too.
 */
type Message = CarMessage & { snap?: Snapshot; rules?: RoomRules; ev?: SentEvent[]; guns?: SentGunBuilds };

/** Draws the other players: render/remote-players.ts in the game. */
export interface RemoteView {
  /** draws the player `id` at a state */
  show(id: string, s: Snapshot): void;
  /** takes away a player who left */
  remove(id: string): void;
}

/** The RC toys in a room: this player's own, which only they fly, and the others', drawn: net/remote-toys.ts. */
export interface ToyRoom {
  /** this player's toys now, or null while they have none */
  local(): Toys | null;
  /** moves this player's toys to the stand `seat` (net/toys.ts pickSeat) */
  seat(seat: number): void;
  /** draws the toys of the player `id` as they are now, with the player where `at` has them */
  show(id: string, toys: Toys, at: { x: number; z: number }): void;
  /** takes away the toys of a player who left, or who has put theirs away */
  remove(id: string): void;
  /**
   * takes `hits` hits on this player's plane from another player's gun `gun` firing `ammo` (sim/toy-hits.ts), its damage
   * only when `damages`; returns whether they shot it down
   */
  struck(ammo: Ammo, gun: Pick<GunPart, 'sizeK' | 'damage'>, hits: number, seed: number, damages: boolean): boolean;
  /** tells this player what happened in a fight */
  toast(line: string): void;
}

/** What the session reads from the game. */
export interface SessionDeps {
  transport: Transport;
  /** this computer's clock (ms); it only has to run evenly, and is never compared with another computer's */
  clock: () => number;
  /** this player now, or the car they drive; `t`, `car` and `on` are filled in here */
  local(): Omit<Snapshot, 't' | 'car' | 'on'>;
  /** writes where this frame draws the car `c`: between its last two steps for the one this player drives */
  drawnAt: (c: Car, out: { x: number; z: number; h: number }) => void;
  /** the car that carries this player on foot, and how far above where they stand on it they are (m) */
  carrier: () => { car: Car; above: number } | null;
  remotes: RemoteView;
  cars: Omit<SharedCarsDeps, 'me' | 'hosting' | 'send'>;
  /** the RC toys, once their code has loaded */
  toys?: ToyRoom;
  /** the rules this player sets for a room they host; the defaults when left out */
  rules?: RoomRules;
  /** the game's events that reach the room, out with the snapshots and in from the others' (net/room-events.ts) */
  events?: Pick<RoomEvents, 'toSend' | 'received' | 'forget'>;
  /** this player's own gun builds, out with the snapshots, and the others', in (net/room-guns.ts) */
  guns?: { mine(): ReadonlyMap<WeaponId, GunBuild>; friends: Pick<FriendGunBuilds, 'heard' | 'forget'> };
}

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const within = (v: unknown, max: number) => isNum(v) && Math.abs(v as number) <= max;
const isStr = (v: unknown) => typeof v === 'string' && v.length < 80;
const isSeq = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= MAX_SEQ;
const isColor = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isLook = (l: CarLook) =>
  !!l &&
  typeof l.type === 'string' &&
  DRIVEN_TYPES.includes(l.type as CarType) &&
  (l.model === null || isStr(l.model)) &&
  isColor(l.color);
const isDmg = (v: unknown) => isNum(v) && (v as number) >= 0 && (v as number) <= DMG_MAX;
const isPose = (p: { x: number; z: number; h: number }) =>
  !!p && within(p.x, MAX_POS_M) && within(p.z, MAX_POS_M) && within(p.h, MAX_ANGLE_RAD);
const isRef = (c: Snapshot['car']) => !!c && isStr(c.id) && isDmg(c.dmg) && isLook(c.look);
const isOn = (o: OnCar) =>
  !!o &&
  isStr(o.id) &&
  within(o.x, MAX_ON_CAR_M) &&
  within(o.z, MAX_ON_CAR_M) &&
  within(o.y, MAX_HEIGHT_M) &&
  within(o.h, MAX_ANGLE_RAD);
const TOY_SLOTS: readonly string[] = Object.values(ToySlot),
  TOY_KINDS: readonly unknown[] = Object.values(ToyKind);
// a build as part ids, one to a slot, and the ammo its guns are loaded with: whether the parts make a toy, and the guns
// fire the ammo, is the receiver's to work out (remote-toys.ts)
const AMMO_KEY = 'ammo' satisfies keyof ToyBuild;
const isBuild = (b: unknown) =>
  !!b &&
  typeof b === 'object' &&
  !Array.isArray(b) &&
  Object.entries(b).every(([slot, id]) => (TOY_SLOTS.includes(slot) || slot === AMMO_KEY) && isStr(id));
const isToyCar = (c: ToyCarState) =>
  isPose(c) && within(c.v, MAX_SPEED_MS) && isDmg(c.dmg) && (c.build === undefined || isBuild(c.build)); // sent now and then
const AMMO_IDS: readonly unknown[] = AMMOS.map(a => a.id);
const isShare = (v: unknown) => isNum(v) && (v as number) >= 0 && (v as number) <= 1;
const isToyPlane = (p: ToyPlaneState) =>
  isPose(p) &&
  within(p.y, MAX_HEIGHT_M) &&
  within(p.pitch, MAX_TILT_RAD) &&
  within(p.roll, MAX_TILT_RAD) &&
  (p.v === undefined || within(p.v, MAX_SPEED_MS)) && // a tab from before the plane's guns sends neither, read as 0
  typeof p.motor === 'boolean' &&
  typeof p.broken === 'boolean' &&
  (p.shots === undefined || isSeq(p.shots)) &&
  (p.wear === undefined || isShare(p.wear)) && // nor what shots did to it
  (p.paint === undefined || isShare(p.paint)) &&
  (p.paintAmmo === undefined || p.paintAmmo === null || AMMO_IDS.includes(p.paintAmmo)) &&
  (p.downedBy === undefined || isStr(p.downedBy)) &&
  (p.immune === undefined || typeof p.immune === 'boolean') &&
  (p.hitsOn === undefined || isHitsOn(p.hitsOn, MAX_SEATS)) &&
  (p.build === undefined || isBuild(p.build));
const isToyHeli = (c: ToyHeliState) =>
  isPose(c) &&
  within(c.y, MAX_HEIGHT_M) &&
  within(c.pitch, MAX_TILT_RAD) &&
  within(c.roll, MAX_TILT_RAD) &&
  within(c.aim, MAX_AIM_RAD) &&
  isShare(c.rotor) &&
  typeof c.broken === 'boolean' &&
  isSeq(c.shots) &&
  isSeq(c.missiles) &&
  typeof c.home === 'boolean' &&
  (c.build === undefined || isBuild(c.build));
const isToys = (t: Toys) =>
  !!t &&
  Number.isInteger(t.seat) &&
  t.seat >= 0 &&
  t.seat < MAX_SEATS &&
  (t.remote === null || TOY_KINDS.includes(t.remote)) &&
  isToyCar(t.car) &&
  isToyPlane(t.plane) &&
  (t.heli === undefined || isToyHeli(t.heli)); // a tab from before the helicopter travelled sends none
const isSnap = (s: Snapshot) =>
  isPose(s) &&
  isNum(s.t) &&
  within(s.vh, MAX_ANGLE_RAD) &&
  within(s.v, MAX_SPEED_MS) &&
  within(s.y, MAX_HEIGHT_M) &&
  within(s.phase, 1e9) &&
  typeof s.hidden === 'boolean' &&
  (s.car === null || isRef(s.car)) &&
  (s.on === undefined || s.on === null || isOn(s.on)) && // an older build sends none
  (s.toys === undefined || s.toys === null || isToys(s.toys)); // nor does one whose toys haven't loaded
const isResting = (r: RestingCar) =>
  isPose(r) &&
  isStr(r.id) &&
  typeof r.gone === 'boolean' &&
  isDmg(r.dmg) &&
  isLook(r.look) &&
  (r.standIn === undefined || r.standIn === true);
const isEnter = (e: Enter) => isPose(e) && isSeq(e.seq) && isRef(e.car);
const isExit = (x: Exit) =>
  !!x &&
  isSeq(x.seq) &&
  (x.rest === null || isResting(x.rest)) &&
  (x.replacement === undefined || isResting(x.replacement));
const isPairs = (v: unknown, second: (v: unknown) => boolean) =>
  Array.isArray(v) &&
  v.length <= MAX_CARS &&
  v.every(p => Array.isArray(p) && p.length === 2 && isStr(p[0]) && second(p[1]));
const isDrivers = (d: Drivers) => !!d && isPairs(d.table, isStr) && isPairs(d.settled, isSeq);
// What a peer sends is input from outside: only whole messages with numbers in range and known car types get in.
const valid = (m: Message) =>
  !!m &&
  typeof m === 'object' &&
  (m.snap === undefined || isSnap(m.snap)) &&
  (m.cars === undefined || (Array.isArray(m.cars) && m.cars.length <= MAX_CARS && m.cars.every(isResting))) &&
  (m.enter === undefined || isEnter(m.enter)) &&
  (m.exit === undefined || isExit(m.exit)) &&
  (m.drivers === undefined || isDrivers(m.drivers)) &&
  (m.rules === undefined || isRoomRules(m.rules));

/**
 * A player shown: their snapshots, when one last came (ms, this clock), the delays of the last few, and where this
 * frame draws them.
 */
type Shown = {
  buffer: SnapshotBuffer;
  out: Snapshot;
  drawn: boolean; // whether `out` holds this frame's place
  snapAt: number;
  delays: { at: number; ms: number }[];
  delay: number;
  at: { x: number; z: number }; // where the newest snapshot put them, which a request for a car is checked against
  seat: number | null; // the stand their toys belong to, as their newest snapshot says; null without toys
  carBuild: ToyBuild | undefined; // the builds of their toys last heard: they come now and then, not in every snapshot
  planeBuild: ToyBuild | undefined;
  heliBuild: ToyBuild | undefined;
};

/** Where a player is drawn this frame (m), their speed (m/s) along vh (rad, 0 north), and the car they drive. */
export interface DrawnPlayer {
  x: number;
  z: number;
  v: number;
  vh: number;
  car: Car | null;
}

/** This player in a room. `update` runs every frame. */
export class Session {
  private readonly g: SessionDeps;
  private readonly cars: SharedCars;
  private readonly drawn = { x: 0, z: 0, h: 0 }; // where this frame draws a rider's car
  private readonly drawnOne: DrawnPlayer = { x: 0, z: 0, v: 0, vh: 0, car: null }; // drawnPlayer's answer
  private readonly shown = new Map<string, Shown>();
  private readonly heard = new Map<string, number>(); // when each other player last sent anything (ms, this clock)
  private readonly welcomed = new Set<string>(); // as the host: the guests told the whole table and every car
  // as the host: until when (ms, this clock) each player who came in may hand over the cars they left while alone
  private readonly handoverUntil = new Map<string, number>();
  private host: string; // the room's host as last read from the transport: this player while they host
  // As the host: what to tell the guests next, kept while a message sent just now holds it back (reply). Only the newest
  // word on each car, and the newest drivers table, which names the last request settled of each guest
  private readonly carsDue = new Map<string, RestingCar>();
  private driversDue: Drivers | null = null;
  private welcomeDue = false; // someone new is to hear the room's rules with it
  private replyAt = Number.NEGATIVE_INFINITY; // this clock from when the next may go
  // the cars the guests have heard of and not heard sold, but for the village's own: a car taken and sold before any
  // word of it went out is no news to them, so cars made and sold without end can't fill carsDue
  private readonly told = new Set<string>();
  private sendIn = 0;
  private readonly builds = new BuildSender(); // which of this player's toys' builds go out with a snapshot
  private readonly gunBuilds = new GunBuildSender(); // and which of their gun builds
  private readonly seatMovedBy = new Map<string, number>(); // peer id to this clock when their claim last moved this player's toys
  private lastFrame: number; // this clock at the last update
  private readonly stepSnap = blankSnapshot(); // where a step samples a player, for their car
  private ownRules: RoomRules; // the rules this player sets while they host
  private hostRules: RoomRules = { ...DEFAULT_ROOM_RULES }; // the host's, as last heard, while they don't
  private rulesLeft = 0; // as the host: snapshots that still carry the rules since they changed
  private rulesSentAt = Number.NEGATIVE_INFINITY; // as the host: this clock when a snapshot last carried them
  private rulesAt = Number.NEGATIVE_INFINITY; // the host's time (ms) of the snapshot whose rules were last taken
  private readonly fights: ToyFights | null; // the planes' fights, with the toys

  constructor(g: SessionDeps) {
    this.g = g;
    const { transport } = g;
    this.lastFrame = g.clock();
    this.host = transport.host;
    this.cars = new SharedCars({
      ...g.cars,
      me: transport.me,
      hosting: () => this.hosting,
      send: m => (this.hosting ? this.reply(m) : this.send(m, true)),
    });
    this.ownRules = { ...DEFAULT_ROOM_RULES, ...g.rules };
    const { toys } = g;
    this.fights = toys
      ? new ToyFights({
          me: transport.me,
          plane: () => toys.local()?.plane ?? null,
          struck: (ammo, gun, hits, seed, damages) => toys.struck(ammo, gun, hits, seed, damages),
          damages: () => this.rules.toyHits === ToyHits.DAMAGE,
          seatOf: id => this.shown.get(id)?.seat ?? null,
          toast: line => toys.toast(line),
        })
      : null;
    transport.receive = this.receive;
    transport.left = this.left;
  }

  /** how many other players are shown */
  get peers() {
    return this.shown.size;
  }

  /** Whether `c` is one of the village's own cars, shared in the room: the far-car clearing leaves those (#1404). */
  isVillageCar(c: Car) {
    return this.cars.isVillageCar(c);
  }

  /**
   * Where this frame draws the player `id` (their car, when they drive one), their speed and its line as their
   * snapshots say, and the car; null while they aren't drawn: not heard yet, or inside. Written over by the next call.
   */
  drawnPlayer(id: string): Readonly<DrawnPlayer> | null {
    const peer = this.shown.get(id);
    if (!peer?.drawn || peer.out.hidden) return null;
    const { out } = peer,
      car = out.car ? this.cars.carWithId(out.car.id) : null,
      at = this.drawnOne;
    at.x = car ? car.x : out.x;
    at.z = car ? car.z : out.z;
    at.v = out.v;
    at.vh = out.vh;
    at.car = car;
    return at;
  }

  /** whether this player is the room's host */
  get hosting() {
    return this.host === this.g.transport.me;
  }

  /** The rules the room plays by: this player's own while they host, else the host's as last heard. */
  get rules(): Readonly<RoomRules> {
    return this.hosting ? this.ownRules : this.hostRules;
  }

  /**
   * Sets the room's rules, as its host, and tells every guest with the next snapshots. A guest's are refused: the
   * host's word is the room's.
   */
  setRules(r: RoomRules): boolean {
    if (!this.hosting) return false;
    this.ownRules = { ...r };
    this.rulesLeft = RULES_REPEATS;
    return true;
  }

  /**
   * A shot of this player's plane hit the plane of the player `to`, as drawn here: counted, and told to them with the
   * next snapshots. Refused (false) while this player's own plane is shot down.
   */
  toyHit(to: string, ammo: AmmoId): boolean {
    return this.fights?.shot(to, ammo, this.g.clock()) ?? false;
  }

  // rounded on the way out, in the copy sent: this player goes on with its own numbers as they are
  private send({ snap, ev, ...cars }: Message, reliable: boolean) {
    const m: Message = sentCarMessage(cars);
    if (snap) m.snap = sentSnapshot(snap);
    if (ev) m.ev = ev;
    this.g.transport.send(m, reliable);
  }

  // as the host: has the guests hear `m`, with the next message to them (sendReplies)
  private reply({ cars = [], drivers }: CarMessage) {
    for (const r of cars) {
      if (r.gone && !this.told.has(r.id) && !this.cars.isSeeded(r.id)) this.carsDue.delete(r.id);
      else this.carsDue.set(r.id, r);
    }
    if (drivers) this.driversDue = drivers;
  }

  // As the host: tells the guests what is due, all of it at once so a car's place never comes after who drives it now,
  // and holds the next back for as long as this many messages may take
  private sendReplies(clock: number) {
    const { driversDue: drivers, carsDue, told } = this;
    if (clock < this.replyAt || (!drivers && !carsDue.size)) return;
    const out: Message[] = pieces([...carsDue.values()]).map(cars => ({ cars }));
    if (drivers) out.push({ drivers });
    // the room's rules ride the welcome, in a room with the toys: they are the toys' rules
    if (this.welcomeDue && this.g.toys) out[0].rules = this.ownRules;
    for (const m of out) this.send(m, true);
    for (const r of carsDue.values()) r.gone ? told.delete(r.id) : told.add(r.id);
    for (const [id] of drivers?.table ?? []) told.add(id);
    this.replyAt = clock + out.length * REPLY_GAP_MS;
    this.forgetReplies();
  }

  private forgetReplies() {
    this.carsDue.clear();
    this.driversDue = null;
    this.welcomeDue = false;
  }

  // The room's host is who the connector says made it (Transport.host): this player follows them, and hosts while alone
  private follow(id: string) {
    if (id === this.host) return;
    const wasHosting = this.hosting;
    this.host = id;
    this.forgetReplies(); // another room's
    this.told.clear();
    this.rulesAt = Number.NEGATIVE_INFINITY; // another host's snapshots run on another clock
    this.welcomed.clear();
    if (this.hosting) {
      // a guest whose host left plays on alone by the room's rules as they were
      if (!wasHosting) this.ownRules = { ...this.hostRules };
      this.cars.becomeHost(new Set(this.heard.keys()));
    } else this.cars.becomeGuest();
  }

  private receive = (from: string, data: unknown) => {
    const m = data as Message,
      { me } = this.g.transport;
    if (!isStr(from) || from === me || !valid(m)) return;
    const clock = this.g.clock();
    this.follow(this.g.transport.host);
    const last = this.heard.get(from);
    this.heard.set(from, clock);
    if (last === undefined) this.handoverUntil.set(from, clock + HANDOVER_MS);
    // the host is back after a silence, in which a request of this player's may have been lost
    else if (from === this.host && clock - last > SILENT_MS) this.cars.askHost();
    if (this.hosting) {
      if (!this.welcomed.has(from)) {
        this.welcomed.add(from);
        // all of it, sales too: a guest back from a silence may have missed one
        for (const { cars, drivers } of this.cars.welcome()) {
          for (const r of cars ?? []) this.carsDue.set(r.id, r);
          if (drivers) this.driversDue = drivers;
        }
        this.welcomeDue = true;
      }
      const handingOver = clock <= (this.handoverUntil.get(from) ?? -Infinity);
      this.cars.fromGuest(from, m, this.shown.get(from)?.at ?? null, handingOver);
    } else if (from === this.host) this.cars.fromHost(m);
    if (m.rules && from === this.host && !this.hosting) this.hostRulesFrom(m.rules, m.snap ? m.snap.t : null);
    // a build is taken from a snapshot newer than any before it: one that came late is older than those kept
    const newer = !!m.snap && this.snapshot(from, m.snap, clock);
    if (newer && m.guns !== undefined) this.g.guns?.friends.heard(from, m.guns);
    if (m.ev !== undefined) this.g.events?.received(from, m.ev, clock);
    if (this.hosting) this.sendReplies(clock); // here too: a host in the background answers though its frames stopped
  };

  // The host's rules, from a snapshot sent at `t` on their clock, or from the welcome (`t` null). Snapshots go on a
  // channel that may reorder them: a late one's rules are older than those already taken, and are left. The welcome's
  // are taken only before any snapshot's
  private hostRulesFrom(rules: RoomRules, t: number | null) {
    if (t === null ? this.rulesAt !== Number.NEGATIVE_INFINITY : t <= this.rulesAt) return;
    if (t !== null) this.rulesAt = t;
    this.hostRules = { toyHits: rules.toyHits }; // the known fields only
  }

  // takes `from`'s snapshot; returns whether it is newer than any before it
  private snapshot(from: string, snap: Snapshot, clock: number): boolean {
    let peer = this.shown.get(from);
    if (!peer || snap.t < peer.buffer.newest - RESTART_MS) {
      peer = {
        buffer: new SnapshotBuffer(),
        out: blankSnapshot(),
        drawn: false,
        snapAt: 0,
        delays: [],
        delay: 0,
        at: { x: snap.x, z: snap.z },
        seat: null,
        carBuild: undefined,
        planeBuild: undefined,
        heliBuild: undefined,
      };
      // someone new gets the builds with the next snapshot, not up to BUILD_REFRESH_MS later; one who reloaded, with the
      // next refresh, so a peer that keeps restarting can't have them sent with every snapshot
      if (!this.shown.has(from)) {
        this.builds.refresh();
        this.gunBuilds.refresh();
      }
      this.shown.set(from, peer);
    }
    peer.snapAt = clock;
    const { delays } = peer;
    delays.push({ at: clock, ms: clock - snap.t });
    while (delays.length > DELAYS_KEPT || (delays.length > 1 && clock - delays[0].at > DELAY_WINDOW_MS)) delays.shift();
    let delay = Infinity;
    for (const d of delays) delay = Math.min(delay, d.ms);
    peer.delay = delay;
    const newer = snap.t > peer.buffer.newest;
    if (newer) {
      peer.at = { x: snap.x, z: snap.z };
      peer.seat = snap.toys ? snap.toys.seat : null;
    }
    const { toys } = snap;
    if (toys) {
      toys.plane.v ??= 0; // from a tab before the plane's guns: no airspeed, and no shots
      toys.plane.shots ??= 0;
      toys.plane.wear ??= 0; // and from one before the fights, no wear or paint
      toys.plane.paint ??= 0;
      toys.plane.paintAmmo ??= null;
      // a build that came is kept, unless an older one came late; one that didn't come is the last kept
      if (toys.car.build && newer) peer.carBuild = toys.car.build;
      else toys.car.build = peer.carBuild;
      if (toys.plane.build && newer) peer.planeBuild = toys.plane.build;
      else toys.plane.build = peer.planeBuild;
      if (toys.heli) {
        if (toys.heli.build && newer) peer.heliBuild = toys.heli.build;
        else toys.heli.build = peer.heliBuild;
      }
      // the hits their plane's guns landed: only from a newer snapshot, checked against their plane as drawn here
      if (newer) this.fights?.hitBy(from, toys.plane, peer.out.toys?.plane ?? null, toys.plane.build, clock);
    }
    peer.buffer.push(snap);
    // a guest's requests for cars that waited for where they are
    if (newer && this.hosting) this.cars.seen(from, peer.at, clock <= (this.handoverUntil.get(from) ?? -Infinity));
    return newer;
  }

  // the player left the room, which ends with its host: the others are gone with them, and this player hosts alone
  private left = (peer: string) => {
    for (const id of peer === this.host ? [...this.heard.keys()] : [peer]) {
      this.drop(id);
      this.g.events?.forget(id);
      this.g.guns?.friends.forget(id);
    }
    this.follow(this.g.transport.host);
  };

  // the player is gone from the room, or silent for SILENT_MS. Their event counts stay (forgotten only when they leave):
  // a tab hidden partway through an event's EVENT_REPEATS sends the rest when it comes back, and a page loaded again
  // is a new peer anyway (net/room-events.ts)
  private drop(peer: string) {
    this.heard.delete(peer);
    this.welcomed.delete(peer);
    this.handoverUntil.delete(peer);
    this.seatMovedBy.delete(peer);
    this.fights?.drop(peer);
    this.hide(peer);
    this.cars.remove(peer);
  }

  // the player is not seen any more; the car they drove stays where it stands
  private hide(peer: string) {
    if (!this.shown.delete(peer)) return;
    this.g.remotes.remove(peer);
    this.g.toys?.remove(peer);
  }

  /** Leaves the room: hears nothing more, and takes the others away, letting go of the cars they drove. */
  leave() {
    const { transport } = this.g;
    transport.receive = () => {};
    transport.left = () => {};
    transport.close();
    for (const id of [...this.heard.keys()]) {
      this.drop(id);
      this.g.events?.forget(id);
      this.g.guns?.friends.forget(id);
    }
    this.g.toys?.seat(0); // alone again: the toys belong to the first stand
  }

  /**
   * One frame: sends when it is time, and shows the others. Snapshots go out on this computer's clock, not the
   * game's: below 15 frames a second the game's time runs slower than the clock, and the others count a player
   * silent for SILENT_MS on theirs.
   */
  update() {
    const { g, cars } = this,
      clock = g.clock(),
      // never below 0: a computer's clock set back would otherwise hold the next snapshot back as far
      dt = Math.max(0, clock - this.lastFrame) / 1000;
    this.lastFrame = clock;
    this.sendIn -= dt;
    if (this.sendIn <= 0) {
      this.sendIn = 1 / SEND_HZ;
      if (g.toys) this.keepSeat(g.toys, clock); // before the toys are read, so they go out at their new stand
      const me = g.local(),
        car = cars.local(),
        snap: Snapshot = { ...me, car, on: car ? null : this.onCar(me), t: clock },
        toys = g.toys?.local(),
        ev = g.events?.toSend(),
        guns = g.guns && this.gunBuilds.toSend(g.guns.mine(), clock);
      if (toys) {
        snap.toys = this.builds.toSend(toys, clock);
        snap.toys.plane.hitsOn = this.fights?.hitsOn(clock);
        snap.toys.plane.downedBy = this.fights?.downedBy();
      }
      if (this.hosting && g.toys && (this.rulesLeft > 0 || clock - this.rulesSentAt >= RULES_REFRESH_MS)) {
        this.rulesLeft = Math.max(0, this.rulesLeft - 1);
        this.rulesSentAt = clock;
        this.send({ snap, rules: this.ownRules, ev, guns }, false);
      } else this.send({ snap, ev, guns }, false);
    }
    this.follow(g.transport.host);
    // not the host: nobody takes their place while they are away (a locked phone), and what they settled stands
    for (const [id, at] of this.heard) if (clock - at > SILENT_MS && id !== this.host) this.drop(id);
    if (this.hosting) this.sendReplies(clock);
    for (const [id, peer] of this.shown) {
      if (clock - peer.snapAt > SILENT_MS) {
        this.hide(id);
        continue;
      }
      peer.drawn = peer.buffer.sample(clock - peer.delay - INTERP_DELAY_MS, peer.out);
    }
    // then the players, on the cars as this frame draws them (stepCars moves the others' cars): a rider goes on their
    // car there, which is where the car is now for its driver, and as far in the past as its driver's snapshots for
    // everyone else
    for (const [id, { drawn, out }] of this.shown) {
      if (!drawn) continue;
      const carrier = out.on && this.cars.carWithId(out.on.id);
      if (out.on && carrier) {
        g.drawnAt(carrier, this.drawn);
        fromCarFrame(out.on, this.drawn, out);
      }
      g.remotes.show(id, out);
      if (out.toys) {
        g.toys?.show(id, out.toys, out);
        this.fights?.drawn(id, out.toys.plane, out.toys.seat, clock);
      } else g.toys?.remove(id);
    }
  }

  /**
   * One fixed step, before the game's rules: puts each car another player drives where their snapshots have it at `at`,
   * the time this step stands for (ms, on `clock`'s time). On the steps, not the frames, so the car moves on the same
   * clock as everything it carries: this player standing on its roof is carried by it once a step (player.ts carry),
   * and both are drawn between their last two steps. Moved once a frame, at the frame's time, the car rocked under its
   * rider by the frame's share of a step.
   */
  stepCars(at: number) {
    const clock = this.g.clock(),
      snap = this.stepSnap;
    for (const [id, peer] of this.shown) {
      if (clock - peer.snapAt > SILENT_MS) continue; // update hides them
      // The buffer writes a rider's place and the toys into objects of its own, which peer.out shares: this sample
      // leaves the step's in them until update samples the frame's. Only the fights read them in between, as a
      // snapshot comes, and a frame off is nothing to them
      if (peer.buffer.sample(at - peer.delay - INTERP_DELAY_MS, snap)) this.cars.show(id, snap);
    }
  }

  // moves this player's toys to another stand when another player holds theirs and comes first (toys.ts pickSeat), at
  // most once every SEAT_HOLD_MS for the same player: a claim by another one moves them at once, so no two stay on one
  private keepSeat(toys: ToyRoom, clock: number) {
    const mine = toys.local()?.seat;
    if (mine === undefined) return;
    const held: [string, number][] = [];
    for (const [id, { seat }] of this.shown) if (seat !== null) held.push([id, seat]);
    const me = this.g.transport.me,
      holder = seatHolder(me, mine, held, this.host);
    if (!holder || clock - (this.seatMovedBy.get(holder) ?? Number.NEGATIVE_INFINITY) < SEAT_HOLD_MS) return;
    const seat = pickSeat(me, mine, held, this.host);
    if (seat === mine) return;
    this.seatMovedBy.set(holder, clock);
    toys.seat(seat);
  }

  // where this player is on the car that carries them, when the room shares that car: traffic isn't shared, so on it
  // they are sent only by where they are
  private onCar(me: { x: number; z: number; h: number }) {
    const held = this.g.carrier(),
      id = held && this.cars.idOf(held.car);
    return id ? toCarFrame(me, held.car, id, held.above) : null;
  }
}
