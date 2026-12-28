// Multiplayer prototype (lab: multiplayer, the design in #1457): the webrtc connector. Two browsers talk straight to
// each other, with no server of ours in between. To find each other they need to swap a description of how to be
// reached; here the players carry it by hand, as a code one pastes to the other and a reply code back.
// Page code: it uses RTCPeerConnection.
//
// What a player gives away: the codes hold their network addresses, and the friend they connect to sees the address
// they connect from. To be reached from outside their home network a browser asks a STUN server what its public
// address is; that server sees the address, and nothing of the game. ?stun=off asks none (same network only), and
// ?stun=host:port asks another one.

import { PeerReader } from './peer-reader';
import { randomId } from './random-id';
import { tooBig } from './relay-protocol';
import type { Invites, Transport } from './transport';

// Cloudflare's public one: its docs say anyone may use it, free. Ours to pick again when the game has a server
const DEFAULT_STUN = 'stun.cloudflare.com:3478';
const CODE_PREFIX = 'vj1.'; // a code of another version is refused, not misread
const MAX_CODE_CHARS = 20_000,
  MAX_SIGNAL_BYTES = 64_000; // what a code may unpack to: a pasted code is input from outside
const GATHER_MS = 4000; // wait this long for the browser to find its addresses, then go with what it has
const FAST_BACKLOG_BYTES = 64_000; // with this much unsent, a snapshot is skipped: a newer one follows
const CONNECT_MS = 20_000; // after the reply is pasted, give up on a connection not open by then
// you and one friend: a third player would link to only one of you and never see the other. Rooms of more, met through
// one link, are stage 2 (#735), which the relay brings
const MAX_FRIENDS = 1;
const FULL = 'The room is full: it is two players for now.';
// after making a reply, give up on a connection not open by then: the friend has to get the reply from a chat and paste
// it, which can take a while, and this end never hears that they gave up
const REPLY_WAIT_MS = 5 * 60_000;
// a friend's connection gone quiet (their network dropped, their tab crashed) gets this long to come back before the
// room lets them go and has a place again: a browser calls it failed only some 30 s later. Short blips come back well
// within it; a phone that suspends the page (#1402) stays out no longer than this either
const DISCONNECTED_MS = 15_000;
// a friend this end can't take still gets a connection, only to hear why on it before it closes: long enough for the
// one message to leave
const TURN_AWAY_MS = 1000;
// the one message the connector sends itself, on a link it turns away; the game never sees it
type Refusal = { refused: 'full' };
const isRefusal = (d: unknown): d is Refusal => !!d && typeof d === 'object' && (d as Refusal).refused === 'full';
// the other message it sends itself: as a link opens and is kept, so the far end counts the friend as joined whether or
// not their game is running (a paused game sends no snapshots); the game never sees it
type Hello = { hello: 1 };
const isHello = (d: unknown): d is Hello => !!d && typeof d === 'object' && (d as Hello).hello === 1;
const MAX_PENDING = 4; // invites out, or replies sent, at once; a fifth closes the oldest, which nobody finished

/**
 * What a code holds. `invite` ties a reply to its invite, so a host can have several out at once. `build` is the
 * game's: a car's id or a message can mean something else in another build.
 */
type Signal = { from: string; invite: string; type: 'offer' | 'answer'; sdp: string; build: string };
type Link = { pc: RTCPeerConnection; reliable: RTCDataChannel; fast: RTCDataChannel };

const b64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));

// through a compression stream, reading at most `max` bytes of what comes out
async function pipe(bytes: Uint8Array<ArrayBuffer>, through: CompressionStream | DecompressionStream, max: number) {
  const reader = new Blob([bytes]).stream().pipeThrough(through).getReader(),
    chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      void reader.cancel();
      throw new Error('too big');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

async function pack(signal: Signal) {
  const bytes = new TextEncoder().encode(JSON.stringify(signal));
  return CODE_PREFIX + b64(await pipe(bytes, new CompressionStream('deflate-raw'), MAX_SIGNAL_BYTES));
}

async function unpack(code: string, type: Signal['type']): Promise<Signal> {
  const wrong = new Error(
    type === 'offer' ? 'That is not an invite code.' : 'That is not a reply code. Paste the code your friend got.',
  );
  const text = code.trim();
  if (!text.startsWith(CODE_PREFIX) || text.length > MAX_CODE_CHARS) throw wrong;
  let s: Signal;
  try {
    const bytes = await pipe(
      unb64(text.slice(CODE_PREFIX.length)),
      new DecompressionStream('deflate-raw'),
      MAX_SIGNAL_BYTES,
    );
    s = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw wrong;
  }
  // non-empty and short: an id names a player, and is input from outside
  const isStr = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length < 80;
  if (!s || !isStr(s.from) || !isStr(s.invite) || s.type !== type || typeof s.sdp !== 'string') throw wrong;
  if (s.build !== __BUILD__)
    throw new Error('That code is from another version of the game. Both of you reload the page, then start again.');
  return s;
}

/** The STUN server to ask, as host:port, or '' for none. */
function stunServer() {
  const stun = new URLSearchParams(location.search).get('stun') ?? DEFAULT_STUN;
  return stun === 'off' ? '' : stun;
}

function iceServers(): RTCIceServer[] {
  const stun = stunServer();
  return stun ? [{ urls: 'stun:' + stun }] : [];
}

// the description with every address the browser found in it, so one code carries all of it
async function described(pc: RTCPeerConnection) {
  if (pc.iceGatheringState !== 'complete')
    await new Promise<void>(done => {
      const check = () => {
        if (pc.iceGatheringState !== 'complete') return;
        clearTimeout(timer);
        pc.removeEventListener('icegatheringstatechange', check);
        done();
      };
      const timer = setTimeout(done, GATHER_MS);
      pc.addEventListener('icegatheringstatechange', check);
    });
  return pc.localDescription!.sdp;
}

/** A room of browsers connected straight to each other. Nobody is in it until an invite is swapped. */
export function webrtcTransport(): Transport & { invites: Invites } {
  const me = randomId(),
    links = new Map<string, Link>(), // the players connected, by id
    pending = new Map<string, Link>(), // invites out, by invite id, waiting for their reply
    answered = new Map<string, Link>(), // replies sent, by invite id, waiting for the friend to paste them
    every = new Set<Link>(), // every link not closed yet, connected or not, for `close`
    // links whose codes are both swapped, or whose reply was sent, that haven't opened yet: each holds its place in
    // the room, so a second friend is turned away at the code, before their link can open and be dropped
    connecting = new Set<Link>(),
    reader = new PeerReader(
      () => performance.now(),
      line => console.warn(line),
    );
  let failure = '', // why the last failure happened, when the other end said
    host = me, // whoever sent the invite made the room
    failures = 0, // links whose codes were swapped, and that never opened
    joined = 0; // links whose codes were swapped, and that opened

  // both ends make the same two channels, so neither waits for the other to open them
  function makeLink(): Link {
    const pc = new RTCPeerConnection({ iceServers: iceServers() }),
      link = {
        pc,
        reliable: pc.createDataChannel('reliable', { negotiated: true, id: 0 }),
        fast: pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }),
      };
    every.add(link);
    return link;
  }

  function shut(link: Link) {
    every.delete(link);
    connecting.delete(link);
    reader.forget(link);
    link.pc.close();
  }

  // adds a link waiting on the friend, closing the oldest past MAX_PENDING
  function keep(waiting: Map<string, Link>, id: string, link: Link) {
    waiting.set(id, link);
    for (const [old, l] of waiting) {
      if (waiting.size <= MAX_PENDING) break;
      waiting.delete(old);
      shut(l);
    }
  }

  // a friend here, or one on the way, fills the room
  const full = () => links.size + connecting.size >= MAX_FRIENDS;

  // A friend whose reply came when the room was full: the connection is made all the same, so they hear why on it
  // rather than wait out REPLY_WAIT_MS for a reply that never connects; then it closes. Nothing else is said on it.
  function turnAway(link: Link, sdp: string) {
    const bye = () => setTimeout(() => shut(link), TURN_AWAY_MS);
    link.reliable.onopen = () => {
      try {
        link.reliable.send(JSON.stringify({ refused: 'full' } satisfies Refusal));
      } catch {
        // closed already: they hear nothing, as before
      }
      bye();
    };
    setTimeout(() => shut(link), CONNECT_MS);
    link.pc.setRemoteDescription({ type: 'answer', sdp }).catch(() => shut(link));
  }

  // an id that is this player's or already in the room is refused: a code could otherwise take a player's place
  function refuse(peer: string) {
    if (peer === me) throw new Error('That is your own code. Send it to a friend.');
    if (links.has(peer)) throw new Error('That friend is already here.');
    if (full()) throw new Error(FULL);
  }

  // Who the other end is comes from the code they sent, never from a message, and is refused when it is taken: a
  // message can't speak as another player. What the code says is still only the word of whoever wrote it.
  // `final`: this end has both codes, so a link that fails now has failed. The end that made the reply starts trying
  // before the friend has pasted it, and its browser may call that a failure first, so it waits for its friend's word.
  // What it returns gives up on the link if it hasn't opened, final or not: for a timer to call
  function connect(link: Link, peer: string, final: boolean) {
    const { pc, reliable, fast } = link,
      maker = final ? me : peer; // the invite was this player's when both codes are here, else the friend's
    let opened = false;
    // the two browsers found no way to each other; a link that opened and then broke is a player who left
    const fail = () => {
      if (opened || !every.has(link) || !final) return;
      failure = '';
      failures++;
      gone();
    };
    let counted = false; // joined is counted at the friend's hello, so a friend who turns this one away never was
    const gone = () => {
      shut(link); // also a link that never opened: its friend never pasted the reply
      if (links.get(peer) !== link) return;
      links.delete(peer);
      host = me;
      transport.left(peer);
    };
    const hear = (e: MessageEvent) => {
      const data = reader.read(link, e.data);
      if (data === undefined) return;
      if (isRefusal(data)) {
        if (counted) return; // only a link that never carried the game can be turned away
        failure = FULL;
        failures++;
        return gone();
      }
      // a link not in the room (one this end is turning away, or a second code of a friend already here) says nothing
      // to the game: it could otherwise be heard as a player, or as the host
      if (links.get(peer) !== link) return;
      if (isHello(data)) {
        if (!counted) {
          counted = true;
          joined++;
        }
        return;
      }
      transport.receive(peer, data);
    };
    reliable.onmessage = fast.onmessage = hear;
    const open = () => {
      if (opened) return; // run at once when the channel is open already, and its event may follow
      opened = true;
      connecting.delete(link);
      for (const [id, l] of answered) if (l === link) answered.delete(id);
      // two codes with one id, both pasted before either connected: the first to connect keeps it. And a room that
      // filled up while this link was being made has no place for it
      if (links.has(peer) || links.size >= MAX_FRIENDS) {
        // one already linked by an earlier code of theirs is here, so their swap is done; a friend refused for a room
        // that filled meanwhile hears why, as a reply that came when it was full does
        if (links.has(peer)) {
          joined++;
          return gone();
        }
        try {
          reliable.send(JSON.stringify({ refused: 'full' } satisfies Refusal));
        } catch {
          // closed already
        }
        setTimeout(gone, TURN_AWAY_MS);
        return;
      }
      links.set(peer, link);
      host = maker;
      try {
        reliable.send(JSON.stringify({ hello: 1 } satisfies Hello));
      } catch {
        // closed already: `gone` follows
      }
    };
    reliable.onopen = open;
    reliable.onclose = gone;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    pc.onconnectionstatechange = () => {
      clearTimeout(quiet);
      if (pc.connectionState === 'failed') {
        if (opened) gone();
        else fail();
      } else if (pc.connectionState === 'closed') gone();
      else if (pc.connectionState === 'disconnected' && opened)
        quiet = setTimeout(() => {
          if (pc.connectionState !== 'connected') gone();
        }, DISCONNECTED_MS);
    };
    // on a fast network the channel can open while the reply was still being read, before anyone listened
    if (reliable.readyState === 'open') open();
    return () => {
      final = true;
      fail();
    };
  }

  const stun = stunServer();
  const invites: Invites = {
    notice: stun
      ? 'Making a code asks ' + stun + ' for your public address. Your friend sees your address too.'
      : 'Making a code asks no server, so it only works on the same network. Your friend sees your address.',
    get joined() {
      return joined;
    },
    get failures() {
      return failures;
    },
    get failure() {
      return failure;
    },
    // every link not connected yet: invites out, replies sent, and invites finished and still trying
    cancel() {
      const keep = new Set(links.values());
      for (const l of every) if (!keep.has(l)) shut(l);
      pending.clear();
      answered.clear();
    },
    async invite() {
      if (full()) throw new Error(FULL);
      const link = makeLink(),
        invite = randomId();
      await link.pc.setLocalDescription(await link.pc.createOffer());
      keep(pending, invite, link);
      return pack({ from: me, invite, type: 'offer', sdp: await described(link.pc), build: __BUILD__ });
    },
    async accept(code) {
      const offer = await unpack(code, 'offer');
      refuse(offer.from);
      const link = makeLink();
      try {
        await link.pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
        await link.pc.setLocalDescription(await link.pc.createAnswer());
      } catch {
        shut(link);
        throw new Error('That invite code is damaged. Ask for a new one.');
      }
      connecting.add(link);
      setTimeout(connect(link, offer.from, false), REPLY_WAIT_MS);
      keep(answered, offer.invite, link);
      return pack({ from: me, invite: offer.invite, type: 'answer', sdp: await described(link.pc), build: __BUILD__ });
    },
    async finish(code) {
      const answer = await unpack(code, 'answer'),
        link = pending.get(answer.invite);
      if (!link) throw new Error('That reply is to another invite. Make a new invite and try again.');
      if (answer.from !== me && !links.has(answer.from) && full()) {
        pending.delete(answer.invite);
        turnAway(link, answer.sdp);
        throw new Error(FULL);
      }
      try {
        refuse(answer.from);
      } catch (err) {
        pending.delete(answer.invite);
        shut(link);
        throw err;
      }
      try {
        await link.pc.setRemoteDescription({ type: 'answer', sdp: answer.sdp });
      } catch {
        throw new Error('That reply code is damaged. Ask your friend to make it again.');
      }
      pending.delete(answer.invite);
      connecting.add(link);
      // a browser can take longer than this to call a connection failed; by then the players have waited long enough
      setTimeout(connect(link, answer.from, true), CONNECT_MS);
    },
  };

  const transport: Transport & { invites: Invites } = {
    me,
    get host() {
      return host;
    },
    invites,
    send(data, reliable) {
      const text = JSON.stringify(data);
      // the friend's end drops one unread
      if (tooBig(text)) return console.warn('Lab: multiplayer message too big for a friend to take', text.length);
      for (const link of links.values()) {
        const channel = reliable ? link.reliable : link.fast;
        if (channel.readyState !== 'open' || (!reliable && channel.bufferedAmount > FAST_BACKLOG_BYTES)) continue;
        try {
          channel.send(text);
        } catch {
          // the channel closed under us: `gone` follows
        }
      }
    },
    receive: () => {},
    left: () => {},
    close() {
      for (const link of every) shut(link);
    },
  };
  addEventListener('pagehide', transport.close);
  return transport;
}
