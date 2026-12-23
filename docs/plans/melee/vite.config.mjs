// Serves the repo's root, so preview.html can import the game's toon look from src/:
// pnpm exec vite --config docs/plans/melee/vite.config.mjs
import { fileURLToPath } from 'node:url';

export default {
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  server: { port: 5198, strictPort: true },
};
