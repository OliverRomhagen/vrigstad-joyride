// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the relay connector. Everyone who opens the same
// link is in one room on the relay (server/relay/), which passes each player's messages on to the rest. It works on
// any network a web page works on, and the players don't see each other's addresses; the relay's owner does.
// Page code: it uses a WebSocket, the page's address and its events.
import { newRoomId, RelayClose, RelayNews, ROOM_ID, ROOM_ID_LENGTH, readRelay, roomPath } from './relay-protocol';
import type { RoomLink, Transport } from './transport';

/** The relay the game uses, unless the address names another with ?relay= (a local `wrangler dev`, say). */
const RELAY_URL = '';
const WELCOME_MS = 10_000, // a relay that hasn't said who this player is by then isn't coming (ms)
  FAST_BACKLOG_BYTES = 64_000; // with this much unsent, a snapshot is skipped: a newer one follows

const NOTICE =
  'Anyone with the link can join. The others never see your IP address; the relay, on Mikael’s Cloudflare account, ' +
  'does, and passes your messages on without keeping them.';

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
    url: string,
  ) {
    this.roomLink = { notice: NOTICE, url, lost: '' };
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
      relay = query.get('relay') || RELAY_URL;
    if (!relay) return Promise.reject(new Error('No relay is set up yet: add &relay=wss://… to the address.'));
    if (!room || !ROOM_ID.test(room)) {
      room = newRoomId(crypto.getRandomValues(new Uint8Array(ROOM_ID_LENGTH)));
      query.set('room', room);
      history.replaceState(history.state, '', '?' + query);
    }
    const ws = new WebSocket(relay.replace(/\/$/, '') + roomPath(__BUILD__, room)),
      url = linkTo(query);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Couldn’t reach the relay.'));
        ws.close();
      }, WELCOME_MS);
      ws.onmessage = e => {
        const m = typeof e.data === 'string' ? readRelay(e.data) : null;
        if (m?.news?.t !== RelayNews.WELCOME) return;
        clearTimeout(timer);
        resolve(new RelayRoom(m.news.me, ws, new Set(m.news.peers), url));
      };
      ws.onclose = e => {
        clearTimeout(timer);
        reject(new Error(whyClosed(e)));
      };
    });
  }

  send(data: unknown, reliable: boolean) {
    const { ws } = this;
    if (ws.readyState !== WebSocket.OPEN || (!reliable && ws.bufferedAmount > FAST_BACKLOG_BYTES)) return;
    ws.send(JSON.stringify(data));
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
    } else if (m.news.t === RelayNews.JOIN) this.peers.add(m.news.id);
    else if (m.news.t === RelayNews.LEAVE && this.peers.delete(m.news.id)) this.left(m.news.id);
  }

  // the others are gone with the connection: the session lets go of them, and of the cars they drove, at once
  private lost(e: CloseEvent) {
    this.roomLink.lost = whyClosed(e) + ' Reload to join again.';
    for (const id of this.peers) this.left(id);
    this.peers.clear();
  }
}

/** The link to send friends: this page with only what joining the room needs. */
function linkTo(query: URLSearchParams) {
  const link = new URL(location.pathname, location.origin);
  for (const key of ['lab', 'net', 'room', 'relay']) {
    const value = query.get(key);
    if (value) link.searchParams.set(key, value);
  }
  return link.href;
}

function whyClosed(e: CloseEvent) {
  if (e.code === RelayClose.FULL) return 'The room is full.';
  if (e.code === RelayClose.TOO_BIG || e.code === RelayClose.TOO_FAST)
    return 'The relay closed the connection: ' + e.reason + '.';
  return 'Lost the connection to the relay.';
}
