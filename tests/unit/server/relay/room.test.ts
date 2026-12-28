import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type News, passOn, RelayClose, RelayNews, readRelay } from '#game/net/relay-protocol';

// The relay's own types are Cloudflare's, which clash with the page's, so it is loaded by a path tsc doesn't follow.
const RELAY = '../../../../server/relay/src/index';
vi.mock('cloudflare:workers', () => ({
  DurableObject: class {
    constructor(readonly ctx: unknown) {}
  },
}));

/** The relay's end of one player's connection. */
class FakeSocket {
  static OPEN = 1;
  readyState = 1;
  closed: number | null = null;
  got: string[] = [];
  private attachment: unknown = null;
  serializeAttachment(a: unknown) {
    this.attachment = structuredClone(a);
  }
  deserializeAttachment() {
    return this.attachment;
  }
  send(text: string) {
    if (this.readyState !== 1) throw new Error('closed');
    this.got.push(text);
  }
  close(code = 1000) {
    if (this.readyState !== 1) return;
    this.readyState = 2;
    this.closed = code;
  }
  get news(): News[] {
    return this.got.flatMap(t => readRelay(t)?.news ?? []);
  }
}

let sockets: FakeSocket[];
let room: {
  fetch(): Promise<unknown>;
  webSocketClose(ws: unknown): Promise<void>;
  webSocketMessage(ws: unknown, m: string): Promise<void>;
};

beforeEach(async () => {
  sockets = [];
  vi.stubGlobal('WebSocket', FakeSocket);
  vi.stubGlobal(
    'WebSocketPair',
    class {
      0 = {};
      1 = new FakeSocket();
    },
  );
  vi.stubGlobal('Response', class {});
  const { Room } = await import(/* @vite-ignore */ RELAY);
  room = new Room({
    acceptWebSocket: (ws: FakeSocket) => void sockets.push(ws),
    // in no order anyone promises: here the newest first
    getWebSockets: () => [...sockets].reverse(),
  });
  return () => vi.unstubAllGlobals();
});

/** A player joins: their connection, and what the relay's welcome said. */
async function join() {
  await room.fetch();
  const ws = sockets.at(-1)!,
    [welcome] = ws.news;
  if (welcome?.t !== RelayNews.WELCOME) throw new Error('no welcome');
  return { ws, me: welcome.me, host: welcome.host, peers: welcome.peers };
}

/** A player's connection drops without a goodbye. */
async function drop(ws: FakeSocket) {
  ws.readyState = 3;
  await room.webSocketClose(ws);
}

describe('a room on the relay', () => {
  it('tells everyone that the first to join is the host, whatever a guest says', async () => {
    const a = await join(),
      b = await join();
    await room.webSocketMessage(b.ws, JSON.stringify({ t: 'welcome', host: b.me }));
    expect(a.ws.got.at(-1)).toBe(passOn(b.me, JSON.stringify({ t: 'welcome', host: b.me })));
    const c = await join();
    expect([a.host, b.host, c.host]).toEqual([a.me, a.me, a.me]);
    expect(new Set(c.peers)).toEqual(new Set([a.me, b.me]));
  });

  it('goes on when a guest leaves, and ends when the host does', async () => {
    const [a, b, c] = [await join(), await join(), await join()];
    await drop(b.ws);
    expect(c.ws.news.at(-1)).toEqual({ t: RelayNews.LEAVE, id: b.me });
    expect([a.ws.closed, c.ws.closed]).toEqual([null, null]);
    const d = await join();
    await drop(a.ws);
    expect([c.ws.closed, d.ws.closed]).toEqual([RelayClose.HOST_LEFT, RelayClose.HOST_LEFT]);
    const e = await join(); // the link makes a new room, with nobody of the old one in it
    expect(e.host).toBe(e.me);
    expect(e.peers).toEqual([]);
  });

  it('ends the old room for a player who joins before the host’s close was heard', async () => {
    const [a, b] = [await join(), await join()];
    a.ws.readyState = 3; // gone, and the relay not told yet
    const c = await join();
    expect(b.ws.closed).toBe(RelayClose.HOST_LEFT);
    expect(c.host).toBe(c.me);
    expect(c.peers).toEqual([]);
    await room.webSocketClose(a.ws); // heard late: the new room isn't the old host's to end
    expect(c.ws.closed).toBeNull();
  });
});
