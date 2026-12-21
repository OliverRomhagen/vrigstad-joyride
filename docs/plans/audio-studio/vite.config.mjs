// Serves the sound studio prototype, a Svelte page, from the repo's root (the fonts come from node_modules):
// pnpm exec vite --config docs/plans/audio-studio/vite.config.mjs, then open /docs/plans/audio-studio/
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default {
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  plugins: [svelte()],
  server: { port: 5198, strictPort: true },
};
