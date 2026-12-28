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
  channels: Record<string, { readyState: string; onopen?: () => void; onmessage?: (e: { data: unknown }) => void }> =
    {};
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
  return [transport, text => new FakeBroadcastChannel(mine.name).postMessage({ from: 'peer', text }), 'peer'];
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

it('a tab hears what another tab of its room sends', () => {
  const a = tabsTransport('room'),
    b = tabsTransport('room'),
    heard = vi.fn();
  b.receive = heard;
  a.send({ host: 'a', snap: undefined }, true);
  expect(heard).toHaveBeenCalledExactlyOnceWith(a.me, { host: 'a' });
});
