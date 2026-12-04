// Serves the repo's root, so preview.html can import the models from src/:
// npx vite --config docs/plans/npc-drafts/vite.config.mjs
import { fileURLToPath } from 'node:url';

export default {
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  server: { port: 5198, strictPort: true },
};
