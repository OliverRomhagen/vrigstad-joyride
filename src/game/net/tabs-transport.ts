// Multiplayer prototype (lab: multiplayer, the design in #1457): the tabs connector. Every tab of this browser with
// the same room is in it, over a BroadcastChannel: nothing leaves the computer, and every message arrives, in order.
// Page code: it uses the channel and the page's events.

import { PeerReader } from './peer-reader';
import { randomId } from './random-id';
import type { Transport } from './transport';

/**
 * `since` is when the tab opened the room (ms, on the clock this computer's tabs share): the first to open it made it,
 * and hosts. `text` is the message as JSON, as the other connectors send it, so its size is capped the same way.
 */
type Envelope = { from: string; since: number; text?: string; bye?: true };

/**
 * Joins the room of that name. Each build has its own: every page of the site, the PR previews included, is one
 * origin, and a car's id or a message can mean something else in another build.
 */
export function tabsTransport(room: string): Transport {
  const me = randomId(),
    since = performance.timeOrigin + performance.now(),
    channel = new BroadcastChannel('joyride:' + __BUILD__ + ':' + room),
    reader = new PeerReader(
      () => performance.now(),
      line => console.warn(line),
    );
  let open = true,
    host = me,
    hostSince = since;
  const post = (e: Pick<Envelope, 'text' | 'bye'>) => {
    if (open) channel.postMessage({ from: me, since, ...e } satisfies Envelope);
  };
  const transport: Transport = {
    me,
    get host() {
      return host;
    },
    send: data => post({ text: JSON.stringify(data) }),
    receive: () => {},
    left: () => {},
    close: () => {
      post({ bye: true });
      open = false;
      channel.close();
    },
  };
  channel.onmessage = e => {
    const m = e.data as Envelope | null;
    if (typeof m?.from !== 'string' || typeof m.since !== 'number') return;
    if (m.bye) {
      reader.forget(m.from);
      if (m.from === host) {
        transport.close(); // the room ends with its host
        host = me;
      }
      return transport.left(m.from);
    }
    if (m.since < hostSince || (m.since === hostSince && m.from < host)) {
      host = m.from;
      hostSince = m.since;
    }
    const data = reader.read(m.from, m.text);
    if (data !== undefined) transport.receive(m.from, data);
  };
  // a page the browser keeps to come back to with Back says goodbye, and stays in the room: its next snapshot,
  // when it is back, shows it to the others again. The host's goodbye has ended the room for them. Closed, its channel would throw on every send
  addEventListener('pagehide', e => {
    if (e.persisted) post({ bye: true });
    else transport.close();
  });
  return transport;
}
