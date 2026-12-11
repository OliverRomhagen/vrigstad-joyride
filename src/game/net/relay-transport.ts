// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the relay connector. Everyone who opens the same
// link is in one room on the relay (server/relay/), which passes each player's messages on to the rest. It works on
// any network a web page works on, and the players don't see each other's addresses; the relay's owner does.
// Page code: it uses a WebSocket, the page's address and its events.

import { withParam } from '#lab/flags';
import { NetParam } from './connector-names';
import {
  LOCAL_HOST,
  MAX_ROOM,
  type News,
  newRoomId,
  RelayClose,
  RelayNews,
  ROOM_ID,
  ROOM_ID_LENGTH,
  readRelay,
  roomPath,
  tooBig,
} from './relay-protocol';
import type { RoomLink, Transport } from './transport';

/** The relay the game uses, unless the address names one on this computer or the home network (see relayFrom). */
const RELAY_URL = 'wss://vrigstad-relay.mickepunktjohn.workers.dev';
const WELCOME_MS = 10_000, // a relay that hasn't said who this player is by then isn't coming (ms)
  FAST_BACKLOG_BYTES = 64_000; // with this much unsent, a snapshot is skipped: a newer one follows

/** The relay a player connects to, and whether it is the game's own. */
interface Relay {
  url: URL;
  ours: boolean;
}

const notice = (relay: Relay) =>
  'Anyone with the link can join. The others never see your IP address; ' +
  (relay.ours
    ? 'the game’s relay server does, and passes on your position and car. It stores none of it.'
    : `the relay at ${relay.url.host}, which isn’t the game’s, does, and sees all you send.`);

/** This player in a room on the relay. */
export class RelayRoom implements Transport {
  receive: (from: string, data: unknown) => void = () => {};
  left: (peer: string) => void = () => {};
  readonly roomLink: RoomLink;
  // why the connection ended, once it has; and who to tell
  private lostWhy = '';
  private tellLost: ((why: string) => void) | null = null;
  // this side closed it: the session left, or the page is going
  private leaving = false;

  private constructor(
    readonly me: string,
    private readonly ws: WebSocket,
    // the others in the room, as the relay last said
    private readonly peers: Set<string>,
    relay: Relay,
    url: string,
  ) {
    this.roomLink = {
      notice: notice(relay),
      url,
      whenLost: tell => {
        this.tellLost = tell;
        if (this.lostWhy) tell(this.lostWhy);
      },
    };
    ws.onmessage = e => this.heard(e.data);
    ws.onclose = e => this.closed(e);
    addEventListener('pagehide', () => this.close());
  }

  /**
   * Joins `room` on the relay, or a new room when the address names none, and puts the room in the page's address.
   * Resolves once the relay has said who this player is; rejects with a line for the player if it can't.
   */
  static connect(room: string | null): Promise<RelayRoom> {
    const relay = relayFrom(new URLSearchParams(location.search));
    if (!relay)
      return Promise.reject(
        new Error('The game’s relay isn’t running yet. To try one on this computer: &relay=ws://localhost:8788'),
      );
    if (!room || !ROOM_ID.test(room)) {
      room = newRoomId(crypto.getRandomValues(new Uint8Array(ROOM_ID_LENGTH)));
      history.replaceState(history.state, '', withParam(location.search, NetParam.ROOM, room) + location.hash);
    }
    const ws = new WebSocket(relay.url.href.replace(/\/$/, '') + roomPath(__BUILD__, room)),
      url = linkTo(room, relay);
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
        reject(new Error(whyClosed(e, false)));
      };
    });
  }

  send(data: unknown, reliable: boolean) {
    const { ws } = this;
    if (ws.readyState !== WebSocket.OPEN || (!reliable && ws.bufferedAmount > FAST_BACKLOG_BYTES)) return;
    const text = JSON.stringify(data);
    // the relay would close the connection for it: losing one message is better than losing the room
    if (tooBig(text)) return console.warn('Lab: multiplayer message too big for the relay', text.length);
    ws.send(text);
  }

  /** leaves the room; the relay tells the others at once */
  close() {
    this.leaving = true;
    this.ws.close();
  }

  private heard(raw: unknown) {
    const m = typeof raw === 'string' ? readRelay(raw) : null;
    if (m?.news) this.news(m.news);
    else if (m && this.peers.has(m.from)) {
      let data: unknown;
      try {
        data = JSON.parse(m.text);
      } catch {
        return;
      }
      this.receive(m.from, data);
    }
  }

  private news(n: News) {
    // a relay that isn't ours could name players without end; each costs the session a buffer and a resend
    if (n.t === RelayNews.JOIN && this.peers.size < MAX_ROOM) this.peers.add(n.id);
    else if (n.t === RelayNews.LEAVE && this.peers.delete(n.id)) this.left(n.id);
  }

  // the others are gone with the connection: the session lets go of them, and of the cars they drove, at once
  private closed(e: CloseEvent) {
    if (!this.leaving) {
      this.lostWhy = whyClosed(e, true) + ' Reload to join again.';
      this.tellLost?.(this.lostWhy);
    }
    for (const id of this.peers) this.left(id);
    this.peers.clear();
  }
}

/**
 * The relay to use: the game's, or one the address names, which counts only on this computer or the home network (a
 * `wrangler dev`): a link that named someone else's relay would hand it everyone who follows the link, and their IP
 * addresses.
 */
function relayFrom(query: URLSearchParams): Relay | null {
  const named = query.get(NetParam.RELAY);
  if (named) {
    try {
      const url = new URL(named);
      if (LOCAL_HOST.test(url.hostname)) return { url, ours: false };
    } catch {
      // not an address: the game's relay, as if none were named
    }
  }
  return RELAY_URL ? { url: new URL(RELAY_URL), ours: true } : null;
}

/**
 * The link to send friends: this page with only what joining the room needs. Every experiment the player has on goes
 * along (?lab= may come more than once), and a relay only when it isn't the game's, and so on this computer or network.
 */
function linkTo(room: string, relay: Relay) {
  const query = new URLSearchParams(location.search),
    labs = query.getAll('lab').join(',');
  let search = withParam('', 'lab', labs || null);
  search = withParam(search, NetParam.NET, query.get(NetParam.NET));
  search = withParam(search, NetParam.ROOM, room);
  if (!relay.ours) search = withParam(search, NetParam.RELAY, encodeURIComponent(relay.url.href));
  return location.origin + location.pathname + search;
}

/** Why the connection ended, for the player: `joined` once the room had taken them, before that refused or unreached. */
function whyClosed(e: CloseEvent, joined: boolean) {
  if (e.code === RelayClose.FULL) return 'The room is full.';
  if (e.code === RelayClose.TOO_BIG || e.code === RelayClose.TOO_FAST)
    return 'The relay closed the connection: ' + e.reason + '.';
  // before the welcome, a refusal (too many connections from this address) looks to a page like one that never opened
  return joined ? 'Lost the connection to the relay.' : 'Couldn’t join the relay.';
}
