// Which pages may use the relay: the game's own site (the PR previews included, which are on the same origin), and the
// game running on this computer or on the home network (a phone trying the dev server). It stops other sites from using
// the relay through their visitors' browsers; a script outside a browser can send any Origin, so the limits in the room
// have to hold without it.
import { LOCAL_HOST } from '#game/net/relay-protocol';

// a page served over plain http from this computer or the home network, written as a browser writes an Origin
function isLocal(origin: string) {
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && url.origin === origin && LOCAL_HOST.test(url.hostname);
  } catch {
    return false;
  }
}

/**
 * Whether a page at `origin` (the request's Origin header) may join a room. `site` is the game's site, from the relay's
 * environment; without one, as under `wrangler dev`, only pages on this computer and the home network may.
 */
export const allowedOrigin = (origin: string | null, site: string | undefined) =>
  !!origin && (origin === site || isLocal(origin));
