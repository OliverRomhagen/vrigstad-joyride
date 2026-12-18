// Multiplayer prototype (lab: multiplayer, the design in #1457): the connectors' names, as ?net= gives them. Apart
// from connectors.ts, so the dev console's list of URL parameters can name them without loading the connectors.

/** The connectors, by the name ?net= gives them. */
export const Connector = { TABS: 'tabs', WEBRTC: 'webrtc' } as const;
export type Connector = (typeof Connector)[keyof typeof Connector];
