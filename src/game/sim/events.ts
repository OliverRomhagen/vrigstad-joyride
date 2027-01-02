// The game's events (#367): named things that happened, in the past tense, which the rules raise and anything else
// listens to: the HUD, the sounds, the Log, the room (#1305) and later the village's paper (#3033). A new reaction to
// something is a listener in its own module, not an edit to the rule where it happens (ARCHITECTURE.md, "Commands in,
// events out"). Plain data, no DOM: an event's payload is what a peer would be sent.
//
// An event raised during a step is queued and delivered after it (the loop flushes after each step, and at the start of
// each frame for what a command raised between frames), so a listener never changes the step that raised it.
//
// The room sends events on (net/room-events.ts, #1305), so their names and payloads are part of the protocol. A relay room is already one
// build (its address holds the build, net/relay-protocol.ts), but a WebRTC room is not: renaming an event, or changing
// what a field means, then bumps the join code's CODE_PREFIX (net/webrtc-transport.ts). A payload is ids and numbers,
// every number finite, and small (EVENT_MAX_BYTES): events ride in their owner's message of each tick, never in one of
// their own. A string field that is only this game's own to read says so in its declaration's `localOnly`.

import { AMMOS, type AmmoId } from './ammo';
import { RadioEvent } from './police-radio';
import { NoiseKind } from './senses';
import { WEAPONS, type WeaponId } from './shots';

/**
 * Who sees an event in a multiplayer room. Declared for every event, with no default: a room is one village (#737), so
 * `ROOM` is the usual answer, and an `OWN` event says beside it why only its player sees it. Seeing isn't changing: a
 * listener gets only this game's own events (GameEvents.on); one that only shows or plays something happening in the
 * village may ask for a friend's too (`{ peers: true }`), and one that changes a player's own state (their wallet, their
 * bag) or shows it as theirs (their stars on the HUD, their Gripen! card) never asks.
 */
export const Reach = {
  /** everyone in the room: the room's code sends it on by itself, and a friend's reaches your listeners, marked with their origin */
  ROOM: 'room',
  /** only the player it happened to, such as money into their own wallet */
  OWN: 'own',
} as const;
type Reach = (typeof Reach)[keyof typeof Reach];

/** Where an event came from: this game, or a peer in the room (net/room-events.ts), whose events are never sent on again. */
export const EventOrigin = {
  LOCAL: 'local',
  /** another player's game: the listener gets their id beside it, from the transport, never from the event */
  PEER: 'peer',
} as const;
type EventOrigin = (typeof EventOrigin)[keyof typeof EventOrigin];

/** The most one event's payload may take as JSON (bytes). #1305 plans up to eight a tick, in the owner's message beside its cars. */
export const EVENT_MAX_BYTES = 256;

/** A star was added to your wanted level (police.ts, Wanted.addStar). */
export interface StarAdded {
  /** the wanted level after it, 1 to 3 */
  readonly stars: number;
  /**
   * why, as your toast says it (what was shouted, then what happened, in English UI); none for a star that comes
   * without a word. Only this game's own toast reads it (`localOnly`), so the room is sent the star without it: it
   * becomes a reason's id, and the event gets where it happened, so that a friend's game can write its own line (#1305)
   */
  readonly why?: string;
  /** the police radio's moment that answers it (police-radio.ts): each game rolls its own line for it */
  readonly radio: RadioEvent;
}

/** Gripen! The police caught you (actions.ts, Actions.busted): fined and dropped off at Torget. */
export interface Caught {
  /** the stars you had, already cleared */
  readonly stars: number;
  /** the fine paid (kr), 0 when you had nothing */
  readonly fineKr: number;
  /** where you were caught (m, whole metres): the radio names its street, though you are at Torget by the time it's heard */
  readonly x: number;
  readonly z: number;
}

/**
 * A player fired one or more shots of a weapon: seen and heard by the others in a room, who draw them (net/room-shots.ts)
 * and take no harm from them yet. An automatic weapon fires far more shots a second than a room sends events, so one
 * event holds every pull of the trigger in a short stretch (net/room-shots.ts SHOT_EVENT_GAP_MS): the first, the last,
 * and how many fired evenly between them. A single shot is one event with `shots` 1. Where each left is measured from
 * where the player's snapshot puts them (their car's middle, when they drive), so the others fire it from where they
 * draw them, which is a little in the past.
 */
export interface ShotFired {
  /** the weapon, as its default build: a player's own build from the gun bench is drawn as its gun as it comes */
  readonly weapon: WeaponId;
  /** the ammo it fired, for its colour and its splat */
  readonly ammo: AmmoId;
  /**
   * how loud it is at the muzzle: QUIET_SHOT when its build has a suppressor (Weapon.suppressed), which makes no bang
   * and no puff, at the others' as at its player's. Until a build travels with it, the gun as it comes is drawn (#3035)
   */
  readonly noise: ShotNoise;
  /** the pulls of the trigger, 1 to SHOTS_PER_EVENT_MAX: each fires its weapon's pellets */
  readonly shots: number;
  /** ms from the first to the last, 0 for one, at most SHOT_SPAN_MAX_MS */
  readonly spanMs: number;
  /**
   * where the first left (m, to 0.1 m, within SHOT_FROM_MAX_M): east and south of the player as their snapshot has
   * them, and up from the ground under them; and which way it was aimed: yaw from north, as a car's heading, and pitch
   * above the horizon (rad, to 0.001)
   */
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  readonly yaw: number;
  readonly pitch: number;
  /** the same for the last; the ones between are drawn between the two */
  readonly endDx: number;
  readonly endDy: number;
  readonly endDz: number;
  readonly endYaw: number;
  readonly endPitch: number;
}

/** The noises a shot makes at its muzzle (senses.ts NoiseKind): a shot's, or a suppressed one's. */
export type ShotNoise = typeof NoiseKind.SHOT | typeof NoiseKind.QUIET_SHOT;

/** Every event's payload, by its name (kebab-case, past tense). */
export interface GameEventPayloads {
  'star-added': StarAdded;
  caught: Caught;
  'shot-fired': ShotFired;
}
export type GameEventName = keyof GameEventPayloads;

/** What every event declares. */
interface EventDeclaration<K extends GameEventName> {
  readonly reach: Reach;
  /** the payload's string fields only this game reads, such as UI text, which the room isn't sent (net/room-events.ts); any other string is an id */
  readonly localOnly?: readonly (keyof GameEventPayloads[K] & string)[];
  /**
   * A peer's payload, checked field by field and built again from the known fields only, or null when a field is
   * missing or out of range: what another player sends is input from outside (as net/session.ts checks a snapshot).
   * Only for a `ROOM` event: the others are never sent.
   */
  readonly read?: (p: Record<string, unknown>) => GameEventPayloads[K] | null;
}

const MOST_STARS = 3; // police.ts MAX_STARS, which this sim module can't import: police.ts imports it
const AT_MAX_M = 5000; // a place a peer names lies within this of the origin (m): the world is 2.6 km across
const FINE_MAX_KR = 10_000_000;
const RADIO_EVENTS: ReadonlySet<unknown> = new Set(Object.values(RadioEvent));
const isWhole = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isWithin = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** The most pulls of the trigger one `shot-fired` holds: a minigun fires about eleven in its stretch (net/room-shots.ts). */
export const SHOTS_PER_EVENT_MAX = 32;
/** The longest stretch one `shot-fired` covers (ms): more than its sender's stretch, for a slow frame. */
export const SHOT_SPAN_MAX_MS = 1000;
const SHOT_NOISES: ReadonlySet<unknown> = new Set<ShotNoise>([NoiseKind.SHOT, NoiseKind.QUIET_SHOT]);
const WEAPON_IDS: ReadonlySet<unknown> = new Set(WEAPONS.map(w => w.id)),
  AMMO_IDS: ReadonlySet<unknown> = new Set(AMMOS.map(a => a.id));
// π and π/2, rounded up to the milliradian the sender rounds an aim to: it sends yaw within -π..π
const YAW_MAX_RAD = Math.ceil(Math.PI * 1000) / 1000,
  PITCH_MAX_RAD = Math.ceil((Math.PI / 2) * 1000) / 1000;
/** The farthest a shot leaves from its player (m), each way: a muzzle is within a few metres of them, or of their car's middle. */
export const SHOT_FROM_MAX_M = 50;
const isFrom = (x: unknown, y: unknown, z: unknown) =>
  isWithin(x, -SHOT_FROM_MAX_M, SHOT_FROM_MAX_M) &&
  isWithin(y, -SHOT_FROM_MAX_M, SHOT_FROM_MAX_M) &&
  isWithin(z, -SHOT_FROM_MAX_M, SHOT_FROM_MAX_M);
const isAim = (yaw: unknown, pitch: unknown) =>
  isWithin(yaw, -YAW_MAX_RAD, YAW_MAX_RAD) && isWithin(pitch, -PITCH_MAX_RAD, PITCH_MAX_RAD);

/** Every event, declared once: a new one doesn't typecheck until it is here, with its reach. */
export const GAME_EVENTS = {
  'star-added': {
    reach: Reach.ROOM,
    localOnly: ['why'],
    read: p =>
      isWhole(p.stars, 1, MOST_STARS) && RADIO_EVENTS.has(p.radio)
        ? { stars: p.stars, radio: p.radio as RadioEvent }
        : null,
  },
  caught: {
    reach: Reach.ROOM,
    read: p =>
      isWhole(p.stars, 0, MOST_STARS) &&
      isWhole(p.fineKr, 0, FINE_MAX_KR) &&
      isWhole(p.x, -AT_MAX_M, AT_MAX_M) &&
      isWhole(p.z, -AT_MAX_M, AT_MAX_M)
        ? { stars: p.stars, fineKr: p.fineKr, x: p.x, z: p.z }
        : null,
  },
  'shot-fired': {
    reach: Reach.ROOM,
    read: p =>
      WEAPON_IDS.has(p.weapon) &&
      AMMO_IDS.has(p.ammo) &&
      SHOT_NOISES.has(p.noise) &&
      isWhole(p.shots, 1, SHOTS_PER_EVENT_MAX) &&
      isWhole(p.spanMs, 0, SHOT_SPAN_MAX_MS) &&
      isFrom(p.dx, p.dy, p.dz) &&
      isAim(p.yaw, p.pitch) &&
      isFrom(p.endDx, p.endDy, p.endDz) &&
      isAim(p.endYaw, p.endPitch)
        ? {
            weapon: p.weapon as WeaponId,
            ammo: p.ammo as AmmoId,
            noise: p.noise as ShotNoise,
            shots: p.shots,
            spanMs: p.spanMs,
            dx: p.dx as number,
            dy: p.dy as number,
            dz: p.dz as number,
            yaw: p.yaw as number,
            pitch: p.pitch as number,
            endDx: p.endDx as number,
            endDy: p.endDy as number,
            endDz: p.endDz as number,
            endYaw: p.endYaw as number,
            endPitch: p.endPitch as number,
          }
        : null,
  },
} as const satisfies { readonly [K in GameEventName]: EventDeclaration<K> };

/** `peer` is the id of the player whose game raised it, for an event from `EventOrigin.PEER`; undefined for this game's own. */
type Listener<K extends GameEventName> = (payload: GameEventPayloads[K], origin: EventOrigin, peer?: string) => void;

/**
 * How a listener listens: `peers` to get the room's events too, a friend's marked `EventOrigin.PEER`. Left out, it gets
 * only this game's own, so a listener that changes your state can't be reached by a friend's Gripen! by forgetting to
 * check the origin.
 */
export interface ListenOptions {
  readonly peers?: boolean;
}

/** One listener as the bus keeps it: the function, and whether it gets a peer's events. */
type Held<K extends GameEventName> = { readonly fn: Listener<K>; readonly peers: boolean };

/** The most events one flush delivers, those its listeners raise included: past it, listeners are raising each other. */
export const MAX_FLUSH_EVENTS = 1000;

/** One queued event, by its name: the pair stays matched, as emit typed it. */
type Queued = {
  [K in GameEventName]: {
    readonly name: K;
    readonly payload: GameEventPayloads[K];
    readonly origin: EventOrigin;
    readonly peer?: string;
  };
}[GameEventName];

/** The bus: rules `emit`, the loop `flush`es after each step, and listeners `on` get each event once, in the order raised. */
export class GameEvents {
  private readonly queue: Queued[] = [];
  private readonly listeners: { [K in GameEventName]?: Held<K>[] } = {};

  /** Raises an event from this game: it is delivered at the next flush, not now. */
  emit<K extends GameEventName>(name: K, payload: GameEventPayloads[K]): void {
    this.queue.push({ name, payload, origin: EventOrigin.LOCAL } as Queued);
  }

  /** An event a peer's game raised, already checked (net/room-events.ts): delivered at the next flush, with its origin. */
  receive<K extends GameEventName>(peer: string, name: K, payload: GameEventPayloads[K]): void {
    this.queue.push({ name, payload, origin: EventOrigin.PEER, peer } as Queued);
  }

  /**
   * Listens to one event, this game's own only unless `options.peers` (ListenOptions); the function it returns takes
   * the listener out again, as the console's hooks do.
   */
  on<K extends GameEventName>(name: K, listener: Listener<K>, options?: ListenOptions): () => void {
    let list = this.listeners[name] as Held<K>[] | undefined;
    if (!list) {
      list = [];
      (this.listeners as Record<K, Held<K>[]>)[name] = list;
    }
    const held: Held<K> = { fn: listener, peers: !!options?.peers };
    list.push(held);
    return () => {
      const i = list.indexOf(held);
      if (i >= 0) list.splice(i, 1);
    };
  }

  /** Events raised and not yet delivered. */
  get pending(): number {
    return this.queue.length;
  }

  /**
   * Delivers every queued event, in the order raised, and those its listeners raise after them. A listener that throws
   * doesn't stop the others: the first error is thrown again once the queue is empty, so it still shows.
   */
  flush(): void {
    if (this.queue.length === 0) return;
    let failed: { error: unknown } | null = null;
    let delivered = 0;
    while (this.queue.length > 0) {
      if (++delivered > MAX_FLUSH_EVENTS) {
        const loop = this.queue[0]?.name;
        this.queue.length = 0;
        throw new Error(`Events: over ${MAX_FLUSH_EVENTS} in one flush, listeners raise each other (${loop})`);
      }
      const event = this.queue.shift() as Queued;
      // a copy: a listener that takes itself, or another, out while this event is delivered doesn't skip the next one
      const list = this.listeners[event.name]?.slice() as Held<typeof event.name>[] | undefined;
      if (!list) continue;
      const isPeers = event.origin === EventOrigin.PEER;
      for (const { fn, peers } of list) {
        if (isPeers && !peers) continue;
        try {
          (fn as (payload: typeof event.payload, origin: EventOrigin, peer?: string) => void)(
            event.payload,
            event.origin,
            event.peer,
          );
        } catch (error) {
          failed ??= { error };
        }
      }
    }
    if (failed) throw failed.error;
  }
}
