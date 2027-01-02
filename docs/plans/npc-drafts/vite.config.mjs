// The people workbench (preview.html), with the weapon drafts it loads from ../paintball-pistol/, the melee sandbox's
// two pages (melee/) and the muzzle smoke draft (muzzle-smoke/) and the drift fire draft
// (drift-fire/), which its Scenes open.
//
// Served from the repo's root, so preview.html can import the models from src/:
//   pnpm exec vite --config docs/plans/npc-drafts/vite.config.mjs
// Built as a static page into dist/workbench/, which a PR's preview deploys beside the game (.github/workflows/preview.yml):
//   pnpm exec vite build --config docs/plans/npc-drafts/vite.config.mjs
// The car models come from the game's src/public/, at BASE_URL: the server's root while serving, beside the page built.
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../..', import.meta.url));

export default ({ command }) =>
  command === 'build'
    ? {
        // rooted at this folder, so the page lands at dist/workbench/preview.html, not under docs/plans/npc-drafts/
        root: fileURLToPath(new URL('.', import.meta.url)),
        base: './', // under any path: pr-preview/pr-<n>/workbench/
        // the page imports the game's code as /src/…, the repo's root while serving
        resolve: { alias: [{ find: /^\/src\//, replacement: `${repo}src/` }] },
        publicDir: `${repo}src/public`,
        define: { __BUILD__: JSON.stringify(process.env.BUILD_SHA?.slice(0, 7) ?? 'workbench') },
        build: {
          outDir: `${repo}dist/workbench`,
          emptyOutDir: true,
          rolldownOptions: {
            input: [
              'preview.html',
              'gritty-people.html',
              'melee/above.html',
              'melee/game-view.html',
              'muzzle-smoke/index.html',
              'drift-fire/index.html',
            ].map(f => fileURLToPath(new URL(f, import.meta.url))),
          },
        },
      }
    : {
        root: repo,
        publicDir: `${repo}src/public`,
        server: { port: 5198, strictPort: true },
      };
