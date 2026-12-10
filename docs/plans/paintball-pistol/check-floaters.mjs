// Lists the workshop's floating parts (floaters.ts), and fails when there is one:
// node docs/plans/paintball-pistol/check-floaters.mjs
// Vite loads the drafts' TypeScript, as it does for preview.html, without serving anything.
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

// src/game/render/models.ts paints the blob shadow's texture on a canvas as it loads, which the check never draws: a
// stand-in canvas, whose drawing calls do nothing, does for the page
const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => context }) };

const server = await createServer({
  configFile: fileURLToPath(new URL('./vite.config.mjs', import.meta.url)),
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const { findFloaters } = await server.ssrLoadModule('/docs/plans/paintball-pistol/floaters.ts');
  const found = findFloaters();
  console.log(found.length ? found.join('\n') : 'No floating parts.');
  process.exitCode = found.length ? 1 : 0;
} finally {
  await server.close();
}
