import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts, whose root is src/ and whose single-file plugin the tests don't need.
export default defineConfig({
  // one tsconfig for every file: a test that imports wiki/ code would otherwise be compiled with wiki/tsconfig.json,
  // whose `$app/tsconfig` exists only once the wiki has run `svelte-kit sync`, which the unit job doesn't do
  tsconfig: 'tsconfig.tests.json',
  // the wiki's aliases for the game's code, its world code and its world data (wiki/vite.config.ts), for tests of wiki
  // code that reads them; #game/ is also mapped for the tests themselves, ahead of package.json's imports
  resolve: {
    alias: [
      {
        find: /^#game\//,
        replacement: fileURLToPath(new URL('./src/game/', import.meta.url)),
      },
      {
        find: /^#data\//,
        replacement: fileURLToPath(new URL('./data/', import.meta.url)),
      },
      {
        find: /^#world\//,
        replacement: fileURLToPath(new URL('./src/world/', import.meta.url)),
      },
    ],
  },
  // compiles the runes in .svelte.ts modules (src/game/settings.svelte.ts), as the pages' build does
  plugins: [
    svelte(),
  ],
  // 5 s is too short when over a hundred test files start workers on a few cores: unrelated tests then time out at
  // random. Hooks get the same limit, up from 10 s: the heavy setup (RAPIER.init, a GLB load) runs in beforeAll
  test: {
    include: [
      'tests/unit/**/*.test.ts',
    ],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
