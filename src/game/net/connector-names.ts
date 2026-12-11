// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): the connectors' names, as ?net= takes them. Apart from
// connectors.ts, which loads the connectors, so the console's list of URL parameters can name them without them.

/** How the players of a room reach each other. */
export const Connector = { TABS: 'tabs', WEBRTC: 'webrtc', RELAY: 'relay' } as const;
export type Connector = (typeof Connector)[keyof typeof Connector];
