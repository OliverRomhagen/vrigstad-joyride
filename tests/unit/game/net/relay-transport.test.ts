import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Connector, NetParam } from '#game/net/connector-names';
import { connect } from '#game/net/connectors';
import { news, passOn, RelayClose, RelayNews, ROOM_ID, ROOM_ID_LENGTH } from '#game/net/relay-protocol';
import { RelayRoom } from '#game/net/relay-transport';

/** The sockets the page opened, by the address each went to. */
let opened: string[];
/** The page's address as the page last set it. */
let search: string;

beforeEach(() => {
  opened = [];
  search = '';
  vi.stubGlobal('__BUILD__', 'test-build');
  vi.stubGlobal('location', {
    origin: 'https://example.test',
    pathname: '/play/',
    hash: '',
    get search() {
      return search;
    },
  });
  // replaceSearch calls History's own method on history, past the copy SvelteKit's router puts there
  class FakeHistory {
    state = null;
    replaceState(_state: unknown, _title: string, url: string) {
      search = new URL(url, 'https://example.test').search;
    }
  }
  vi.stubGlobal('History', FakeHistory);
  vi.stubGlobal('history', new FakeHistory());
  // a socket that never hears back: what these tests check happens before the relay answers
  vi.stubGlobal(
    'WebSocket',
    class {
      onmessage: unknown = null;
      onclose: unknown = null;
      constructor(url: string) {
        opened.push(url);
      }
      close() {}
    },
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Connects with the page's address at `query`, and gives what happened before the relay answered. */
async function connectAt(query: string) {
  vi.useFakeTimers();
  search = query;
  const room = new URLSearchParams(query).get(NetParam.ROOM),
    outcome = RelayRoom.connect(room).then(
      () => 'joined',
      (err: Error) => err.message,
    );
  // past the wait for the relay's welcome, so a connect that did open a socket settles too
  await vi.runAllTimersAsync();
  return { said: await outcome, opened, search };
}

describe('connecting to the relay', () => {
  it('says a broken link is broken before the player is asked to agree to the relay', async () => {
    search = '?net=relay&room=abcdefg';
    let asked = false;
    const said = await connect(Connector.RELAY, 'abcdefg', async () => {
      asked = true;
    }).then(
      () => 'joined',
      (err: Error) => err.message,
    );
    expect(said).toMatch(/link is broken/);
    expect(asked).toBe(false);
    expect(opened).toEqual([]);
  });

  it('says a link from another version is one before the player is asked to agree to the relay', async () => {
    search = '?net=relay&room=abcdefghijkm&build=other-build';
    let asked = false;
    const said = await connect(Connector.RELAY, 'abcdefghijkm', async () => {
      asked = true;
    }).then(
      () => 'joined',
      (err: Error) => err.message,
    );
    expect(said).toMatch(/another version/);
    expect(asked).toBe(false);
    expect(opened).toEqual([]);
    // already this build's, so a reload joins the room in this version
    expect(search).toBe('?net=relay&room=abcdefghijkm&build=test-build');
  });

  it('asks the player to agree to the relay for a whole link of this build, or of none', async () => {
    for (const query of ['?net=relay&room=abcdefghijkm&build=test-build', '?net=relay&room=abcdefghijkm']) {
      vi.useFakeTimers();
      search = query;
      let asked = false;
      const joining = connect(Connector.RELAY, 'abcdefghijkm', async () => {
        asked = true;
      }).catch(() => 'no welcome');
      await vi.runAllTimersAsync(); // past the wait for the relay, which never answers here
      await joining;
      expect(asked).toBe(true);
      expect(search).toBe(query);
    }
  });
});

describe('RelayRoom.connect', () => {
  it('stops with a line for the player when the link names a room id cut short', async () => {
    const { said, opened, search } = await connectAt('?lab=multiplayer&net=relay&room=abcdefg');
    expect(said).toMatch(/link is broken/);
    // nothing joined, and the address still says what the friend sent
    expect(opened).toEqual([]);
    expect(search).toBe('?lab=multiplayer&net=relay&room=abcdefg');
  });

  it('stops the same way for a room id a chat app changed', async () => {
    const { said, opened } = await connectAt('?room=abcdefghijkm.');
    expect(said).toMatch(/link is broken/);
    expect(opened).toEqual([]);
  });

  it('stops the same way for a link cut right after room=', async () => {
    const { said, opened } = await connectAt('?lab=multiplayer&net=relay&room=');
    expect(said).toMatch(/link is broken/);
    expect(opened).toEqual([]);
  });

  it('says the link is broken, not that it is from another version, when it is both', async () => {
    const { said, search } = await connectAt('?room=abcdefg&build=other-build');
    expect(said).toMatch(/link is broken/);
    // a reload wouldn't mend it, so the address isn't moved to this build
    expect(search).toBe('?room=abcdefg&build=other-build');
  });

  it('stops a link from another version without connecting, and moves the address to this one', async () => {
    const { said, opened, search } = await connectAt('?room=abcdefghijkm&build=other-build');
    expect(said).toMatch(/another version/);
    expect(opened).toEqual([]);
    expect(search).toBe('?room=abcdefghijkm&build=test-build');
  });

  it('joins with a link from before builds were written', async () => {
    const { opened, search } = await connectAt('?room=abcdefghijkm');
    expect(search).toBe('?room=abcdefghijkm');
    expect(opened).toHaveLength(1);
  });

  it('makes a new room, and puts it in the address, when the link names none', async () => {
    const { opened, search } = await connectAt('?lab=multiplayer&net=relay');
    const room = new URLSearchParams(search).get(NetParam.ROOM) ?? '';
    expect(room).toHaveLength(ROOM_ID_LENGTH);
    expect(ROOM_ID.test(room)).toBe(true);
    expect(new URLSearchParams(search).get(NetParam.BUILD)).toBe('test-build');
    expect(opened).toHaveLength(1);
    expect(opened[0].endsWith('/' + room)).toBe(true);
  });

  it('joins the room a whole link names, keeping the address', async () => {
    const { opened, search } = await connectAt('?room=abcdefghijkm&build=test-build');
    expect(search).toBe('?room=abcdefghijkm&build=test-build');
    expect(opened).toHaveLength(1);
    expect(opened[0].endsWith('/abcdefghijkm')).toBe(true);
  });
});

describe('a room left with Back', () => {
  /** The socket the room was joined on. */
  let socket: { onmessage: ((e: { data: string }) => void) | null; onclose: ((e: { code: number }) => void) | null };
  /** What the page listens for, by event name. */
  let listeners: Map<string, (e: { persisted?: boolean }) => void>;

  beforeEach(() => {
    listeners = new Map();
    vi.stubGlobal('addEventListener', (name: string, fn: (e: { persisted?: boolean }) => void) => {
      listeners.set(name, fn);
    });
    vi.stubGlobal(
      'WebSocket',
      class {
        static OPEN = 1;
        readyState = 1;
        onmessage: ((e: { data: string }) => void) | null = null;
        onclose: ((e: { code: number }) => void) | null = null;
        constructor() {
          socket = this;
        }
        // as a browser does, the close is heard after this side asks for it
        close() {
          queueMicrotask(() => this.onclose?.({ code: 1000 }));
        }
      },
    );
  });

  /** Joins a room with one other player in it, and gives the room and what it has told the player. */
  async function joined() {
    search = '?room=abcdefghijkm&build=test-build';
    const joining = RelayRoom.connect('abcdefghijkm');
    socket.onmessage?.({ data: news({ t: RelayNews.WELCOME, me: 'me', host: 'friend', peers: ['friend'] }) });
    const room = await joining,
      told: string[] = [];
    room.roomLink.whenLost(why => told.push(why));
    return { room, told };
  }

  /** The browser hides the page to keep it for Back, then shows it again. */
  async function backAndForth() {
    listeners.get('pagehide')?.({ persisted: true });
    await Promise.resolve();
    listeners.get('pageshow')?.({ persisted: true });
  }

  it('says the player left the room when Back brings the page back', async () => {
    const { room, told } = await joined(),
      gone: string[] = [];
    room.left = peer => gone.push(peer);
    await backAndForth();
    expect(told).toEqual(['You left the room when you left the page. Reload to join again.']);
    // the friend is let go of, and with them the cars they drove
    expect(gone).toEqual(['friend']);
  });

  // the relay says the host left and then closes the connection, which can reach the page seconds later
  it.each([
    ['the news that they left', () => socket.onmessage?.({ data: news({ t: RelayNews.LEAVE, id: 'friend' }) })],
    ['the close', () => {}],
  ])('has the host the relay named, whatever the messages say, until %s ends the room', async (_name, hearNews) => {
    const { room, told } = await joined(),
      hostWhenLeft: string[] = [];
    room.left = () => hostWhenLeft.push(room.host);
    socket.onmessage?.({ data: news({ t: RelayNews.JOIN, id: 'cheat' }) });
    for (const m of [{ host: 'cheat' }, { t: 'welcome', me: 'me', host: 'cheat', peers: ['cheat'] }])
      socket.onmessage?.({ data: passOn('cheat', JSON.stringify(m)) });
    expect(room.host).toBe('friend');
    hearNews();
    if (hostWhenLeft.length) socket.onmessage?.({ data: news({ t: RelayNews.JOIN, id: 'late' }) });
    socket.onclose?.({ code: RelayClose.HOST_LEFT });
    expect(hostWhenLeft).toEqual(['me', 'me']); // the host, and the other guest
    expect(told).toEqual(['The host left, which ends the room. Reload to join again.']);
  });

  it('drops what a player sends past the rate unparsed, whatever the relay let through', async () => {
    const { room } = await joined(),
      heard = vi.fn();
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    room.receive = heard;
    const parse = vi.spyOn(JSON, 'parse');
    for (let i = 0; i < 300; i++) socket.onmessage?.({ data: passOn('friend', '{"a":1}') });
    expect([parse.mock.calls.length, heard.mock.calls.length]).toEqual([200, 200]);
    vi.restoreAllMocks();
  });

  it('says nothing on Back after the player left the room on purpose', async () => {
    const { room, told } = await joined();
    room.close();
    await backAndForth();
    expect(told).toEqual([]);
  });

  it('says nothing when the page is shown the first time', async () => {
    const { told } = await joined();
    listeners.get('pageshow')?.({ persisted: false });
    expect(told).toEqual([]);
  });
});
