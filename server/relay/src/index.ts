// The multiplayer relay (docs/multiplayer.md, "Everyone with one link: the `relay` connector"): passes each player's
// messages on to the rest of their room. The Worker checks the address and the page asking, and hands the connection to the room's Durable Object,
// which Cloudflare makes the first time anyone names it. It reads no game data and stores none: when the last
// player leaves, the room is gone. It keeps one thing about a player, their address for a minute, in Cloudflare's
// connection limit (JOINS): without it one address could join or open rooms without end. The join notice says so.
// What the two ends say is in src/game/net/relay-protocol.ts.
import { DurableObject } from 'cloudflare:workers';
import {
  MAX_ROOM,
  MessageRate,
  news,
  passOn,
  RateVerdict,
  RelayClose,
  RelayNews,
  readRoomPath,
  tooBig,
} from '#game/net/relay-protocol';
import { allowedOrigin } from './origins';

interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  /** how often one address may open a connection (wrangler.jsonc); kept by Cloudflare, not by us */
  JOINS: RateLimit;
  /** the game's site, such as https://vrigstad-joyride.se: the deploy sets it from the repo's CNAME (relay.yml) */
  SITE_ORIGIN?: string;
}

/** What a room remembers of a player's connection, kept with it through hibernation. */
interface Player {
  id: string;
  /** whether they made the room: the first to join it. The room ends when they leave */
  host: boolean;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const at = readRoomPath(new URL(request.url).pathname);
    if (!at) return new Response('Not found', { status: 404 });
    // the token is case-insensitive in HTTP; browsers send it in lower case
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('Expected a WebSocket', { status: 426 });
    if (!allowedOrigin(request.headers.get('Origin'), env.SITE_ORIGIN))
      return new Response('Forbidden', { status: 403 });
    // a script can send any origin: what stops it opening rooms until the day's quota is spent is this, per address
    const { success } = await env.JOINS.limit({ key: request.headers.get('CF-Connecting-IP') ?? '' });
    if (!success) return new Response('Too many connections', { status: 429 });
    // one room per build and id: two builds' messages can mean different things
    const roomName = at.build + '/' + at.room;
    return env.ROOMS.get(env.ROOMS.idFromName(roomName)).fetch(request);
  },
} satisfies ExportedHandler<Env>;

/**
 * One room. Its connections use Cloudflare's hibernation API, so a room nobody sends to costs nothing while it waits;
 * a room in play is never that quiet, since every player sends 15 snapshots a second. Cloudflare calls the room's
 * `fetch` and `webSocket…` methods by those names; each hands over at once to what happens in the room: a player
 * joins, a message is passed on, a player leaves.
 */
export class Room extends DurableObject<Env> {
  // per connection; lost when the room hibernates, which only a quiet room does, so a full allowance again is fair
  private rates = new WeakMap<WebSocket, MessageRate>();
  // connections whose leaving the others have heard of: an error and then a close would tell them twice
  private leaveSentFor = new WeakSet<WebSocket>();

  async fetch(): Promise<Response> {
    return this.join();
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    this.pass(ws, message);
  }

  async webSocketClose(ws: WebSocket) {
    this.leave(ws);
  }

  async webSocketError(ws: WebSocket) {
    this.leave(ws);
  }

  /** A new player: they hear who they are and who is here, and the others hear of them. A full room refuses them. */
  private join(): Response {
    const [client, server] = Object.values(new WebSocketPair());
    let others = this.players();
    if (!others.some(o => o.host)) {
      this.end(others); // an old room whose host is gone, though its close wasn't heard yet; or nobody
      others = [];
    }
    this.ctx.acceptWebSocket(server);
    if (others.length >= MAX_ROOM) server.close(RelayClose.FULL, 'The room is full');
    else {
      const id = crypto.randomUUID(),
        host = others.find(o => o.host)?.id ?? id;
      server.serializeAttachment({ id, host: host === id } satisfies Player);
      server.send(news({ t: RelayNews.WELCOME, me: id, host, peers: others.map(o => o.id) }));
      this.tellOthers(server, news({ t: RelayNews.JOIN, id }));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  /** A player's message, passed on to everyone else under the player's id, if it is within the limits. */
  private pass(ws: WebSocket, message: string | ArrayBuffer) {
    const me = this.player(ws);
    // a connection the relay closed may still send before it hears: nothing more of it is passed on
    if (!me || ws.readyState !== WebSocket.OPEN) return;
    if (typeof message !== 'string') return this.cutOff(ws, RelayClose.NOT_TEXT, 'Text only');
    // the game never sends one this big
    if (tooBig(message)) return this.cutOff(ws, RelayClose.TOO_BIG, 'Message too big');
    const rate = this.rates.get(ws) ?? new MessageRate(Date.now());
    this.rates.set(ws, rate);
    // a burst over the rate loses those messages, as a busy network would; only a flood ends the connection, as each
    // message that comes in counts against the day's quota whether it is passed on or not
    const verdict = rate.take(Date.now());
    if (verdict === RateVerdict.PASS) this.tellOthers(ws, passOn(me.id, message));
    else if (verdict === RateVerdict.FLOOD) this.cutOff(ws, RelayClose.TOO_FAST, 'Too many messages');
  }

  /** A player's connection ended: the others hear it at once, instead of after the game's silence timeout, and once. */
  private leave(ws: WebSocket) {
    const me = this.player(ws);
    if (ws.readyState === WebSocket.OPEN) ws.close();
    if (!me || this.leaveSentFor.has(ws)) return;
    this.leaveSentFor.add(ws);
    this.tellOthers(ws, news({ t: RelayNews.LEAVE, id: me.id }));
    const others = this.players();
    if (!others.some(o => o.host)) this.end(others);
  }

  // The room ends with its host. Each player's game goes on alone; the link makes a new room for whoever opens it next
  private end(players: { ws: WebSocket }[]) {
    for (const { ws } of players) ws.close(RelayClose.HOST_LEFT, 'The host left');
  }

  // the relay ends a player's connection: the others hear at once, without waiting for the player to answer the close
  private cutOff(ws: WebSocket, code: number, reason: string) {
    ws.close(code, reason);
    this.leave(ws);
  }

  // to every player in the room but the one on `ws`
  private tellOthers(ws: WebSocket, text: string) {
    for (const o of this.players()) if (o.ws !== ws) this.sendTo(o.ws, text);
  }

  // A connection that dropped without a goodbye can still read as open until its error event runs, and a send to it
  // then throws: that player's leave news follows from that event, and the rest of the room must still get this.
  private sendTo(ws: WebSocket, text: string) {
    try {
      ws.send(text);
    } catch {
      this.leave(ws);
    }
  }

  private player(ws: WebSocket) {
    return ws.deserializeAttachment() as Player | null;
  }

  // the players whose connections are open; a refused one (a full room's) has no attachment
  private players() {
    const list: { ws: WebSocket; id: string; host: boolean }[] = [];
    for (const ws of this.ctx.getWebSockets()) {
      const p = this.player(ws);
      if (p && ws.readyState === WebSocket.OPEN) list.push({ ws, id: p.id, host: p.host });
    }
    return list;
  }
}
