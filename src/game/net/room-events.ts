// Multiplayer prototype (lab: multiplayer, #1305): the game's events that reach the whole room. Every event declared
// `Reach.ROOM` (sim/events.ts) that this game raises goes out with the next snapshots, by itself, so no feature needs a
// pipe of its own to the room; a peer's comes in here, is checked, and reaches the listeners marked with its origin and
// the peer's id. A peer's event is never sent on again. No three.js or DOM here.
//
// Events ride the snapshots, at most EVENTS_PER_MESSAGE in one, never in a message of their own: one message per player
// per tick, as the relay's billing wants. A snapshot may be lost, so each event goes in EVENT_REPEATS of them, as the
// room's rules do (session.ts), and the receiver keeps each one once by the sender's count of their events.
import {
  EVENT_MAX_BYTES,
  EventOrigin,
  GAME_EVENTS,
  type GameEventName,
  type GameEventPayloads,
  type GameEvents,
  Reach,
} from '#game/sim/events';
import { utf8Bytes } from './relay-protocol';

/** The most events one message carries, repeats included (#1305's budget: about 400 bytes a snapshot at most). */
export const EVENTS_PER_MESSAGE = 8;
/** How many snapshots in a row carry each event: one may be lost, as with the room's rules (session.ts RULES_REPEATS). */
export const EVENT_REPEATS = 3;
/** The most events waiting to go out: past it the oldest is dropped. A burst this big is a bug, not play. */
export const OUTBOX_MAX = 32;
/** How many of each peer's last event counts are kept, to keep each event once though it comes EVENT_REPEATS times. */
const SEEN_KEPT = 64;
const SEQ_MAX = 2 ** 31;
/**
 * How many new events a second each peer's game may raise, and in one burst: an honest player raises a few a minute,
 * so a buggy or hostile build can't flood the toasts and the radio. Past it, a peer's new events are dropped.
 */
export const PEER_EVENTS_PER_S = 4,
  PEER_EVENTS_BURST = 8;
/**
 * The most peers' events waiting in the bus for its next flush: a hidden tab takes no steps, so nothing is delivered
 * while the session still hears the others, and the bus's own cap (MAX_FLUSH_EVENTS) would throw on return.
 */
export const PEER_EVENTS_WAITING_MAX = 64;

/** What is kept of each peer: their last event counts, the highest, and their budget of new events. */
type PeerEvents = { seen: number[]; highest: number; tokens: number; at: number };

/**
 * One event as it travels: its name, the sender's count of their own events, and its payload. Every connector gives a
 * page an id of its own, so a page loaded again is a new peer, counting from 0.
 */
export type SentEvent = [name: string, seq: number, payload: Record<string, unknown>];

/** The names of the events declared `Reach.ROOM`: only these have a `read`, which a `Reach.OWN` event may leave out. */
type RoomEventName = {
  [K in GameEventName]: (typeof GAME_EVENTS)[K]['reach'] extends typeof Reach.ROOM ? K : never;
}[GameEventName];

/** The events declared to reach the room, whose `read` checks a peer's. */
const ROOM_EVENTS = (Object.keys(GAME_EVENTS) as GameEventName[]).filter(
  (name): name is RoomEventName => GAME_EVENTS[name].reach === Reach.ROOM,
);

const isRoomEvent = (name: unknown): name is RoomEventName =>
  typeof name === 'string' && ROOM_EVENTS.includes(name as RoomEventName);

/** This player's room events going out with the snapshots, and the others' coming in. */
export class RoomEvents {
  private readonly bus: Pick<GameEvents, 'on' | 'receive' | 'pending'>;
  private readonly outbox: { sent: SentEvent; left: number }[] = [];
  private seq = 0;
  private readonly byPeer = new Map<string, PeerEvents>();
  private readonly offs: (() => void)[];
  private readonly warns: (line: string) => void;
  private warned = false;

  /** `warns` tells the developer, once, that this game raised more or bigger events than the room takes: a bug. */
  constructor(bus: Pick<GameEvents, 'on' | 'receive' | 'pending'>, warns: (line: string) => void) {
    this.bus = bus;
    this.warns = warns;
    this.offs = ROOM_EVENTS.map(name =>
      bus.on(name, (payload, origin) => {
        if (origin === EventOrigin.LOCAL) this.queue(name, payload);
      }),
    );
  }

  // What the room is sent is what a peer's `read` takes, built by that same `read`: only the fields it knows, so a text
  // field nobody declared `localOnly` never leaks, such as a toast's English text
  private queue(name: RoomEventName, payload: GameEventPayloads[RoomEventName]) {
    const sent = GAME_EVENTS[name].read(payload as unknown as Record<string, unknown>);
    if (!sent) return this.warn(`${name} doesn't pass its own read`);
    const event: SentEvent = [name, this.seq, sent as unknown as Record<string, unknown>];
    this.seq = (this.seq + 1) % SEQ_MAX;
    if (utf8Bytes(JSON.stringify(event)) > EVENT_MAX_BYTES)
      return this.warn(`${name} is over ${EVENT_MAX_BYTES} bytes`);
    if (this.outbox.length >= OUTBOX_MAX) {
      this.outbox.shift();
      this.warn(`over ${OUTBOX_MAX} events waiting, the oldest dropped`);
    }
    this.outbox.push({ sent: event, left: EVENT_REPEATS });
  }

  private warn(why: string) {
    if (this.warned) return;
    this.warned = true;
    this.warns(`Room events: ${why}`);
  }

  /** The events for the snapshot going out now, oldest first, or undefined when there are none. */
  toSend(): SentEvent[] | undefined {
    if (this.outbox.length === 0) return undefined;
    const out = this.outbox.slice(0, EVENTS_PER_MESSAGE);
    for (const e of out) e.left--;
    while (this.outbox.length && this.outbox[0].left <= 0) this.outbox.shift();
    return out.map(e => e.sent);
  }

  /**
   * The events in a message from `from`, the transport's id for its sender. A list too long is dropped whole; an
   * event of a name this build doesn't know (a newer build's), too big, with a field out of range or already kept is
   * dropped alone, and the rest still count. `clockMs` is this computer's clock, which each peer's budget runs on.
   */
  received(from: string, ev: unknown, clockMs: number) {
    if (!Array.isArray(ev) || ev.length > EVENTS_PER_MESSAGE) return;
    for (const e of ev) {
      if (!Array.isArray(e) || e.length !== 3) continue;
      const [name, seq, payload] = e as unknown[];
      if (!isRoomEvent(name) || !Number.isInteger(seq) || (seq as number) < 0 || (seq as number) >= SEQ_MAX) continue;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) continue;
      if (utf8Bytes(JSON.stringify(e)) > EVENT_MAX_BYTES) continue;
      let peer = this.byPeer.get(from);
      // kept already, or older than any kept: a snapshot that came late, or a repeat after SEEN_KEPT newer events
      if (peer && (peer.seen.includes(seq as number) || (seq as number) <= peer.highest - SEEN_KEPT)) continue;
      const read = GAME_EVENTS[name].read(payload as Record<string, unknown>);
      if (!read) continue;
      if (!peer) {
        peer = { seen: [], highest: -1, tokens: PEER_EVENTS_BURST, at: clockMs };
        this.byPeer.set(from, peer);
      }
      peer.tokens = Math.min(
        PEER_EVENTS_BURST,
        peer.tokens + (Math.max(0, clockMs - peer.at) / 1000) * PEER_EVENTS_PER_S,
      );
      peer.at = clockMs;
      if (peer.tokens < 1 || this.bus.pending >= PEER_EVENTS_WAITING_MAX) continue; // not kept: a repeat may still come in
      peer.tokens--;
      peer.seen.push(seq as number);
      if (peer.seen.length > SEEN_KEPT) peer.seen.shift();
      peer.highest = Math.max(peer.highest, seq as number);
      this.bus.receive(from, name, read as GameEventPayloads[typeof name]);
    }
  }

  /** The player `peer` left. */
  forget(peer: string) {
    this.byPeer.delete(peer);
  }

  /** Stops sending this game's events. */
  stop() {
    for (const off of this.offs) off();
    this.outbox.length = 0;
  }
}
