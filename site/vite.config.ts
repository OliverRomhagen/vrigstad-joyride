import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';
import { builderSave, buildStamp, gameMediaAsFiles, rapierAsFile } from '../tools/game-vite.ts';
import { headingId } from './src/lib/anchors.ts';

// the live site's address, from the repo's CNAME, the one place the domain is written. Set before Vite reads the
// environment, so the pages get it as import.meta.env.VITE_SITE_URL like the addresses in site/.env; the shell can override it.
// With its last slash added, as every address made from it goes on straight after it (`${VITE_SITE_URL}wiki/`).
process.env.VITE_SITE_URL = (
  process.env.VITE_SITE_URL ?? `https://${readFileSync(new URL('../CNAME', import.meta.url), 'utf8').trim()}`
).replace(/\/?$/, '/');
// which build this is, put before every page's title in the tab (lib/site.ts): `PR 681` or `Playtest`, from SITE_LABEL,
// which the preview and playtest workflows set; empty on the live site
process.env.VITE_SITE_LABEL ??= process.env.SITE_LABEL ?? '';
// the live wiki's address: docs/ links the wiki's own pages (not its Markdown ones) by it
const LIVE_WIKI = `${process.env.VITE_SITE_URL}wiki/`;
// where the built site goes: the repo's dist/, which CI deploys and the smoke tests serve; the trailer rig builds its own
// copy elsewhere (SITE_OUT), so a capture never overwrites a dist/ someone is testing
const OUT = process.env.SITE_OUT ?? '../dist';

export default defineConfig({
  // the commit the pages are built from, which the game's console and test hook show (tools/game-vite.ts)
  define: {
    __BUILD__: JSON.stringify(buildStamp()),
  },
  plugins: [
    // the game's own: Rapier as a file beside it, the car models, and the builder's save in dev (tools/game-vite.ts)
    rapierAsFile(),
    gameMediaAsFiles(),
    builderSave(),
    mdsvex({
      extensions: [
        '.md',
        '.svx',
      ],
      // ids as GitHub makes them, so the #anchors in docs/ work in both places; the wiki's own rule, so a page's contents
      // list (routes/wiki/[...slug]) links them by the same
      heading_ids: {
        slug: headingId,
      },
      templates: {
        default: '/src/lib/Page.svelte',
      },
      // docs/ links pages as files ([Torget](../places/torget.md)), so the links also work on GitHub; the wiki's route
      // for a page is its path without .md, so the same relative link works here once the extension goes. A page that
      // isn't in docs/ (the garage, the map) is linked by its address on the live wiki, which GitHub can follow too; here it
      // becomes a path under the wiki's own base path, so a preview links to its own garage and the prerender checks it.
      rewrite: (url, { type }) => {
        if (type !== 'link') return undefined;
        // the wiki's routes are under routes/wiki/, so a page of it is the site's base path plus wiki/
        if (url.startsWith(LIVE_WIKI)) return `${process.env.BASE_PATH ?? ''}/wiki/${url.slice(LIVE_WIKI.length)}`;
        if (/^[a-z]+:|^\/\//i.test(url)) return undefined;
        if (url.startsWith('/'))
          throw new Error(
            `docs/: the link ${url} goes nowhere on GitHub; link a wiki page as ${LIVE_WIKI}${url.slice(1)}`,
          );
        return url.replace(/\.md(?=$|#)/, '');
      },
    }),
    sveltekit({
      // the whole site, into OUT: the marketing page at the root, the game at play/, the map
      // at play/map.html and the wiki at wiki/ (#1268)
      adapter: adapter({
        pages: OUT,
        assets: OUT,
      }),
      extensions: [
        '.svelte',
        '.md',
        '.svx',
      ],
      // served next to the game, at the root of vrigstad-joyride.se; a PR preview: BASE_PATH=/pr-preview/pr-<n> pnpm run build
      paths: {
        base: (process.env.BASE_PATH ?? '') as '',
      },
      prerender: {
        handleHttpError: 'fail',
      },
    }),
  ],
  // the pages are ../docs, and the infoboxes, tables and garage read the game's own code and data from ../src
  // 5173, where the game has always been in dev: now at /play/, and the map at /play/map.html, as on the live site
  server: {
    fs: {
      allow: [
        '..',
      ],
    },
    // a second worktree's dev server takes the next free port
    port: 5173,
  },
  build: {
    rolldownOptions: {
      output: {
        // keep @license comments, so the bundled three.js keeps the MIT notice its licence asks for
        comments: {
          legal: true,
        },
      },
    },
  },
  resolve: {
    // the game's own code, which the infoboxes, tables and garage show, its world code, data and fonts: one path to each,
    // so a move in src/ or data/ is an edit here and in tsconfig.json (for tsc and Fallow), for #game/ and #world/ also in
    // the root's package.json (`imports`, which the game's own code uses), and for #game/ and #world/ in the root's
    // vitest.config.ts and tsconfig.tests.json. A Vite alias, as SvelteKit's `alias` is deprecated and a subpath
    // import can't leave site/
    alias: [
      {
        find: /^#game\//,
        replacement: fileURLToPath(new URL('../src/game/', import.meta.url)),
      },
      {
        find: /^#world\//,
        replacement: fileURLToPath(new URL('../src/world/', import.meta.url)),
      },
      {
        find: /^#data\//,
        replacement: fileURLToPath(new URL('../data/', import.meta.url)),
      },
      {
        find: /^#fonts\//,
        replacement: fileURLToPath(new URL('../src/fonts/', import.meta.url)),
      },
    ],
  },
});
