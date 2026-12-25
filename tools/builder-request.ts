// Who may call the builder's dev endpoints (tools/game-vite.ts). They write the repo, so only the game's own page may: a page
// on another site can send a POST the browser doesn't check (a form, or text/plain), and CORS only hides the reply.
// Vite refuses a Host header that isn't localhost (server.allowedHosts), which stops DNS rebinding from passing as the page.
import type { IncomingHttpHeaders } from 'node:http';

/** True for a request the game's own page sent: same site, and an Origin that is this server, when the browser sent one. */
export function fromGamePage(headers: IncomingHttpHeaders): boolean {
  if (headers['sec-fetch-site'] !== undefined && headers['sec-fetch-site'] !== 'same-origin') return false;
  return headers.origin === undefined || headers.origin === `http://${headers.host}`;
}

/** True when the body is JSON. A cross-site page can't send that type without a preflight, which this server never answers. */
export function isJsonBody(headers: IncomingHttpHeaders): boolean {
  return headers['content-type']?.startsWith('application/json') === true;
}
