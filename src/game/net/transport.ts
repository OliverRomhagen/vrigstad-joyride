// Multiplayer prototype (lab: multiplayer, the design in #1457): what a connector gives the session. A transport
// only moves messages between the players of one room; it knows nothing of the game. Connectors implement it:
// tabs-transport.ts (the tabs of one browser), webrtc-transport.ts (friends who swap codes), relay-transport.ts (a
// server passes the messages on) and loopback.ts (in memory, for tests).

/**
 * Joining by codes the players pass each other by hand, for a connector with no server to introduce them. One
 * player makes an invite, the friend answers it with a reply, and the first finishes with that reply.
 */
export interface Invites {
  /** a line for the player, shown before they make a code: what making one gives away, and to whom */
  readonly notice: string;
  /** a code to send to one friend */
  invite(): Promise<string>;
  /** takes a friend's invite code and gives the reply code to send back; throws an Error to show the player */
  accept(code: string): Promise<string>;
  /** takes the reply to an invite made here; throws an Error to show the player */
  finish(code: string): Promise<void>;
  /**
   * how many links made from codes the players swapped have opened, so far
   */
  readonly joined: number;
  /** how many swapped codes never became a connection, so far: the panel says so rather than wait on */
  readonly failures: number;
  /** why the last of them failed, when the friend's end said why (their room was full); '' when nobody knows */
  readonly failure: string;
  /** drops every link not connected yet: invites out, replies sent, and finished invites still trying */
  cancel(): void;
}

/** Joining by a link to the room, for a connector with a server that brings everyone with the link together. */
export interface RoomLink {
  /** a line for the player: who can join with the link, and what the server sees */
  readonly notice: string;
  /** the address that opens this room, to send to friends */
  readonly url: string;
  /**
   * Calls `tell` once when the connection to the room ends, with why, for the player; at once if it already has. A
   * player leaving on their own side isn't a loss.
   */
  whenLost(tell: (why: string) => void): void;
}

/** One player's end of a room. The session sets `receive` and `left`; a message that arrives before that is lost. */
export interface Transport {
  /** this player's id, the same one the others get as `from` */
  readonly me: string;
  /**
   * The id of the room's host: the player who made the room, or this one while they are alone. The connector knows it
   * by itself (who sent the invite, what the relay says), never from a message of the game's, so no player can make
   * themselves host by what they send. It changes when this player comes into another's room, and when the host leaves,
   * which ends the room: the connector then moves no more of its messages, and this player hosts alone.
   */
  readonly host: string;
  /**
   * Sends plain data to every other player in the room. A reliable message arrives, and in the order sent; one that
   * isn't may be lost or arrive late, which suits what is sent again soon anyway.
   */
  send(data: unknown, reliable: boolean): void;
  /** a message from another player; `data` is input from outside, unchecked */
  receive: (from: string, data: unknown) => void;
  /** another player said goodbye; one who vanishes without it is noticed by their silence */
  left: (peer: string) => void;
  /** leaves the room */
  close(): void;
  /** set by a connector whose players join by passing codes; the game then shows the panel for it */
  readonly invites?: Invites;
  /** set by a connector whose players join by a link; the game then shows the panel to share it */
  readonly roomLink?: RoomLink;
}
