// Multiplayer prototype (lab: multiplayer, the design in #1457): the webrtc connector. Two browsers talk straight to
// each other, with no server of ours in between. To find each other they need to swap a description of how to be
// reached; here the players carry it by hand, as a code one pastes to the other and a reply code back.
// Page code: it uses RTCPeerConnection.
//
// What a player gives away: the codes hold their network addresses, and the friend they connect to sees the address
// they connect from. To be reached from outside their home network a browser asks a STUN server what its public
// address is; that server sees the address, and nothing of the game. ?stun=off asks none (same network only), and
// ?stun=host:port asks another one.
import { MAX_ROSTER, mayAnswer, type Outgoing, readSignal, toOffer } from './introductions';
import { randomId } from './random-id';
import type { Invites, Transport } from './transport';

// Cloudflare's public one: its docs say anyone may use it, free. Ours to pick again when the game has a server
const DEFAULT_STUN = 'stun.cloudflare.com:3478';
const CODE_PREFIX = 'vj1.'; // a code of another version is refused, not misread
const MAX_CODE_CHARS = 20_000,
  MAX_SIGNAL_BYTES = 64_000, // what a code may unpack to: a pasted code is input from outside
  MAX_MESSAGE_CHARS = 256_000;
const GATHER_MS = 4000; // wait this long for the browser to find its addresses, then go with what it has
const FAST_BACKLOG_BYTES = 64_000; // with this much unsent, a snapshot is skipped: a newer one follows
const CONNECT_MS = 20_000; // after the reply is pasted, give up on a connection not open by then
// a player offers again through the same friend at most this often: each offer builds a connection and asks STUN
const REOFFER_MS = 5000;
// after making a reply, give up on a connection not open by then: the friend has to get the reply from a chat and paste
// it, which can take a while, and this end never hears that they gave up
const REPLY_WAIT_MS = 5 * 60_000;
const MAX_PENDING = 4; // invites out, or replies sent, at once; a fifth closes the oldest, which nobody finished

/**
 * What a code holds. `invite` ties a reply to its invite, so a host can have several out at once. `build` is the
 * game's: a car's id or a message can mean something else in another build.
 */
type Signal = { from: string; invite: string; type: 'offer' | 'answer'; sdp: string; build: string };
// `signal` carries the connector's own messages, which introduce players to each other; the game never sees them
type Link = { pc: RTCPeerConnection; reliable: RTCDataChannel; fast: RTCDataChannel; signal: RTCDataChannel };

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
  // non-empty, as introductions.ts wants every id in a roster: one empty id would spoil every roster this player sends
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
    // links being made to players met through another (`via`), by their id: offered, or answered
    introduced = new Map<string, { link: Link; via: Link; at: number }>(); // `at`: performance.now() when begun
  let failures = 0, // links whose codes were swapped, and that never opened
    joined = 0; // links whose codes were swapped, and that opened

  // both ends make the same three channels, so neither waits for the other to open them
  function makeLink(): Link {
    const pc = new RTCPeerConnection({ iceServers: iceServers() }),
      link = {
        pc,
        reliable: pc.createDataChannel('reliable', { negotiated: true, id: 0 }),
        fast: pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }),
        signal: pc.createDataChannel('signal', { negotiated: true, id: 2 }),
      };
    every.add(link);
    return link;
  }

  function shut(link: Link) {
    every.delete(link);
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

  // A room as big as a roster may name is full: no more links, made by hand, introduced or made up. A bigger room
  // would send rosters the others refuse, which would stop introductions for everyone
  const full = () => links.size + introduced.size >= MAX_ROSTER;

  // an id that is this player's or already in the room is refused: a code could otherwise take a player's place
  function refuse(peer: string) {
    if (peer === me) throw new Error('That is your own code. Send it to a friend.');
    if (links.has(peer)) throw new Error('That friend is already here.');
    if (links.size >= MAX_ROSTER) throw new Error('The room is full.');
  }

  // Who the other end is comes from the code they sent, never from a message, and is refused when it is taken: a
  // message can't speak as another player. What the code says is still only the word of whoever wrote it.
  // `final`: this end has both codes, so a link that fails now has failed. The end that made the reply starts trying
  // before the friend has pasted it, and its browser may call that a failure first, so it waits for its friend's word.
  // `byHand`: the codes were swapped by the players, so a failure is theirs to hear about; an introduction fails quietly.
  // What it returns gives up on the link if it hasn't opened, final or not: for a timer to call
  function connect(link: Link, peer: string, final: boolean, byHand = true) {
    const { pc, reliable, fast, signal } = link;
    let opened = false;
    // the two browsers found no way to each other; a link that opened and then broke is a player who left
    const fail = () => {
      if (opened || !every.has(link) || !final) return;
      if (byHand) failures++;
      gone();
    };
    const gone = () => {
      shut(link); // also a link that never opened: its friend never pasted the reply
      if (introduced.get(peer)?.link === link) introduced.delete(peer);
      if (links.get(peer) !== link) return;
      links.delete(peer);
      transport.left(peer);
    };
    const hear = (e: MessageEvent) => {
      if (typeof e.data !== 'string' || e.data.length > MAX_MESSAGE_CHARS) return;
      let data: unknown;
      try {
        data = JSON.parse(e.data);
      } catch {
        return;
      }
      transport.receive(peer, data);
    };
    reliable.onmessage = fast.onmessage = hear;
    const open = () => {
      if (opened) return; // run at once when the channel is open already, and its event may follow
      opened = true;
      for (const [id, l] of answered) if (l === link) answered.delete(id);
      // two codes with one id, both pasted before either connected: the first to connect keeps it. And a room that
      // filled up while this link was being made has no place for it
      if (links.has(peer) || links.size >= MAX_ROSTER) {
        // a friend refused for a full room hears why; one already linked another way is here, so their swap is done
        if (byHand && links.has(peer)) joined++;
        else if (byHand) failures++;
        return gone(); // gone, not only shut: a refused introduction would hold its place in the room for good
      }
      links.set(peer, link);
      if (byHand) joined++;
      // a link to the same player still being made another way isn't needed now
      const other = introduced.get(peer);
      if (other && other.link !== link) shut(other.link);
      introduced.delete(peer);
      tellRoster();
    };
    reliable.onopen = open;
    signal.onmessage = e => introduce(link, peer, e.data);
    signal.onopen = () => {
      if (links.get(peer) === link) tellRoster();
    };
    reliable.onclose = gone;
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        if (opened) gone();
        else fail();
      } else if (pc.connectionState === 'closed') gone();
    };
    // on a fast network the channel can open while the reply was still being read, before anyone listened
    if (reliable.readyState === 'open') open();
    return () => {
      final = true;
      fail();
    };
  }

  function sendSignal(link: Link, message: object) {
    if (link.signal.readyState !== 'open') return;
    try {
      link.signal.send(JSON.stringify(message));
    } catch {
      // the channel closed under us: `gone` follows
    }
  }

  // tells every linked player who this one is linked to, so each can meet the ones they haven't
  function tellRoster() {
    const peers = [...links.keys()];
    for (const link of links.values()) sendSignal(link, { peers });
  }

  // A message on `via`'s signal channel, from the linked player `viaPeer`. What it says is input from outside: checked,
  // and acted on only while `via` is linked. Who an introduced player is comes from the player in the middle, never
  // from the one introduced, so they are trusted as far as that friend is.
  function introduce(via: Link, viaPeer: string, data: unknown) {
    if (links.get(viaPeer) !== via || typeof data !== 'string' || data.length > MAX_MESSAGE_CHARS) return;
    let m: ReturnType<typeof readSignal>;
    try {
      m = readSignal(JSON.parse(data));
    } catch {
      return;
    }
    if (!m) return;
    if ('peers' in m) {
      for (const id of toOffer(m.peers, me, id => links.has(id) || introduced.has(id))) void meet(id, via);
    } else if ('to' in m) {
      // passing on, between two players this one is linked to, saying who it is from
      const to = links.get(m.to);
      if (to && m.to !== viaPeer) sendSignal(to, { from: viaPeer, type: m.type, sdp: m.sdp });
    } else if (m.type === 'offer') {
      if (!mayAnswer(m.from, me, id => links.has(id))) return;
      // they offered again, through the same friend: the first one died on their end. Through another friend, it
      // could be that friend speaking for them, so the introduction under way stays
      const old = introduced.get(m.from);
      if (old ? old.via !== via || performance.now() - old.at < REOFFER_MS : full()) return;
      if (old) shut(old.link);
      void meet(m.from, via, m.sdp);
    } else {
      const made = introduced.get(m.from);
      if (made?.via !== via || made.link.pc.signalingState !== 'have-local-offer') return;
      made.link.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {
        shut(made.link);
        if (introduced.get(m.from) === made) introduced.delete(m.from);
      });
    }
  }

  // Makes a link to a player met through `via`: an offer, or the answer to their `offer`, sent through `via`. It is
  // given up on quietly if it isn't open in CONNECT_MS.
  async function meet(peer: string, via: Link, offer?: string) {
    if (!offer && full()) return;
    const link = makeLink();
    introduced.set(peer, { link, via, at: performance.now() });
    setTimeout(connect(link, peer, true, false), CONNECT_MS);
    try {
      if (offer) {
        await link.pc.setRemoteDescription({ type: 'offer', sdp: offer });
        await link.pc.setLocalDescription(await link.pc.createAnswer());
      } else await link.pc.setLocalDescription(await link.pc.createOffer());
      const sdp = await described(link.pc);
      if (introduced.get(peer)?.link !== link) return;
      const out: Outgoing = { to: peer, type: offer ? 'answer' : 'offer', sdp };
      sendSignal(via, out);
    } catch {
      shut(link);
      if (introduced.get(peer)?.link === link) introduced.delete(peer);
    }
  }

  const stun = stunServer();
  const invites: Invites = {
    notice: stun
      ? 'Making a code asks ' + stun + ' for your public address. Everyone in the room sees your address too.'
      : 'Making a code asks no server, so it only works on the same network. Everyone in the room sees your address.',
    get joined() {
      return joined;
    },
    get failures() {
      return failures;
    },
    // every link not connected yet: invites out, replies sent, and invites finished and still trying, but not the
    // introductions to the room, which the player never started
    cancel() {
      const keep = new Set([...links.values(), ...[...introduced.values()].map(i => i.link)]);
      for (const l of every) if (!keep.has(l)) shut(l);
      pending.clear();
      answered.clear();
    },
    async invite() {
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
      setTimeout(connect(link, offer.from, false), REPLY_WAIT_MS);
      keep(answered, offer.invite, link);
      return pack({ from: me, invite: offer.invite, type: 'answer', sdp: await described(link.pc), build: __BUILD__ });
    },
    async finish(code) {
      const answer = await unpack(code, 'answer'),
        link = pending.get(answer.invite);
      if (!link) throw new Error('That reply is to another invite. Make a new invite and try again.');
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
      // a browser can take longer than this to call a connection failed; by then the players have waited long enough
      setTimeout(connect(link, answer.from, true), CONNECT_MS);
    },
  };

  const transport: Transport & { invites: Invites } = {
    me,
    invites,
    send(data, reliable) {
      const text = JSON.stringify(data);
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
