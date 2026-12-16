// Multiplayer prototype (lab: multiplayer, the design in #1457): players introduce each other over the links they
// already have, so a friend invited by one player meets the whole room without swapping codes with each of them.
// Whenever a link opens, both ends tell every player they are linked to who they are linked to (a roster). A player
// who hears of someone they have no link to, and whose id is the lower of the two, offers them a link, through the
// player who told them; the answer comes back the same way. These are the rules and the checks on what a peer
// sends; the webrtc connector carries them. No DOM here.

export const MAX_ROSTER = 16; // a room bigger than this is not a few friends
export const MAX_SDP_CHARS = 64_000; // as much as a code may unpack to

/** The browser's own names for the two kinds of description (`RTCSdpType`, which this file can't see). */
type SdpType = 'offer' | 'answer';

/** Sent on every link when a link opens: the players this one is linked to. */
export type Roster = { peers: string[] };
/** To the player who passes it on: a description for `to`, an offer or the answer to one. */
export type Outgoing = { to: string; type: SdpType; sdp: string };
/** Passed on by the player in the middle, who names who it is `from`: the sender can't say who they are. */
export type Incoming = { from: string; type: SdpType; sdp: string };
export type Signal = Roster | Outgoing | Incoming;

const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 80;
const isSdp = (v: unknown): v is string => typeof v === 'string' && v.length <= MAX_SDP_CHARS;
const isType = (v: unknown): v is SdpType => v === 'offer' || v === 'answer';

/** What a peer sent on a link's signal channel, if it is whole and in range; anything else is dropped. */
export function readSignal(data: unknown): Signal | null {
  if (!data || typeof data !== 'object') return null;
  const m = data as Record<string, unknown>;
  if ('peers' in m) {
    const { peers } = m;
    return Array.isArray(peers) && peers.length <= MAX_ROSTER && peers.every(isId) ? { peers } : null;
  }
  if (!isType(m.type) || !isSdp(m.sdp)) return null;
  const type = m.type as SdpType,
    sdp = m.sdp;
  if (isId(m.to) && !('from' in m)) return { to: m.to, type, sdp };
  if (isId(m.from) && !('to' in m)) return { from: m.from, type, sdp };
  return null;
}

/**
 * Who in a roster this player should offer a link to: someone not this player, not linked or being linked yet, and
 * with a higher id, so of any two players only one offers and they never offer to each other at once. Each once: a
 * roster that names a player twice would otherwise start two links to them, and only one would be counted.
 */
export function toOffer(peers: readonly string[], me: string, known: (id: string) => boolean) {
  return [...new Set(peers)].filter(id => id !== me && me < id && !known(id));
}

/** Whether an offer from `from` is one to answer: the lower id offers, and nobody already linked. */
export function mayAnswer(from: string, me: string, linked: (id: string) => boolean) {
  return from !== me && from < me && !linked(from);
}
