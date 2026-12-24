// The game and the map draw only in the browser: their pages are prerendered as an empty shell, and their own code
// (src/game/main.ts, src/map/main.ts) starts once the page's elements are there (#1268).
export const ssr = false;
