// Multiplayer prototype (lab: multiplayer, the design in #1457): the connectors' names, as ?net= takes them, and the
// address's parameters for joining a room. Apart from connectors.ts, which loads the connectors, so the console's list
// of URL parameters can name them without loading them.

/** How the players of a room reach each other. */
export const Connector = { TABS: 'tabs', WEBRTC: 'webrtc', RELAY: 'relay' } as const;
export type Connector = (typeof Connector)[keyof typeof Connector];

/**
 * The address's parameters for multiplayer, read when the page loads and written into the link a player shares: the
 * connector, the room, the build the room is on (the relay's rooms are a build's), and a relay other than the game's
 * (a `wrangler dev` on this computer).
 */
export const NetParam = { NET: 'net', ROOM: 'room', BUILD: 'build', RELAY: 'relay' } as const;

/** The id of the line above Start that says what joining the relay tells it, put up by main.ts and taken over by start.ts. */
export const JOIN_NOTICE_ID = 'mp-join-notice';

/** The line above Start, from what joining tells the relay. */
export const joinLine = (notice: string) => `Start joins the multiplayer room. ${notice}`;
