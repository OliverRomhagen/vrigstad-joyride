import { resolve } from '$app/paths';

// The site is built into dist/, next to the game and its map, so the game is the site's own base path (/ on vrigstad-joyride.se, a
// PR preview's /pr-preview/pr-<n>/). In `npm run dev` the game is its own dev server (the root's `npm run dev`).
export const GAME_URL = import.meta.env.DEV ? 'http://localhost:5173/' : resolve('/about').replace(/about$/, '');
export const MAP_URL = `${GAME_URL}map.html`;
export const SOURCE_URL = 'https://github.com/OliverRomhagen/vrigstad-joyride';
export const DISCORD_URL = 'https://discord.gg/HcGzsUqY9h';
