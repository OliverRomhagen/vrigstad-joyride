import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The commit a page is built from, shown by the console's fps and in the test hook, so a bug report or a preview
// screenshot says which build it was. A PR's preview builds GitHub's temporary merge commit, which no one can look
// up, so its workflow passes the PR's head commit as BUILD_SHA.
function buildStamp(): string {
  if (process.env.BUILD_SHA) return process.env.BUILD_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', {
      encoding: 'utf8',
      stdio: [
        'ignore',
        'pipe',
        'ignore',
      ],
    }).trim();
  } catch {
    return 'unknown';
  }
}

// The fonts (src/fonts/barlow.ts) stay files beside the page instead of being inlined like every other asset: a browser
// downloads only the weights a page draws with, while inlined it would download every weight, in both formats. So do
// the recordings (src/game/audio/recordings/), which only a lab experiment plays.
// Listed after viteSingleFile and enforced post like it, so it runs after the config hook that inlines everything.
function fontsAsFiles(): Plugin {
  return {
    name: 'fonts-as-files',
    enforce: 'post',
    config(config) {
      config.build ??= {};
      config.build.assetsInlineLimit = file => !/\.(woff2?|wav)$/.test(file);
    },
  };
}

// Rapier, the physics engine (src/game/rapier-lab.ts), is a file of its own beside the pages, vendor/rapier.mjs, which
// the game imports by its address once the page has loaded. Imported the ordinary way it would be inlined into every
// page, the map's too, and the game would wait for it: Rapier's ready-made build carries its WebAssembly inside it, 4.3 MB (1.65 MB compressed).
// Its Apache licence asks that whoever is given Rapier is given the licence too, and its ready-made build has no notice
// in it, so the package's LICENSE goes out beside it.
const RAPIER_FILE = 'vendor/rapier.mjs',
  RAPIER_LICENCE_FILE = 'vendor/rapier.LICENSE.txt';
function rapierAsFile(): Plugin {
  const source = () => readFileSync(fileURLToPath(import.meta.resolve('@dimforge/rapier3d-compat')));
  // the entry is dist/rapier.mjs (or .cjs); the LICENSE is at the package's root, one folder up
  const licence = () => readFileSync(new URL('../LICENSE', import.meta.resolve('@dimforge/rapier3d-compat')));
  return {
    name: 'rapier-as-file',
    configureServer(server) {
      server.middlewares.use(`/${RAPIER_FILE}`, (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript');
        res.end(source());
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: RAPIER_FILE,
        source: source(),
      });
      this.emitFile({
        type: 'asset',
        fileName: RAPIER_LICENCE_FILE,
        source: licence(),
      });
    },
  };
}

// Which build a browser tab is: a PR's preview and the playtest put their name before each page's title (SITE_LABEL,
// set by preview.yml and playtest.yml, which wiki/vite.config.ts reads for the site's pages too), and the dev server puts
// Dev, so a tab of the live site can be told from a preview's at a glance. The live site's build sets none.
function siteLabelInTitle(): Plugin {
  let label = '';
  return {
    name: 'site-label-in-title',
    configResolved(config) {
      label = process.env.SITE_LABEL || (config.command === 'serve' ? 'Dev' : '');
    },
    // any attributes on the tag stay, so adding one (lang, data-…) doesn't silently drop the label
    transformIndexHtml: html =>
      label ? html.replace(/<title(\s[^>]*)?>/i, (_tag, attrs = '') => `<title${attrs}>${label} · `) : html,
  };
}

// The pages live in src/ (index.html is the game, map.html the map). Each page builds to one file in dist/, with
// everything but the fonts and Rapier inlined, which CI deploys to GitHub Pages (.github/workflows/pages.yml).
export default defineConfig({
  root: 'src',
  define: {
    __BUILD__: JSON.stringify(buildStamp()),
  },
  // keep @license comments, so the bundled three.js keeps the MIT notice its licence asks for
  build: {
    outDir: '../dist',
    rolldownOptions: {
      output: {
        comments: {
          legal: true,
        },
      },
    },
  },
  // Svelte for the DOM UI over the canvas (src/game/ui/, #51), never for the scene (ARCHITECTURE.md)
  plugins: [
    svelte(),
    viteSingleFile(),
    fontsAsFiles(),
    rapierAsFile(),
    siteLabelInTitle(),
  ],
});
