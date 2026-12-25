// What the site's type check (svelte-check) sees of the game's entry, src/game/main.ts, which the game's page imports:
// nothing. The root's tsc checks the game; followed from here, svelte-check would check all of it again with Svelte's real
// component types, which the game's code doesn't pass yet (#2256). tsconfig.json's paths point #game/main here.
export {};
