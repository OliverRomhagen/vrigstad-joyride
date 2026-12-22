// Prints each civilian model's `kit` (tools/vehicle-kit.ts) for the registry: npm run vehicles:kit
import { runnerImport } from 'vite';

const { module: tool } = await runnerImport(new URL('./vehicle-kit.ts', import.meta.url).pathname);
const { VEHICLES } = (await runnerImport(new URL('../src/game/render/vehicle-registry.ts', import.meta.url).pathname))
  .module;
for (const [id, deckZ] of Object.entries(tool.DECK_SEAT_Z)) {
  const model = VEHICLES.find(v => v.id === id);
  console.log(id, JSON.stringify(await tool.measureModel(model.url, deckZ, tool.EXHAUST_SEAT_Y[id])));
}
