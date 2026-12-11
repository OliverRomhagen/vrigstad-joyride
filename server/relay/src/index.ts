// The multiplayer relay (docs/multiplayer.md, "The relay"): passes each player's messages on to the rest of their
// room. The Worker checks the address and the page asking, and hands the connection to the room's Durable Object,
// which Cloudflare makes the first time anyone names it. It reads no game data and keeps nothing: when the last
// player leaves, the room is gone. What the two ends say is in src/game/net/relay-protocol.ts.
import { DurableObject } from 'cloudflare:workers';
import {
  MAX_DROPPED,
  MAX_MESSAGE_BYTES,
  MAX_ROOM,
  MessageRate,
  news,
  passOn,
  RelayClose,
  RelayNews,
  readRoomPath,
} from '../../../src/game/net/relay-protocol';
import { allowedOrigin } from './origins';

interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  /** how often one address may open a connection (wrangler.jsonc); kept by Cloudflare, not by us */
  JOINS: RateLimit;
}

/** What a room remembers of a player's connection, kept with it through hibernation. */
interface Player {
  id: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const at = readRoomPath(new URL(request.url).pathname);
    if (!at) return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!allowedOrigin(request.headers.get('Origin'))) return new Response('Forbidden', { status: 403 });
    // a script can send any origin: what stops it opening rooms until the day's quota is spent is this, per address
    const { success } = await env.JOINS.limit({ key: request.headers.get('CF-Connecting-IP') ?? '' });
    if (!success) return new Response('Too many connections', { status: 429 });
    // one room per build and id: two builds' messages can mean different things
    return env.ROOMS.get(env.ROOMS.idFromName(at.build + '/' + at.room)).fetch(request);
  },
} satisfies ExportedHandler<Env>;

/**
 * One room. Its connections use Cloudflare's hibernation API, so a room nobody sends to costs nothing while it waits;
 * a room in play is never that quiet, since every player sends 15 snapshots a second.
 */
export class Room extends DurableObject<Env> {
  // per connection; lost when the room hibernates, which only a quiet room does, so a full allowance again is fair
  private limits = new WeakMap<WebSocket, { rate: MessageRate; dropped: number }>();
  // connections the others have heard are gone: an error and then a close would tell them twice
  private told = new WeakSet<WebSocket>();

  async fetch(): Promise<Response> {
    const [client, server] = Object.values(new WebSocketPair());
    const others = this.players();
    this.ctx.acceptWebSocket(server);
    if (others.length >= MAX_ROOM) {
      server.close(RelayClose.FULL, 'The room is full');
      return new Response(null, { status: 101, webSocket: client });
    }
    const id = crypto.randomUUID();
    server.serializeAttachment({ id } satisfies Player);
    server.send(news({ t: RelayNews.WELCOME, me: id, peers: others.map(o => o.id) }));
    for (const o of others) this.sendTo(o.ws, news({ t: RelayNews.JOIN, id }));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    const me = this.player(ws);
    // a connection the relay closed may still send before it hears: nothing more of it is passed on
    if (!me || ws.readyState !== WebSocket.OPEN) return;
    if (typeof message !== 'string') return this.cutOff(ws, RelayClose.NOT_TEXT, 'Text only');
    // a character is at most 3 bytes in UTF-8, so only a long message needs counting; the game never sends one this big
    if (message.length * 3 > MAX_MESSAGE_BYTES && new TextEncoder().encode(message).byteLength > MAX_MESSAGE_BYTES)
      return this.cutOff(ws, RelayClose.TOO_BIG, 'Message too big');
    const limit = this.limits.get(ws) ?? { rate: new MessageRate(Date.now()), dropped: 0 };
    this.limits.set(ws, limit);
    // a burst over the rate loses those messages, as a busy network would; only a flood ends the connection, as each
    // message that comes in counts against the day's quota whether it is passed on or not
    if (!limit.rate.take(Date.now())) {
      if (++limit.dropped > MAX_DROPPED) this.cutOff(ws, RelayClose.TOO_FAST, 'Too many messages');
      return;
    }
    const out = passOn(me.id, message);
    for (const o of this.players()) if (o.ws !== ws) this.sendTo(o.ws, out);
  }

  async webSocketClose(ws: WebSocket) {
    this.gone(ws);
  }

  async webSocketError(ws: WebSocket) {
    this.gone(ws);
  }

  // the relay ends a player's connection: the others hear at once, without waiting for the player to answer the close
  private cutOff(ws: WebSocket, code: number, reason: string) {
    ws.close(code, reason);
    this.gone(ws);
  }

  // a player's connection ended: the others hear it at once, instead of after the game's silence timeout, and once
  private gone(ws: WebSocket) {
    const me = this.player(ws);
    try {
      ws.close();
    } catch {
      // already closed
    }
    if (!me || this.told.has(ws)) return;
    this.told.add(ws);
    const out = news({ t: RelayNews.LEAVE, id: me.id });
    for (const o of this.players()) if (o.ws !== ws) this.sendTo(o.ws, out);
  }

  private player(ws: WebSocket) {
    return ws.deserializeAttachment() as Player | null;
  }

  // the players whose connections are open; a refused one (a full room's) has no attachment
  private players() {
    const list: { ws: WebSocket; id: string }[] = [];
    for (const ws of this.ctx.getWebSockets()) {
      const p = this.player(ws);
      if (p && ws.readyState === WebSocket.OPEN) list.push({ ws, id: p.id });
    }
    return list;
  }

  // one closed connection mustn't keep the message from the rest
  private sendTo(ws: WebSocket, text: string) {
    try {
      ws.send(text);
    } catch {
      // closing; its close event tells the others
    }
  }
}
