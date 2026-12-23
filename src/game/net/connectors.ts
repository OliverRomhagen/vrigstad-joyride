// Multiplayer prototype (lab: multiplayer, the design in #1457): the connectors by name. Each one is loaded only
// when it is picked, so a connector nobody uses costs no download. A new one (webrtc, relay, a backend) is a file
// that makes a Transport, a name in ./connector-names.ts and a line here. Page code: the connectors use the page's
// network.
import { Connector } from './connector-names';
import type { Transport } from './transport';

/**
 * Waits until the player has read what joining tells a server other than the players', such as the relay, and chosen
 * to go on. A connector that tells none doesn't call it.
 */
export type BeforeJoin = (notice: string) => Promise<void>;

// `room` is the one the address names, if any
const CONNECTORS: Readonly<Record<Connector, (room: string | null, beforeJoin: BeforeJoin) => Promise<Transport>>> = {
  [Connector.TABS]: async room => (await import('./tabs-transport')).tabsTransport(room || 'torget'),
  // its room is whoever swapped invites
  [Connector.WEBRTC]: async () => (await import('./webrtc-transport')).webrtcTransport(),
  [Connector.RELAY]: async (room, beforeJoin) => {
    const { RelayRoom, relayNotice, unjoinableLink } = await import('./relay-transport');
    // a broken link, or one from another build, is said before the notice: Start would otherwise promise a room
    const unjoinable = unjoinableLink(room);
    if (unjoinable) throw unjoinable;
    // the relay sees the player's IP address as soon as the page connects
    await beforeJoin(relayNotice());
    return RelayRoom.connect(room); // a new room when none is named
  },
};

const isConnector = (name: string): name is Connector => Object.hasOwn(CONNECTORS, name);

/** Joins `room` over the connector of that name. */
export function connect(name: string, room: string | null, beforeJoin: BeforeJoin): Promise<Transport> {
  // a promise either way, so the caller's catch says it to the player
  if (!isConnector(name))
    return Promise.reject(
      new Error('No connector called ' + name + '. There is: ' + Object.values(Connector).join(', ') + '.'),
    );
  return CONNECTORS[name](room, beforeJoin);
}
