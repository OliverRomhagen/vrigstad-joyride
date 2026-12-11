// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): what the relay and the game say to each other. The
// relay (server/relay/) passes each player's messages on to the rest of their room, and both ends share this file, so
// the two can't drift. Plain rules, no DOM: the relay runs it on Cloudflare, the game in the page.
//
// A player sends their messages as they are, and the relay never reads them. It sends each one on as the sender's id,
// a line break and the message, so nobody can speak as someone else: the id is the relay's, not the message's. Its
// own news (who you are, who came, who left) starts with CONTROL instead.

/** The protocol's version, the first part of a room's address: a relay can then serve an older game and a newer one. */
const RELAY_VERSION = 'v1';
/**
 * Players in one room. Each sends 15 snapshots and a ping a second, and answers every other player's ping (session.ts):
 * 31 messages a second at 16, which one room keeps up with.
 */
export const MAX_ROOM = 16;
/**
 * The largest message the relay passes on (bytes). The biggest the game sends is the list of where cars were left,
 * which a newcomer gets: up to 500 cars (MAX_CARS in session.ts) at about 150 bytes each.
 */
export const MAX_MESSAGE_BYTES = 128 * 1024;
/**
 * Messages a player may send each second, on average, and at most in one burst. The game sends 31 at 16 players, and up
 * to 75 while 15 others join at once and ping four times a second until they know the room's time.
 */
export const RATE_PER_S = 100,
  BURST = 200;
/** Messages over the rate a player may send in all before the relay closes their connection: a flood, not a burst. */
export const MAX_DROPPED = 1000;
/** A room's id: letters and digits only, long enough that nobody finds a room by guessing. */
export const ROOM_ID = /^[a-z0-9]{10,32}$/;
/** A build's id in a room's address (the commit the page was built from), so two builds never share a room. */
const BUILD_ID = /^[A-Za-z0-9._-]{1,40}$/;
/** How long a new room's id is: 12 letters of 32 are 60 bits, past guessing. */
export const ROOM_ID_LENGTH = 12;
const ROOM_ID_LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789'; // 32, without the ones read as each other (l and 1, o and 0)

/** The start of a message from the relay itself, rather than one it passes on from a player. */
export const CONTROL = '#';

/** What the relay tells a player about the room. */
export const RelayNews = { WELCOME: 'welcome', JOIN: 'join', LEAVE: 'leave' } as const;
export type RelayNews =
  | { t: typeof RelayNews.WELCOME; me: string; peers: string[] }
  | { t: typeof RelayNews.JOIN; id: string }
  | { t: typeof RelayNews.LEAVE; id: string };

/** Why the relay closed a player's connection: WebSocket close codes, the 4000s being free for our own. */
export const RelayClose = { TOO_BIG: 1009, TOO_FAST: 1008, NOT_TEXT: 1003, FULL: 4001 } as const;

/** The path of a room on the relay. */
export const roomPath = (build: string, room: string) => `/${RELAY_VERSION}/${build}/room/${room}`;

/** The build and room a path names, or null for anything else. */
export function readRoomPath(path: string): { build: string; room: string } | null {
  const parts = path.split('/');
  if (parts.length !== 5 || parts[0] !== '' || parts[1] !== RELAY_VERSION || parts[3] !== 'room') return null;
  const [, , build, , room] = parts;
  return BUILD_ID.test(build) && ROOM_ID.test(room) ? { build, room } : null;
}

/** A new room's id, from random bytes, one letter each: pass ROOM_ID_LENGTH of them. */
export function newRoomId(bytes: ArrayLike<number>): string {
  let id = '';
  for (let i = 0; i < bytes.length; i++) id += ROOM_ID_LETTERS[bytes[i] % ROOM_ID_LETTERS.length]; // 256 is a multiple of 32: no letter is likelier
  return id;
}

/** A player's message as the relay sends it on: who sent it, and what they sent. */
export const passOn = (from: string, text: string) => from + '\n' + text;

/** The relay's news as it sends it. */
export const news = (n: RelayNews) => CONTROL + JSON.stringify(n);

/** What came from the relay: a player's message, the relay's own news, or null for something unreadable. */
export function readRelay(
  text: string,
): { from: string; text: string; news?: undefined } | { news: RelayNews; from?: undefined } | null {
  if (text.startsWith(CONTROL)) {
    try {
      const n = JSON.parse(text.slice(CONTROL.length)) as RelayNews | null;
      return isNews(n) ? { news: n } : null;
    } catch {
      return null;
    }
  }
  const cut = text.indexOf('\n');
  return cut > 0 ? { from: text.slice(0, cut), text: text.slice(cut + 1) } : null;
}

const isId = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 64 && !v.includes('\n');
function isNews(n: RelayNews | null): n is RelayNews {
  if (!n || typeof n !== 'object') return false;
  if (n.t === RelayNews.WELCOME) return isId(n.me) && Array.isArray(n.peers) && n.peers.every(isId);
  return (n.t === RelayNews.JOIN || n.t === RelayNews.LEAVE) && isId(n.id);
}

/** Lets a player send RATE_PER_S messages a second on average, in bursts of up to BURST. Times are in ms. */
export class MessageRate {
  private tokens = BURST;
  constructor(private last: number) {}

  /** whether a message sent at `now` is within the limit; it uses up one if so */
  take(now: number): boolean {
    this.tokens = Math.min(BURST, this.tokens + (Math.max(0, now - this.last) / 1000) * RATE_PER_S);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}
