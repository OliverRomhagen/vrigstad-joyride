// A room of sessions over the loopback connector, for the names' and the room records' tests.
import { LoopbackHub } from '#game/net/loopback';
import { Session } from '#game/net/session';
import type { CarLook } from '#game/net/snapshots';
import { RecordsStore } from '#game/records-store';

/** An in-memory stand-in for localStorage. */
const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
};

const look: CarLook = { type: 'volvo', model: null, color: '#27406b' };
const FRAME_MS = 16;

/**
 * A room of players who stand still at Torget, with no cars: each a session over the loopback, with a name of their
 * own and a records store in memory, whose others are the room's, as net/start.ts sets them.
 */
export function room() {
  const hub = new LoopbackHub();
  let now = 0;
  const players: { session: Session }[] = [];
  function join(me: string, name: string) {
    const p = { name, told: [] as string[] },
      storage = memory(),
      records = new RecordsStore(() => storage),
      transport = hub.join(me),
      session = new Session({
        transport,
        clock: () => now,
        local: () => ({ x: 0, z: 0, h: 0, vh: 0, v: 0, y: 0, phase: 0, hidden: false }),
        carrier: () => null,
        drawnAt: () => {},
        remotes: { show: () => {}, remove: () => {} },
        cars: {
          cars: [],
          seeded: [],
          seededAt: [],
          replacementOf: () => null,
          canSell: () => false,
          driven: () => null,
          look: () => look,
          modelOf: () => null,
          replaces: () => false,
          setReplaceable: () => {},
          addCar: () => {
            throw new Error('no cars in this room');
          },
          removeCar: () => {},
          rebuilt: () => {},
          placeCar: () => {},
          placeAfterSteps: () => {},
          lostCar: () => {},
        },
        names: { own: () => p.name, named: (shown, isOwn) => void p.told.push(isOwn ? `(own) ${shown}` : shown) },
        records,
      }),
      player = { p, session, transport, records };
    records.others = session.roomRecords;
    players.push(player);
    return player;
  }
  // the room for `ms`, every player's frames running but those in `stopped`, which send nothing (a page in the background)
  function run(ms: number, stopped: readonly { session: Session }[] = []) {
    for (const end = now + ms; now < end; ) {
      now += FRAME_MS;
      hub.advance(now);
      for (const player of players) if (!stopped.includes(player)) player.session.update();
    }
  }
  return { join, run };
}
