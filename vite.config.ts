import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import type { WorldBounds } from './src/world/data';
import { insertBuildingEdits, parseBuildingEdits } from './src/world/edits';
import { insertFurnitureEdits, parseFurnitureEdits } from './src/world/furniture/overrides';
import { fromGamePage, isJsonBody } from './tools/builder-request';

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

// Rapier, the physics engine (src/game/rapier-lab.ts), is a file of its own beside the pages, vendor/rapier.mjs, which
// the game imports by its address once the page has loaded. Imported the ordinary way it would land in the game's
// chunk, and the game would wait for it: Rapier's ready-made build carries its WebAssembly inside it, 4.3 MB (1.65 MB compressed).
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

// The builder's save (#779): the dev server only, so no built page can write to the repo. The game posts both lists in
// one request; the server checks them and inserts each above its marker (src/world/edits.ts, src/world/furniture/overrides.ts).
// Only the game's own page may call it (tools/builder-request.ts).
function builderSave(): Plugin {
  const dataFile = fileURLToPath(new URL('./data/vrigstad.json', import.meta.url));
  // read at each save, so a rebuilt data file's edges apply without restarting the dev server
  const worldBounds = (): WorldBounds =>
    (
      JSON.parse(readFileSync(dataFile, 'utf8')) as {
        bounds: WorldBounds;
      }
    ).bounds;
  const file = fileURLToPath(new URL('./src/world/edits.ts', import.meta.url));
  const overridesFile = fileURLToPath(new URL('./src/world/furniture/overrides.ts', import.meta.url));
  return {
    name: 'builder-save',
    apply: 'serve',
    configureServer(server) {
      // a write to these files would otherwise reload the page (they are imported by the game); the save does its own bookkeeping
      server.watcher.unwatch([
        file,
        overridesFile,
      ]);
      server.middlewares.use('/__builder/edit', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('POST only');
          return;
        }
        if (!fromGamePage(req.headers) || !isJsonBody(req.headers)) {
          res.statusCode = 403;
          res.end('the builder takes JSON from its own page only');
          return;
        }
        let body = '';
        req.on('data', chunk => (body += chunk));
        req.on('end', () => {
          try {
            // one request for both lists: { buildings: [...], furniture: [...] }
            const { buildings = [], furniture = [] } = JSON.parse(body) as {
              buildings?: unknown;
              furniture?: unknown;
            };
            const houseEdits = parseBuildingEdits(buildings);
            const furnitureEdits = parseFurnitureEdits(furniture, worldBounds());
            // both texts are built before either file is written, so a failure in one leaves both untouched
            const housesText = houseEdits.length ? insertBuildingEdits(readFileSync(file, 'utf8'), houseEdits) : null;
            const furnitureText = furnitureEdits.length
              ? insertFurnitureEdits(readFileSync(overridesFile, 'utf8'), furnitureEdits)
              : null;
            if (housesText !== null) writeFileSync(file, housesText);
            if (furnitureText !== null) writeFileSync(overridesFile, furnitureText);
            // The page already shows these edits, so the save must not reload it: the files are no longer watched
            // (see configureServer). Their cached copies are marked stale instead, so a later reload reads the new text.
            for (const f of [
              file,
              overridesFile,
            ]) {
              const mod = server.moduleGraph.getModuleById(f);
              if (mod) server.moduleGraph.invalidateModule(mod);
            }
            res.end(`saved ${houseEdits.length} house and ${furnitureEdits.length} furniture edit(s)`);
          } catch (err) {
            res.statusCode = 400;
            res.end(err instanceof Error ? err.message : String(err));
          }
        });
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

// What a shared link to the game or the map shows (Open Graph, X's large card), and the page's address on the live site, as
// the wiki's pages have them (wiki/src/routes/+layout.svelte): the share card is the live site's, from tools/trailer/share-card.js.
// A labelled build (a preview, the playtest, the dev server) says noindex instead of naming the live page as its original.
const SHARE: Record<
  string,
  {
    path: string;
    title: string;
    description: string;
  }
> = {
  'index.html': {
    path: 'play/',
    title: 'Play Vrigstad Joyride',
    description:
      'Drive a borrowed Volvo 240 through the real village of Vrigstad, Sweden, and outrun the police. Free in your browser.',
  },
  'map.html': {
    path: 'play/map.html',
    title: 'Vrigstad in 3D',
    description:
      'The village of Vrigstad, Sweden, in 3D: every building and street, from OpenStreetMap and elevation data.',
  },
};
function shareTags(): Plugin {
  let label = '';
  const site = `https://${readFileSync(new URL('CNAME', import.meta.url), 'utf8').trim()}/`;
  return {
    name: 'share-tags',
    configResolved(config) {
      label = process.env.SITE_LABEL || (config.command === 'serve' ? 'Dev' : '');
    },
    transformIndexHtml: (html, ctx) => {
      const share = SHARE[ctx.filename.split('/').pop() ?? ''];
      if (!share) return html;
      const url = `${site}${share.path}`;
      const meta = (key: string, value: string) => ({
        tag: 'meta',
        attrs: {
          [key.startsWith('og:') ? 'property' : 'name']: key,
          content: value,
        },
      });
      return {
        html,
        tags: [
          label
            ? {
                tag: 'meta',
                attrs: {
                  name: 'robots',
                  content: 'noindex',
                },
              }
            : {
                tag: 'link',
                attrs: {
                  rel: 'canonical',
                  href: url,
                },
              },
          meta('description', share.description),
          meta('og:title', share.title),
          meta('og:description', share.description),
          meta('og:type', 'website'),
          meta('og:site_name', 'Vrigstad Joyride'),
          meta('og:url', url),
          meta('og:image', `${site}media/share-card.jpg`),
          meta('og:image:width', '1200'),
          meta('og:image:height', '630'),
          meta(
            'og:image:alt',
            'A red Volvo 240 ahead of three police cars on a village street, beside the title Vrigstad Joyride',
          ),
          meta('twitter:card', 'summary_large_image'),
        ],
      };
    },
  };
}

// The pages live in src/ (index.html is the game, map.html the map) and build together into dist/play/, which CI deploys
// to GitHub Pages under /play/ (.github/workflows/pages.yml). One build for both, so they share one copy of three.js and
// their common code, and each lab experiment's import() is a chunk of its own, fetched only with its flag on (#1267). base './' makes every address relative to the page, so the same build works
// at /play/ on the live site and under a preview's folder.
export default defineConfig({
  root: 'src',
  base: './',
  define: {
    __BUILD__: JSON.stringify(buildStamp()),
  },
  // keep @license comments, so the bundled three.js keeps the MIT notice its licence asks for
  build: {
    outDir: '../dist/play',
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        index: fileURLToPath(new URL('./src/index.html', import.meta.url)),
        map: fileURLToPath(new URL('./src/map.html', import.meta.url)),
      },
      output: {
        comments: {
          legal: true,
        },
        // The shared files are cut by how often they change, so their names stay the same until three.js is upgraded, another
        // package changes or the map is rebuilt. GitHub Pages still sends them again after every deploy, as it stamps each file
        // with the deploy's time; a host that lets a browser keep them is #2255.
        codeSplitting: {
          groups: [
            {
              name: 'three',
              test: /node_modules[\\/]three[\\/]/,
              priority: 3,
            },
            {
              name: 'vendor',
              test: /node_modules[\\/](?!.*@fontsource)/, // not the fonts' CSS, which would make the map load Svelte too
              priority: 2,
            },
            {
              name: 'world-data',
              test: /[\\/]data[\\/]vrigstad\.json/,
              priority: 1,
            },
          ],
        },
      },
    },
  },
  // Svelte for the DOM UI over the canvas (src/game/ui/, #51), never for the scene (ARCHITECTURE.md)
  plugins: [
    svelte(),
    rapierAsFile(),
    builderSave(),
    siteLabelInTitle(),
    shareTags(),
  ],
});
