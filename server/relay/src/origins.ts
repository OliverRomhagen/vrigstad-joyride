// Which pages may use the relay: the game's own site (the PR previews included, which are on the same origin), and the
// game running on this computer or on the home network (a phone trying the dev server). It stops other sites from using
// the relay through their visitors' browsers; a script outside a browser can send any Origin, so the limits in the room
// have to hold without it.

const SITE = 'https://vrigstad-joyride.se',
  LOCAL = /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d{1,5})?$/;

/** Whether a page at `origin` (the request's Origin header) may join a room. */
export const allowedOrigin = (origin: string | null) => origin === SITE || (!!origin && LOCAL.test(origin));
