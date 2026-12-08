import { resolve } from '$app/paths';

// The addresses come from the environment (wiki/.env, which wiki/.env.local or the shell can override).
// The site is built into dist/, next to the game and its map: the site's own base path (/ on vrigstad-joyride.se, a PR
// preview's /pr-preview/pr-<n>/). The game is at play/ under it. In `npm run dev` the game and the map are their own dev
// server (the root's `npm run dev`), at VITE_GAME_URL, with its last slash added, as every link here goes on straight after
// it (`${SITE_URL}play/`). The map is beside the game, at play/map.html (map.html in dev).
const SITE_URL = (import.meta.env.DEV ? import.meta.env.VITE_GAME_URL : resolve('/')).replace(/\/?$/, '/');
export const GAME_URL = import.meta.env.DEV ? SITE_URL : `${SITE_URL}play/`;
export const MAP_URL = `${GAME_URL}map.html`;
// the live site, which serves what only the deploy puts there, such as media/
export const LIVE_SITE_URL = import.meta.env.VITE_SITE_URL;
export const SOURCE_URL = import.meta.env.VITE_SOURCE_URL;
export const DISCORD_URL = import.meta.env.VITE_DISCORD_URL;
