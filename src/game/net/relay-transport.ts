// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the relay connector. Everyone who opens the same
// link is in one room on the relay (server/relay/), which passes each player's messages on to the rest. It works on
// any network a web page works on, and the players don't see each other's addresses; the relay's owner does.
// Page code: it uses a WebSocket, the page's address and its events.

import { NetParam } from './connector-names';
import {
  MAX_MESSAGE_BYTES,
  MAX_ROOM,
  newRoomId,
  RelayClose,
  RelayNews,
  ROOM_ID,
  ROOM_ID_LENGTH,
  readRelay,
  roomPath,
} from './relay-protocol';
import type { RoomLink, Transport } from './transport';

/** The relay the game uses, unless the address names another with ?relay= (see relayFrom). */
const RELAY_URL = '';
// this computer, or one on the home network
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})$/;
const WELCOME_MS = 10_000, // a relay that hasn't said who this player is by then isn't coming (ms)
  FAST_BACKLOG_BYTES = 64_000; // with this much unsent, a snapshot is skipped: a newer one follows

const notice = (relay: URL) =>
  'Anyone with the link can join. The others never see your IP address; ' +
  (relay.href === new URL(RELAY_URL || 'ws://unset').href
    ? 'the game’s relay server does, and passes on your position and car. It stores none of it.'
    : `the relay at ${relay.host}, which isn’t the game’s, does, and sees all you send.`);

/** This player in a room on the relay. */
export class RelayRoom implements Transport {
  receive: (from: string, data: unknown) => void = () => {};
  left: (peer: string) => void = () => {};
  readonly roomLink: RoomLink & { lost: string };

  private constructor(
    readonly me: string,
    private readonly ws: WebSocket,
    // the others in the room, as the relay last said
    private readonly peers: Set<string>,
    relay: URL,
    url: string,
  ) {
    this.roomLink = { notice: notice(relay), url, lost: '' };
    ws.onmessage = e => this.heard(e.data);
    ws.onclose = e => this.lost(e);
    addEventListener('pagehide', () => this.close());
  }

  /**
   * Joins `room` on the relay, or a new room when the address names none, and puts the room in the page's address.
   * Resolves once the relay has said who this player is; rejects with a line for the player if it can't.
   */
  static connect(room: string | null): Promise<RelayRoom> {
    const query = new URLSearchParams(location.search),
      relay = relayFrom(query);
    if (!relay)
      return Promise.reject(new Error('No relay is set up yet: add &relay=ws://localhost:8788 to the address.'));
    if (!room || !ROOM_ID.test(room)) {
      room = newRoomId(crypto.getRandomValues(new Uint8Array(ROOM_ID_LENGTH)));
      query.set(NetParam.ROOM, room);
      history.replaceState(history.state, '', '?' + query);
    }
    const ws = new WebSocket(relay.href.replace(/\/$/, '') + roomPath(__BUILD__, room)),
      url = linkTo(query, relay);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Couldn’t reach the relay.'));
        ws.close();
      }, WELCOME_MS);
      ws.onmessage = e => {
        const m = typeof e.data === 'string' ? readRelay(e.data) : null;
        if (m?.news?.t !== RelayNews.WELCOME) return;
        clearTimeout(timer);
        // the session is made, and sets `receive`, in a callback this queues, before the socket's next message: an
        // await between the two would lose the first messages
        resolve(new RelayRoom(m.news.me, ws, new Set(m.news.peers.slice(0, MAX_ROOM)), relay, url));
      };
      ws.onclose = e => {
        clearTimeout(timer);
        // refused before the room took the player: full, or too many connections from this address (an HTTP refusal,
        // which a page only sees as a connection that never opened)
        reject(new Error(e.code === RelayClose.FULL ? 'The room is full.' : 'Couldn’t join the relay.'));
      };
    });
  }

  send(data: unknown, reliable: boolean) {
    const { ws } = this;
    if (ws.readyState !== WebSocket.OPEN || (!reliable && ws.bufferedAmount > FAST_BACKLOG_BYTES)) return;
    const text = JSON.stringify(data);
    // the relay would close the connection for it: losing one message is better than losing the room
    if (text.length > MAX_MESSAGE_BYTES / 3 && new TextEncoder().encode(text).byteLength > MAX_MESSAGE_BYTES)
      return console.warn('Lab: multiplayer message too big for the relay', text.length);
    ws.send(text);
  }

  /** leaves the room; the relay tells the others at once */
  close() {
    this.ws.close();
  }

  private heard(raw: unknown) {
    const m = typeof raw === 'string' ? readRelay(raw) : null;
    if (!m) return;
    if (!m.news) {
      if (!this.peers.has(m.from)) return;
      let data: unknown;
      try {
        data = JSON.parse(m.text);
      } catch {
        return;
      }
      this.receive(m.from, data);
      // a relay that isn't ours could name players without end; each costs the session a buffer and a resend
    } else if (m.news.t === RelayNews.JOIN && this.peers.size < MAX_ROOM) this.peers.add(m.news.id);
    else if (m.news.t === RelayNews.LEAVE && this.peers.delete(m.news.id)) this.left(m.news.id);
  }

  // the others are gone with the connection: the session lets go of them, and of the cars they drove, at once
  private lost(e: CloseEvent) {
    this.roomLink.lost = whyClosed(e) + ' Reload to join again.';
    for (const id of this.peers) this.left(id);
    this.peers.clear();
  }
}

/**
 * The relay to use: the game's, or one the address names, which counts only on this computer or the home network (a
 * `wrangler dev`): a link that named someone else's relay would hand it everyone who follows the link, and their IP
 * addresses.
 */
function relayFrom(query: URLSearchParams): URL | null {
  const named = query.get(NetParam.RELAY);
  if (named) {
    try {
      const url = new URL(named);
      if (LOCAL_HOST.test(url.hostname)) return url;
    } catch {
      // not an address: the game's relay, as if none were named
    }
  }
  return RELAY_URL ? new URL(RELAY_URL) : null;
}

/** The link to send friends: this page with only what joining the room needs, and a relay only on this computer. */
function linkTo(query: URLSearchParams, relay: URL) {
  const link = new URL(location.pathname, location.origin);
  for (const key of ['lab', NetParam.NET, NetParam.ROOM]) {
    const value = query.get(key);
    if (value) link.searchParams.set(key, value);
  }
  if (LOCAL_HOST.test(relay.hostname)) link.searchParams.set(NetParam.RELAY, relay.href);
  return link.href;
}

function whyClosed(e: CloseEvent) {
  if (e.code === RelayClose.FULL) return 'The room is full.';
  if (e.code === RelayClose.TOO_BIG || e.code === RelayClose.TOO_FAST)
    return 'The relay closed the connection: ' + e.reason + '.';
  return 'Lost the connection to the relay.';
}
