import { resolve } from '$app/paths';

// The addresses come from the environment (wiki/.env, which wiki/.env.local or the shell can override).
// The site is built into dist/, next to the game and its map, so the game is the site's own base path (/ on vrigstad-joyride.se, a
// PR preview's /pr-preview/pr-<n>/). In `npm run dev` the game is its own dev server (the root's `npm run dev`), at VITE_GAME_URL,
// with its last slash added, as every link here goes on straight after it (`${GAME_URL}map.html`).
export const GAME_URL = import.meta.env.DEV
  ? import.meta.env.VITE_GAME_URL.replace(/\/?$/, '/')
  : resolve('/about').replace(/about$/, '');
export const MAP_URL = `${GAME_URL}map.html`;
// the live site, which serves what only the deploy puts there, such as media/
export const LIVE_SITE_URL = import.meta.env.VITE_SITE_URL;
export const SOURCE_URL = import.meta.env.VITE_SOURCE_URL;
export const DISCORD_URL = import.meta.env.VITE_DISCORD_URL;
