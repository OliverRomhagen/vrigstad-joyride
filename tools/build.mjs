// Builds the game (play/index.html) and the map (play/map.html) into dist/, one page at a time:
// vite-plugin-singlefile cannot inline a build with several pages. The game's pages sit in their own folder, so the game's
// address is /play/ and the map's /play/map.html, and the rest of the site's root is the site's.
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

process.chdir(fileURLToPath(new URL('..', import.meta.url))); // Vite and the paths below resolve from the repo root
// outDir is relative to Vite's root, src/
// emptyOutDir: the folder is emptied once, by the game's build, which runs first: the map's goes in beside it
const pages = [
  { page: 'index.html', outDir: '../dist/play', emptyOutDir: true },
  { page: 'map.html', outDir: '../dist/play', emptyOutDir: false },
];
for (const { page, outDir, emptyOutDir } of pages) {
  await build({ build: { rollupOptions: { input: `src/${page}` }, outDir, emptyOutDir } });
}
