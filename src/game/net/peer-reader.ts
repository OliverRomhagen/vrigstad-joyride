// Multiplayer prototype (lab: multiplayer, the design in #1457): how a connector reads what the other players send.
// It is input from outside, and over WebRTC no relay stands between the players, so each holds the others to the
// relay's own limits (relay-protocol.ts), before a message costs a parse. Every connector reads through this.
import { MessageRate, RateVerdict, tooBig } from './relay-protocol';

/** Reads the messages of the players in one room, each held to the relay's limits. */
export class PeerReader {
  // how fast each sender may go on sending, by what the connector knows them by: their id, or their link
  private readonly rates = new Map<unknown, MessageRate>();
  private rateSaid = false;
  private sizeSaid = false;

  /** `clock` is this computer's, in ms; `warn` hears once that messages over the rate are dropped, and once for the size */
  constructor(
    private readonly clock: () => number,
    private readonly warn: (line: string) => void,
  ) {}

  /** The message `text` from `sender`, or undefined for one over a limit, which is never parsed, or that is no JSON text. */
  read(sender: unknown, text: unknown): unknown {
    const now = this.clock(),
      rate = this.rates.get(sender) ?? new MessageRate(now);
    this.rates.set(sender, rate);
    if (rate.take(now) !== RateVerdict.PASS) {
      if (!this.rateSaid) this.warn('Lab: multiplayer drops the messages of a player who sends too many');
      this.rateSaid = true;
      return undefined;
    }
    if (typeof text !== 'string') return undefined;
    if (tooBig(text)) {
      if (!this.sizeSaid) this.warn('Lab: multiplayer drops messages too big from a player');
      this.sizeSaid = true;
      return undefined;
    }
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }

  /** `sender` left the room. */
  forget(sender: unknown) {
    this.rates.delete(sender);
  }
}
