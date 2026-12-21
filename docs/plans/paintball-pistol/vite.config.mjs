// Serves the repo's root, so preview.html can import the model from src/:
// pnpm exec vite --config docs/plans/paintball-pistol/vite.config.mjs
import { fileURLToPath } from 'node:url';

export default {
  root: fileURLToPath(new URL('../../..', import.meta.url)),
  server: { port: 5199, strictPort: true },
};
