// The multiplayer relay (docs/multiplayer.md, "The relay"): passes each player's messages on to the rest of their
// room. The Worker checks the address and the page asking, and hands the connection to the room's Durable Object,
// which Cloudflare makes the first time anyone names it. It reads no game data and keeps nothing: when the last
// player leaves, the room is gone. What the two ends say is in src/game/net/relay-protocol.ts.
import { DurableObject } from 'cloudflare:workers';
import {
  MAX_MESSAGE_BYTES,
  MAX_ROOM,
  news,
  passOn,
  RateLimit,
  RelayClose,
  RelayNews,
  readRoomPath,
} from '../../../src/game/net/relay-protocol';
import { allowedOrigin } from './origins';

interface Env {
  ROOMS: DurableObjectNamespace<Room>;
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
  private limits = new WeakMap<WebSocket, RateLimit>();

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
    if (!me) return;
    if (typeof message !== 'string') return ws.close(RelayClose.NOT_TEXT, 'Text only');
    // characters, not bytes: never more than the bytes, and the game's messages are plain JSON
    if (message.length > MAX_MESSAGE_BYTES) return ws.close(RelayClose.TOO_BIG, 'Message too big');
    const limit = this.limits.get(ws) ?? new RateLimit(Date.now());
    this.limits.set(ws, limit);
    if (!limit.take(Date.now())) return ws.close(RelayClose.TOO_FAST, 'Too many messages');
    const out = passOn(me.id, message);
    for (const o of this.players()) if (o.ws !== ws) this.sendTo(o.ws, out);
  }

  async webSocketClose(ws: WebSocket) {
    this.gone(ws);
  }

  async webSocketError(ws: WebSocket) {
    this.gone(ws);
  }

  // a player's connection ended: the others hear it at once, instead of after the game's silence timeout
  private gone(ws: WebSocket) {
    const me = this.player(ws);
    try {
      ws.close();
    } catch {
      // already closed
    }
    if (!me) return;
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
