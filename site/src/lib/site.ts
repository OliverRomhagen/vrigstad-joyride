import { resolve } from '$app/paths';

// The addresses come from the environment (site/.env, which site/.env.local or the shell can override).
// The site is built into dist/, next to the game and its map: the site's own base path (/ on vrigstad-joyride.se, a PR
// preview's /pr-preview/pr-<n>/). The game is at play/ under it. In `pnpm run dev` the game and the map are their own dev
// server (the root's `pnpm run dev`), at VITE_GAME_URL, with its last slash added, as every link here goes on straight after
// it (`${SITE_URL}play/`). The map is beside the game, at play/map.html (map.html in dev).
const SITE_URL = (import.meta.env.DEV ? import.meta.env.VITE_GAME_URL : resolve('/')).replace(/\/?$/, '/');
export const GAME_URL = import.meta.env.DEV ? SITE_URL : `${SITE_URL}play/`;
export const MAP_URL = `${GAME_URL}map.html`;
// the live site, which serves what only the deploy puts there, such as media/
export const LIVE_SITE_URL = import.meta.env.VITE_SITE_URL;
export const SOURCE_URL = import.meta.env.VITE_SOURCE_URL;
export const DISCORD_URL = import.meta.env.VITE_DISCORD_URL;
// the media bucket (server/media/): the teaser, kept out of the repo
export const MEDIA_URL = import.meta.env.VITE_MEDIA_URL.replace(/\/?$/, '/');

// A page's title in the browser's tab, after the name of the build when it isn't the live site's (a PR's preview, the
// playtest, the dev server), as the game's and the map's titles get it (../../vite.config.ts)
const SITE_LABEL = import.meta.env.VITE_SITE_LABEL || (import.meta.env.DEV ? 'Dev' : '');
// only the live site is for search engines: a PR's preview, the playtest and the dev server say so in every page's head
export const SEARCHABLE = !SITE_LABEL;
export function tabTitle(title: string): string {
  return SITE_LABEL ? `${SITE_LABEL} · ${title}` : title;
}
