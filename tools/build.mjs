// Builds the game (play/index.html) and the map (map.html) into dist/, one page at a time:
// vite-plugin-singlefile cannot inline a build with several pages. The game sits in its own folder, so its address is /play/.
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

process.chdir(fileURLToPath(new URL('..', import.meta.url))); // Vite and the paths below resolve from the repo root
// outDir is relative to Vite's root, src/
// emptyOutDir: only the game's own folder is emptied, as the map shares dist/ with what other builds put there
const pages = [
  { page: 'index.html', outDir: '../dist/play', emptyOutDir: true },
  { page: 'map.html', outDir: '../dist', emptyOutDir: false },
];
for (const { page, outDir, emptyOutDir } of pages) {
  await build({ build: { rollupOptions: { input: `src/${page}` }, outDir, emptyOutDir } });
}
