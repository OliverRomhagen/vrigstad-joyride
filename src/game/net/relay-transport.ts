// Multiplayer prototype (lab: multiplayer, the design in #1457): the relay connector. Everyone who opens the same
// link is in one room on the relay (server/relay/), which passes each player's messages on to the rest. It works on
// any network a web page works on, and the players don't see each other's addresses; the relay's owner does.
// Page code: it uses a WebSocket, the page's address and its events.

import { replaceSearch, withParam } from '#lab/flags';
import { NetParam } from './connector-names';
import { PeerReader } from './peer-reader';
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

/** The relay the game uses, unless the address names one on this computer or the home network (see pageRelay). */
const RELAY_URL = 'wss://vrigstad-relay.mickepunktjohn.workers.dev';
const WELCOME_MS = 10_000, // a relay that hasn't said who this player is by then isn't coming (ms)
  // with this much unsent, a snapshot is skipped: a newer one follows. About two snapshots: a WebSocket delivers in
  // order, so on a stalled uplink a bigger backlog would be seconds of old positions, with car messages waiting behind
  FAST_BACKLOG_BYTES = 1_000;
/**
 * What a player hears whose address names another build, as a link opened or a page reloaded after the site's next
 * deploy: its room is that build's, which this page can't join, and the address now names this one.
 */
const OTHER_BUILD =
  'This link is from another version of the game. Reload to join its room in this version; the others in it need to reload too.';
/**
 * What a player hears whose address names a room no room can be called, as a link a chat app cut short or took a
 * character into: a new room would leave them alone without knowing why, while their friends wait in the real one.
 */
const BROKEN_LINK = 'This invite link is broken. Ask your friend to send it again.';

/** The relay a player connects to, and whether it is the game's own. */
interface Relay {
  url: URL;
  ours: boolean;
}

// The game's relay runs on a project member's own account until the association has one (#1289): say so
const notice = (relay: Relay) =>
  'Anyone with the link can join. The others never see your IP address; ' +
  (relay.ours
    ? 'the relay does, a server run by a member of the project, and passes on your position and car. It keeps your address for a minute, to limit how often one can join, and stores nothing else.'
    : `the relay at ${relay.url.host}, which isn’t the game’s, does, and sees all you send.`);

/**
 * Why the room the address names can't be joined, or null when it can, or names none (`room` is null: a new room).
 * Neither needs the relay, so both are said before the notice: the player doesn't agree to join a room that can't be
 * joined. A broken id comes first, as no reload mends it, only a new link (an empty id is a link cut right after `room=`).
 * Then a link from another build: the relay keeps each build's rooms apart, and the site's next deploy is one. The
 * address takes this build, keeping the room, so a reload joins the room in this version: the room's maker's address
 * names the old build too, and would otherwise be refused at every reload. A link from before builds were written joins.
 */
export function unjoinableLink(room: string | null): Error | null {
  if (room === null) return null;
  if (!ROOM_ID.test(room)) return new Error(BROKEN_LINK);
  const linked = new URLSearchParams(location.search).get(NetParam.BUILD);
  if (!linked || linked === __BUILD__) return null;
  replaceSearch(withParam(location.search, NetParam.BUILD, __BUILD__));
  return new Error(OTHER_BUILD);
}

/** What joining the room tells the relay, for the player to read before the page connects. */
export const relayNotice = () => notice(pageRelay());

/** This player in a room on the relay. */
export class RelayRoom implements Transport {
  receive: (from: string, data: unknown) => void = () => {};
  left: (peer: string) => void = () => {};
  readonly roomLink: RoomLink;
  // the relay holds each player to the same limits; a relay that isn't the game's may not
  private readonly reader = new PeerReader(
    () => performance.now(),
    line => console.warn(line),
  );
  // why the connection ended, once it has; and who to tell
  private lostWhy = '';
  private tellLost: ((why: string) => void) | null = null;
  // this side closed it: the session left, or the page is going
  private leaving = false;
  // the session left on purpose (close), which Back after it doesn't report; the page going away isn't that
  private sessionLeft = false;

  private constructor(
    readonly me: string,
    // as the relay said in its welcome; this player once the connection has ended
    private hostId: string,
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
    // a page the browser keeps to come back to with Back leaves too, as an open socket would keep it in the room
    // unseen; back, it is alone, and says so as a lost connection would
    addEventListener('pagehide', () => this.leave());
    addEventListener('pageshow', e => {
      // leaving on purpose (close) isn't a loss, so Back after it says nothing
      if (e.persisted && !this.lostWhy && !this.sessionLeft) this.lost('You left the room when you left the page.');
    });
  }

  /**
   * Joins `room` on the relay, or a new room when the address names none, and puts the room and this build in the
   * page's address. Resolves once the relay has said who this player is; rejects with a line for the player if it can't,
   * as for a room id that is no room's (a link cut short), or a link from another build: the relay keeps each build's
   * rooms apart, and the site's next deploy is one.
   */
  static connect(room: string | null): Promise<RelayRoom> {
    // before connecting, so the relay never sees a player who can't join
    const unjoinable = unjoinableLink(room);
    if (unjoinable) return Promise.reject(unjoinable);
    const relay = pageRelay();
    if (!room) {
      room = newRoomId(crypto.getRandomValues(new Uint8Array(ROOM_ID_LENGTH)));
      const search = withParam(withParam(location.search, NetParam.ROOM, room), NetParam.BUILD, __BUILD__);
      replaceSearch(search);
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
        resolve(new RelayRoom(m.news.me, m.news.host, ws, new Set(m.news.peers.slice(0, MAX_ROOM)), relay, url));
      };
      ws.onclose = e => {
        clearTimeout(timer);
        reject(new Error(whyClosed(e, false)));
      };
    });
  }

  get host() {
    return this.hostId;
  }

  send(data: unknown, reliable: boolean) {
    const { ws } = this;
    // alone, nothing goes out: a room's maker waiting for friends would otherwise send 15 snapshots a second to nobody,
    // and keep the room awake on the relay. A newcomer's join fills `peers` before their first message arrives
    if (this.peers.size === 0) return;
    if (ws.readyState !== WebSocket.OPEN || (!reliable && ws.bufferedAmount > FAST_BACKLOG_BYTES)) return;
    const text = JSON.stringify(data);
    // the relay would close the connection for it: losing one message is better than losing the room
    if (tooBig(text)) return console.warn('Lab: multiplayer message too big for the relay', text.length);
    ws.send(text);
  }

  /** leaves the room; the relay tells the others at once */
  close() {
    this.sessionLeft = true;
    this.leave();
  }

  // closes the socket from this side, so its close isn't taken for a lost connection
  private leave() {
    this.leaving = true;
    this.ws.close();
  }

  private heard(raw: unknown) {
    const m = typeof raw === 'string' ? readRelay(raw) : null;
    if (m?.news) this.news(m.news);
    else if (m && this.peers.has(m.from)) {
      const data = this.reader.read(m.from, m.text);
      if (data !== undefined) this.receive(m.from, data);
    }
  }

  private news(n: News) {
    // a relay that isn't ours could name players without end; each costs the session a buffer and a resend
    if (n.t === RelayNews.JOIN && this.peers.size < MAX_ROOM) this.peers.add(n.id);
    else if (n.t === RelayNews.LEAVE && n.id === this.host) {
      // the room ends with its host: the relay closes the connection too, but that can take seconds to arrive
      const { ws } = this;
      ws.onmessage = ws.onclose = null;
      ws.close();
      this.closed({ code: RelayClose.HOST_LEFT, reason: '' });
    } else if (n.t === RelayNews.LEAVE && this.peers.delete(n.id)) {
      this.reader.forget(n.id);
      this.left(n.id);
    }
  }

  // the others are gone with the connection: the session lets go of them, and of the cars they drove, at once
  private closed(e: Pick<CloseEvent, 'code' | 'reason'>) {
    if (!this.leaving) this.lost(whyClosed(e, true));
    this.hostId = this.me;
    for (const id of this.peers) this.left(id);
    this.peers.clear();
  }

  private lost(why: string) {
    this.lostWhy = why + ' Reload to join again.';
    this.tellLost?.(this.lostWhy);
  }
}

/**
 * The relay to use: the game's, or one the page's address names, which counts only on this computer or the home network
 * (a `wrangler dev`): a link that named someone else's relay would hand it everyone who follows the link, and their IP
 * addresses.
 */
function pageRelay(): Relay {
  const named = new URLSearchParams(location.search).get(NetParam.RELAY);
  if (named) {
    try {
      const url = new URL(named);
      if (LOCAL_HOST.test(url.hostname)) return { url, ours: false };
    } catch {
      // not an address: the game's relay, as if none were named
    }
  }
  return { url: new URL(RELAY_URL), ours: true };
}

/**
 * The link to send friends: this page with only what joining the room needs. Every experiment the player has on goes
 * along (?lab= may come more than once), and a relay only when it isn't the game's, and so on this computer or network.
 */
function linkTo(room: string, relay: Relay) {
  const query = new URLSearchParams(location.search),
    labs = query.getAll('lab').join(','),
    net = query.get(NetParam.NET);
  // encoded, as withParam writes a value as given: a crafted lab=x%26dev would come out as &dev in the link passed on
  let search = withParam('', 'lab', labs ? encodeURIComponent(labs).replaceAll('%2C', ',') : null);
  search = withParam(search, NetParam.NET, net && encodeURIComponent(net));
  search = withParam(search, NetParam.ROOM, room);
  search = withParam(search, NetParam.BUILD, __BUILD__);
  if (!relay.ours) search = withParam(search, NetParam.RELAY, encodeURIComponent(relay.url.href));
  return location.origin + location.pathname + search;
}

/** Why the connection ended, for the player: `joined` once the room had taken them, before that refused or unreached. */
function whyClosed(e: Pick<CloseEvent, 'code' | 'reason'>, joined: boolean) {
  if (e.code === RelayClose.FULL) return 'The room is full.';
  if (e.code === RelayClose.HOST_LEFT) return 'The host left, which ends the room.';
  if (e.code === RelayClose.TOO_BIG || e.code === RelayClose.TOO_FAST)
    return 'The relay closed the connection: ' + e.reason + '.';
  // before the welcome, a refusal (too many connections from this address) looks to a page like one that never opened
  return joined ? 'Lost the connection to the relay.' : 'Couldn’t join the relay.';
}
