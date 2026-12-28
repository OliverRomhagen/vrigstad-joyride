// The game's own build steps, which the site's app (site/vite.config.ts) adds to its Vite config since the game and the map
// are routes of it (#1268): the commit a page is built from, Rapier as a file of its own, the car models, and the builder's
// save in dev.
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import type { WorldBounds } from '../src/world/data';
import { insertBuildingEdits, parseBuildingEdits } from '../src/world/edits';
import { insertFurnitureEdits, parseFurnitureEdits } from '../src/world/furniture/overrides';
import { fromGamePage, isJsonBody } from './builder-request';

// The commit a page is built from, shown by the console's fps and in the test hook, so a bug report or a preview
// screenshot says which build it was. A PR's preview builds GitHub's temporary merge commit, which no one can look
// up, so its workflow passes the PR's head commit as BUILD_SHA.
export function buildStamp(): string {
  if (process.env.BUILD_SHA) return process.env.BUILD_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return 'unknown';
  }
}

// Rapier, the physics engine (src/game/rapier-lab.ts), is a file of its own beside the game, play/vendor/rapier.mjs, which
// the game imports by its address once the page has loaded. Imported the ordinary way it would land in the game's
// chunk, and the game would wait for it: Rapier's ready-made build carries its WebAssembly inside it, 4.3 MB (1.65 MB compressed).
// Its Apache licence asks that whoever is given Rapier is given the licence too, and its ready-made build has no notice
// in it, so the package's LICENSE goes out beside it.
const RAPIER_FILE = 'play/vendor/rapier.mjs',
  RAPIER_LICENCE_FILE = 'play/vendor/rapier.LICENSE.txt';
export function rapierAsFile(): Plugin {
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
      // the client's build only: SvelteKit's server build would write a copy nobody serves
      if (this.environment.name !== 'client') return;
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

// The game's media (the car models), from src/public/media, where the tests and the vehicle tools read them, to play/media/
// beside the game and the map: served by the dev server, and written by the client's build. Not a symlink in site/static/,
// which a checkout without symlinks (git's default on Windows) makes a small text file, so the built game had no car models
// (#2290).
const MEDIA_DIR = fileURLToPath(new URL('../src/public/media', import.meta.url)),
  MEDIA_PATH = 'play/media',
  MEDIA_TYPES: Record<string, string> = { '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8' };
// every file under the folder, as paths from it with forward slashes, which a URL and a build's file name need on any OS.
// Dotfiles (a Mac's .DS_Store) and symlinks are left out: a link could reach outside the folder, into the build.
const mediaFiles = (dir = MEDIA_DIR): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.name.startsWith('.')
      ? []
      : entry.isDirectory()
        ? mediaFiles(join(dir, entry.name))
        : entry.isFile()
          ? [relative(MEDIA_DIR, join(dir, entry.name)).split(sep).join('/')]
          : [],
  );
export function gameMediaAsFiles(): Plugin {
  return {
    name: 'game-media-as-files',
    configureServer(server) {
      server.middlewares.use(`/${MEDIA_PATH}`, (req, res, next) => {
        let name: string;
        try {
          name = decodeURIComponent((req.url ?? '').split('?')[0]).slice(1);
        } catch {
          return next(); // a malformed % in the address
        }
        // only what the build would write, so a ../ or a link in the folder reaches nothing else
        if (!mediaFiles().includes(name)) return next();
        let body: Buffer;
        try {
          body = readFileSync(join(MEDIA_DIR, name));
        } catch (err) {
          // deleted since the listing ends as the usual 404; anything else (a file it can't read) is said too
          if ((err as NodeJS.ErrnoException).code !== 'ENOENT')
            server.config.logger.warn(`game-media-as-files: can't read ${name}: ${err}`);
          return next();
        }
        res.setHeader('Content-Type', MEDIA_TYPES[name.slice(name.lastIndexOf('.'))] ?? 'application/octet-stream');
        res.end(body);
      });
    },
    generateBundle() {
      // the client's build only, as for Rapier
      if (this.environment.name !== 'client') return;
      for (const file of mediaFiles()) {
        this.emitFile({
          type: 'asset',
          fileName: `${MEDIA_PATH}/${file}`,
          source: readFileSync(join(MEDIA_DIR, file)),
        });
      }
    },
  };
}

// The builder's save (#779): the dev server only, so no built page can write to the repo. The game posts both lists in
// one request; the server checks them and inserts each above its marker (src/world/edits.ts, src/world/furniture/overrides.ts).
// Only the game's own page may call it (tools/builder-request.ts).
export function builderSave(): Plugin {
  const dataFile = fileURLToPath(new URL('../data/vrigstad.json', import.meta.url));
  // read at each save, so a rebuilt data file's edges apply without restarting the dev server
  const worldBounds = (): WorldBounds =>
    (
      JSON.parse(readFileSync(dataFile, 'utf8')) as {
        bounds: WorldBounds;
      }
    ).bounds;
  const file = fileURLToPath(new URL('../src/world/edits.ts', import.meta.url));
  const overridesFile = fileURLToPath(new URL('../src/world/furniture/overrides.ts', import.meta.url));
  return {
    name: 'builder-save',
    apply: 'serve',
    configureServer(server) {
      // a write to these files would otherwise reload the page (they are imported by the game); the save does its own bookkeeping
      server.watcher.unwatch([file, overridesFile]);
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
            for (const f of [file, overridesFile]) {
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
