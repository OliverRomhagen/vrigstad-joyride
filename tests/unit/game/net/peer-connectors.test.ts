import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_MESSAGE_BYTES } from '#game/net/relay-protocol';
import { tabsTransport } from '#game/net/tabs-transport';
import type { Transport } from '#game/net/transport';
import { webrtcTransport } from '#game/net/webrtc-transport';

/** What the other end can put on the wire: text the connector reads as one message. */
type Say = (text: string) => void;

/** A browser's channel, without the browser: every open channel of one name hears the others' posts. */
class FakeBroadcastChannel {
  static open: FakeBroadcastChannel[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  constructor(readonly name: string) {
    FakeBroadcastChannel.open.push(this);
  }
  postMessage(data: unknown) {
    for (const c of FakeBroadcastChannel.open)
      if (c !== this && c.name === this.name) c.onmessage?.({ data: structuredClone(data) });
  }
  close() {
    FakeBroadcastChannel.open = FakeBroadcastChannel.open.filter(c => c !== this);
  }
}

/** One end of a WebRTC connection that finds its way at once, with channels the test opens and speaks on. */
class FakePeerConnection {
  static made: FakePeerConnection[] = [];
  channels: Record<
    string,
    {
      readyState: string;
      send: (text: string) => void;
      onopen?: () => void;
      onclose?: () => void;
      onmessage?: (e: { data: unknown }) => void;
    }
  > = {};
  iceGatheringState = 'complete';
  localDescription = { sdp: 'sdp' };
  constructor() {
    FakePeerConnection.made.push(this);
  }
  createDataChannel(label: string) {
    const channel = { readyState: 'connecting', send: () => {} };
    this.channels[label] = channel;
    return channel;
  }
  createOffer = async () => ({});
  createAnswer = async () => ({});
  setLocalDescription = async () => {};
  setRemoteDescription = async () => {};
  close() {}
}

async function tabs(): Promise<[Transport, Say, string]> {
  const transport = tabsTransport('room'),
    [mine] = FakeBroadcastChannel.open;
  return [transport, text => new FakeBroadcastChannel(mine.name).postMessage({ from: 'peer', since: 1, text }), 'peer'];
}

/** A friend connected by swapped codes; `label` is the channel they speak on. */
async function webrtc(label: string): Promise<[Transport, Say, string]> {
  const transport = webrtcTransport(),
    friend = webrtcTransport();
  await transport.invites.finish(await friend.invites.accept(await transport.invites.invite()));
  const { channels } = FakePeerConnection.made[0];
  channels.reliable.onopen!();
  return [transport, text => channels[label].onmessage!({ data: text }), friend.me];
}

beforeEach(() => {
  FakeBroadcastChannel.open = [];
  FakePeerConnection.made = [];
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  vi.stubGlobal('__BUILD__', 'test-build');
  vi.stubGlobal('location', { search: '?stun=off' });
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  vi.stubGlobal('RTCPeerConnection', FakePeerConnection);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each([
  ['tabs', tabs],
  ['webrtc, reliable', () => webrtc('reliable')],
  ['webrtc, fast', () => webrtc('fast')],
])('a message from a peer over %s', (_name, connect) => {
  it('is dropped unparsed when it is a byte over the relay’s limit, and said so once', async () => {
    const [transport, say, peer] = await connect(),
      heard = vi.fn(),
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    transport.receive = heard;
    // {"a":"…"} is 8 bytes around the text
    const ofBytes = (bytes: number, fill = 'a') =>
      `{"a":"${fill.repeat(Math.floor((bytes - 8) / Buffer.byteLength(fill)))}"}`;
    const whole = ofBytes(MAX_MESSAGE_BYTES);
    expect(Buffer.byteLength(whole)).toBe(32_768);
    say(whole);
    expect(heard).toHaveBeenCalledExactlyOnceWith(peer, JSON.parse(whole));
    expect(warn).not.toHaveBeenCalled();
    // € is one character and three bytes: a third as many characters fill the limit
    const euros = ofBytes(MAX_MESSAGE_BYTES, '€');
    say(euros);
    expect(heard).toHaveBeenCalledTimes(2);

    const parse = vi.spyOn(JSON, 'parse');
    say(ofBytes(MAX_MESSAGE_BYTES + 1));
    say(ofBytes(MAX_MESSAGE_BYTES + 3, '€'));
    say('a'.repeat(1_000_000));
    expect(parse).not.toHaveBeenCalled();
    expect(heard).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(1);

    // the peer is still heard after it
    say('{"host":"x"}');
    expect(heard).toHaveBeenLastCalledWith(peer, { host: 'x' });
  });

  it('is dropped unparsed when the peer sends faster than the relay would pass on, and said so once', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000),
      [transport, say] = await connect(),
      heard = vi.fn(),
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    transport.receive = heard;
    const parse = vi.spyOn(JSON, 'parse');
    const flood = (n: number) => {
      for (let i = 0; i < n; i++) say('{"a":1}');
    };
    flood(200); // the whole of a burst's allowance
    expect([parse.mock.calls.length, heard.mock.calls.length]).toEqual([200, 200]);
    expect(warn).not.toHaveBeenCalled();
    flood(1000);
    expect([parse.mock.calls.length, heard.mock.calls.length]).toEqual([200, 200]);
    now.mockReturnValue(1100); // a tenth of a second on: ten more
    flood(1000);
    expect([parse.mock.calls.length, heard.mock.calls.length]).toEqual([210, 210]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('is dropped when it is no JSON, or no text', async () => {
    const [transport, say] = await connect(),
      heard = vi.fn();
    transport.receive = heard;
    say('{"host":');
    say('');
    for (const odd of [undefined, null, 7, { host: 'x' }, new ArrayBuffer(8)]) say(odd as never);
    expect(heard).not.toHaveBeenCalled();
  });
});

it('over WebRTC a message too big for the friend to take is not sent, and the console says so', async () => {
  const [transport] = await webrtc('reliable'),
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {}),
    send = vi.spyOn(FakePeerConnection.made[0].channels.reliable, 'send');
  FakePeerConnection.made[0].channels.reliable.readyState = 'open';
  transport.send({ a: 'a'.repeat(MAX_MESSAGE_BYTES) }, true);
  expect(send).not.toHaveBeenCalled();
  expect(warn).toHaveBeenCalledTimes(1);
  transport.send({ a: 'a' }, true);
  expect(send).toHaveBeenCalledExactlyOnceWith('{"a":"a"}');
});

it('a tab that left and came back starts with a whole allowance again', () => {
  vi.spyOn(performance, 'now').mockReturnValue(1000);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const transport = tabsTransport('room'),
    other = new FakeBroadcastChannel(FakeBroadcastChannel.open[0].name),
    heard = vi.fn();
  transport.receive = heard;
  for (let i = 0; i < 250; i++) other.postMessage({ from: 'peer', since: 1e15, text: '{}' });
  other.postMessage({ from: 'peer', since: 1e15, bye: true });
  other.postMessage({ from: 'peer', since: 1e15, text: '{}' });
  expect(heard).toHaveBeenCalledTimes(201);
});

it('a tab hears what another tab of its room sends', () => {
  const a = tabsTransport('room'),
    b = tabsTransport('room'),
    heard = vi.fn();
  b.receive = heard;
  a.send({ host: 'a', snap: undefined }, true);
  expect(heard).toHaveBeenCalledExactlyOnceWith(a.me, { host: 'a' });
});

describe('the host over tabs', () => {
  const open = (at: number) => {
      vi.spyOn(performance, 'now').mockReturnValue(at);
      return tabsTransport('room');
    },
    hosts = (tabs: Transport[]) => tabs.map(t => t.host);

  it('is the tab that opened the room first, whatever its messages or the others’ say', () => {
    const a = open(1000),
      b = open(2000),
      c = open(3000);
    expect(hosts([a, b, c])).toEqual([a.me, b.me, c.me]); // each alone until it hears another
    c.send({ host: c.me }, true);
    expect(hosts([a, b])).toEqual([a.me, b.me]);
    b.send({}, true);
    a.send({}, true);
    expect(hosts([a, b, c])).toEqual([a.me, a.me, a.me]);
    c.send({ host: c.me, since: 0 }, true);
    expect(hosts([a, b, c])).toEqual([a.me, a.me, a.me]);
  });

  it('leaving ends the room, and another tab leaving doesn’t', () => {
    const a = open(1000),
      b = open(2000),
      c = open(3000);
    a.send({}, true);
    const left = vi.fn(),
      heard = vi.fn();
    b.left = left;
    b.receive = heard;
    c.close();
    expect(left).toHaveBeenLastCalledWith(c.me);
    expect(b.host).toBe(a.me);
    const d = open(4000);
    a.send({}, true);
    a.close();
    expect(left).toHaveBeenLastCalledWith(a.me);
    expect(hosts([b, d])).toEqual([b.me, d.me]);
    heard.mockClear();
    d.send({}, true); // b and d are in no room any more
    expect(heard).not.toHaveBeenCalled();
  });
});

describe('the host over WebRTC', () => {
  it('is the player who sent the invite, on both ends, until the friend leaves', async () => {
    const maker = webrtcTransport(),
      friend = webrtcTransport();
    expect([maker.host, friend.host]).toEqual([maker.me, friend.me]);
    await maker.invites.finish(await friend.invites.accept(await maker.invites.invite()));
    expect([maker.host, friend.host]).toEqual([maker.me, friend.me]); // not connected yet
    const [makersEnd, friendsEnd] = FakePeerConnection.made;
    for (const end of [makersEnd, friendsEnd]) end.channels.reliable.onopen!();
    expect([maker.host, friend.host]).toEqual([maker.me, maker.me]);
    makersEnd.channels.reliable.onmessage!({ data: JSON.stringify({ host: friend.me }) });
    expect(maker.host).toBe(maker.me);
    let hostAsHeard = '';
    friend.left = () => {
      hostAsHeard = friend.host;
    };
    friendsEnd.channels.reliable.onclose!();
    expect(hostAsHeard).toBe(friend.me);
  });
});
