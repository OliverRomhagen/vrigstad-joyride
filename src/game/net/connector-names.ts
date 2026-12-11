// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the connectors' names, as ?net= takes them, and the
// address's parameters for joining a room. Apart from connectors.ts, which loads the connectors, so the console's list
// of URL parameters can name them without loading them.

/** How the players of a room reach each other. */
export const Connector = { TABS: 'tabs', WEBRTC: 'webrtc', RELAY: 'relay' } as const;
export type Connector = (typeof Connector)[keyof typeof Connector];

/**
 * The address's parameters for multiplayer, read when the page loads and written into the link a player shares: the
 * connector, the room, and a relay other than the game's (a `wrangler dev` on this computer).
 */
export const NetParam = { NET: 'net', ROOM: 'room', RELAY: 'relay' } as const;
