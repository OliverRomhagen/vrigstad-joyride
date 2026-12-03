import { resolve } from '$app/paths';

// The site is built into dist/, next to the game and its map, so the game is the site's own base path (/ on vrigstad-joyride.se, a
// PR preview's /pr-preview/pr-<n>/). In `npm run dev` the game is its own dev server (the root's `npm run dev`), at
// VITE_GAME_URL when it isn't on Vite's default port, as when another worktree's dev server holds 5173.
// with its last slash added, as every link here goes on straight after it (`${GAME_URL}map.html`); an empty one is no address
const DEV_GAME_URL = (import.meta.env.VITE_GAME_URL || 'http://localhost:5173/').replace(/\/?$/, '/');
export const GAME_URL = import.meta.env.DEV ? DEV_GAME_URL : resolve('/about').replace(/about$/, '');
export const MAP_URL = `${GAME_URL}map.html`;
export const SOURCE_URL = 'https://github.com/OliverRomhagen/vrigstad-joyride';
export const DISCORD_URL = 'https://discord.gg/HcGzsUqY9h';
