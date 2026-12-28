// Multiplayer prototype (lab: multiplayer, the design in #1457): what the relay and the game say to each other. The
// relay (server/relay/) passes each player's messages on to the rest of their room, and both ends share this file, so
// the two can't drift. Plain rules, no DOM: the relay runs it on Cloudflare, the game in the page.
//
// A player sends their messages as they are, and the relay never reads them. It sends each one on as the sender's id,
// a line break and the message, so nobody can speak as someone else: the id is the relay's, not the message's. Its
// own news (who you are, who came, who left) starts with CONTROL instead.

/** The protocol's version, the first part of a room's address: a relay can then serve an older game and a newer one. */
const RELAY_VERSION = 'v1';
/**
 * Players in one room. Each sends 15 snapshots a second (SEND_HZ in snapshots.ts); car messages come only when a car is
 * taken or left, a player leaves or a newcomer is welcomed, most from the host (shared-cars.ts): about 240 messages a
 * second into a room of 16, which one room keeps up with.
 */
export const MAX_ROOM = 16;
/**
 * The largest message the relay passes on (bytes). The biggest the game sends is a piece of the list of where cars
 * were left, at most 16,000 bytes of cars (MAX_PIECE_BYTES in shared-cars.ts) and its envelope; the drivers table
 * (a pair per player) and a snapshot are a few kB at most. Twice that is room to spare, and a cap on what one player
 * can make the relay fan out: at RATE_PER_S, 3 MB a second to each of the room's others, not 13.
 */
export const MAX_MESSAGE_BYTES = 32 * 1024;
/**
 * Messages a player may send each second, on average, and at most in one burst. A player sends about 15 a second; the
 * host adds the drivers table each time it settles a car or a player leaves. Its biggest burst is a host back from a
 * silence welcoming 15 guests at once, each with the drivers and the car list in pieces of 16 kB (shared-cars.ts): at most about 460
 * cars (the 58 parked, 200 made and 200 sold), so 5 pieces and about 90 messages, under BURST.
 */
export const RATE_PER_S = 100,
  BURST = 200;
/**
 * Messages over the rate a player may send within DROP_WINDOW_MS before the relay closes their connection: a flood,
 * not a busy moment. Drops spread over a long session never add up to it.
 */
export const MAX_DROPPED = 1000;
const DROP_WINDOW_MS = 10_000;
/** A room's id: letters and digits only, long enough that nobody finds a room by guessing. */
export const ROOM_ID = /^[a-z0-9]{10,32}$/;
/**
 * A computer on the home network or this one, by its host name: pages there may use the relay, and a relay there may be
 * named in the address (a `wrangler dev`).
 */
export const LOCAL_HOST =
  /^(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/;
/** A build's id in a room's address (the commit the page was built from), so two builds never share a room. */
const BUILD_ID = /^[A-Za-z0-9._-]{1,40}$/;
/** How long a new room's id is: 12 letters of 32 are 60 bits, past guessing. */
export const ROOM_ID_LENGTH = 12;
const ROOM_ID_LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789'; // 32, without the ones read as each other (l and 1, o and 0)

/** The start of a message from the relay itself, rather than one it passes on from a player. */
export const CONTROL = '#';

/** What the relay tells a player about the room. */
export const RelayNews = { WELCOME: 'welcome', JOIN: 'join', LEAVE: 'leave' } as const;
/** One piece of the relay's news. */
export type News =
  /** `host`: who made the room, by the relay's own word: this player, or one of `peers` */
  | { t: typeof RelayNews.WELCOME; me: string; host: string; peers: string[] }
  | { t: typeof RelayNews.JOIN; id: string }
  | { t: typeof RelayNews.LEAVE; id: string };

/** Why the relay closed a player's connection: WebSocket close codes, the 4000s being free for our own. */
export const RelayClose = { TOO_BIG: 1009, TOO_FAST: 1008, NOT_TEXT: 1003, FULL: 4001, HOST_LEFT: 4002 } as const;

/** The word between a room's build and its id in its path. */
const ROOM_SEGMENT = 'room';

/** The path of a room on the relay. */
export const roomPath = (build: string, room: string) => `/${RELAY_VERSION}/${build}/${ROOM_SEGMENT}/${room}`;

/** The build and room a path names, or null for anything else. */
export function readRoomPath(path: string): { build: string; room: string } | null {
  const parts = path.split('/');
  if (parts.length !== 5 || parts[0] !== '' || parts[1] !== RELAY_VERSION || parts[3] !== ROOM_SEGMENT) return null;
  const [, , build, , room] = parts;
  return BUILD_ID.test(build) && ROOM_ID.test(room) ? { build, room } : null;
}

/** A new room's id, from random bytes, one letter each: pass ROOM_ID_LENGTH of them. */
export function newRoomId(bytes: ArrayLike<number>): string {
  let id = '';
  for (let i = 0; i < bytes.length; i++) id += ROOM_ID_LETTERS[bytes[i] % ROOM_ID_LETTERS.length]; // 256 is a multiple of 32: no letter is likelier
  return id;
}

/**
 * Whether a message is over MAX_MESSAGE_BYTES. A character is 1 to 3 bytes in UTF-8, so only one whose length doesn't
 * settle it is counted: a peer's message can be far longer than any the game sends.
 */
export const tooBig = (text: string) =>
  text.length > MAX_MESSAGE_BYTES || (text.length > MAX_MESSAGE_BYTES / 3 && utf8Bytes(text) > MAX_MESSAGE_BYTES);

/**
 * Reads what a peer sent with no relay in between: the message, or undefined for one over MAX_MESSAGE_BYTES, which is
 * never parsed, or that is no JSON text. A connector makes one reader, which tells `warn` once that it drops big ones.
 */
export function peerReader(warn: (line: string) => void) {
  let said = false;
  return (text: unknown): unknown => {
    if (typeof text !== 'string') return undefined;
    if (tooBig(text)) {
      if (!said) warn('Lab: multiplayer drops messages too big from a player');
      said = true;
      return undefined;
    }
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  };
}

/**
 * How many bytes a string takes in UTF-8, as a WebSocket or a data channel sends it. Counted by hand: the rules have no
 * TextEncoder (no DOM). A pair of surrogates is 4 bytes, so 2 for each half.
 */
export function utf8Bytes(text: string) {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    bytes += c < 0x80 ? 1 : c < 0x800 ? 2 : c >= 0xd800 && c <= 0xdfff ? 2 : 3;
  }
  return bytes;
}

/** A player's message as the relay sends it on: who sent it, and what they sent. */
export const passOn = (from: string, text: string) => from + '\n' + text;

/** The relay's news as it sends it. */
export const news = (n: News) => CONTROL + JSON.stringify(n);

/** What came from the relay: a player's message, the relay's own news, or null for something unreadable. */
export function readRelay(
  text: string,
): { from: string; text: string; news?: undefined } | { news: News; from?: undefined } | null {
  if (text.startsWith(CONTROL)) {
    try {
      const n = JSON.parse(text.slice(CONTROL.length)) as News | null;
      return isNews(n) ? { news: n } : null;
    } catch {
      return null;
    }
  }
  const cut = text.indexOf('\n');
  return cut > 0 ? { from: text.slice(0, cut), text: text.slice(cut + 1) } : null;
}

const isId = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 64 && !v.includes('\n');
function isNews(n: News | null): n is News {
  if (!n || typeof n !== 'object') return false;
  if (n.t === RelayNews.WELCOME)
    return isId(n.me) && Array.isArray(n.peers) && n.peers.every(isId) && (n.host === n.me || n.peers.includes(n.host));
  return (n.t === RelayNews.JOIN || n.t === RelayNews.LEAVE) && isId(n.id);
}

/** What the relay does with a player's message, by their rate. */
export const RateVerdict = { PASS: 'pass', DROP: 'drop', FLOOD: 'flood' } as const;
export type RateVerdict = (typeof RateVerdict)[keyof typeof RateVerdict];

/**
 * Lets a player send RATE_PER_S messages a second on average, in bursts of up to BURST; past that a message is
 * dropped, and past MAX_DROPPED drops within DROP_WINDOW_MS the player is flooding. Times are in ms.
 */
export class MessageRate {
  private tokens = BURST;
  private dropped = 0;
  private windowStart: number;

  constructor(private last: number) {
    this.windowStart = last;
  }

  /** what to do with a message sent at `now`; one passed on uses up the allowance */
  take(now: number): RateVerdict {
    this.tokens = Math.min(BURST, this.tokens + (Math.max(0, now - this.last) / 1000) * RATE_PER_S);
    this.last = now;
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return RateVerdict.PASS;
    }
    if (now - this.windowStart > DROP_WINDOW_MS) {
      this.windowStart = now;
      this.dropped = 0;
    }
    return ++this.dropped > MAX_DROPPED ? RateVerdict.FLOOD : RateVerdict.DROP;
  }
}
