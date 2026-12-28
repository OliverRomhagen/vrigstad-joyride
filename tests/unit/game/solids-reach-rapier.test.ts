import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The player's car drives on Rapier, which knows nothing of BuildingIndex: a solid that main.ts only adds to the buildings
// stops the player on foot and drive(), but the car drives through it (the churchyard wall did, #2551). This reads
// main.ts's source, as no unit test can build the page: each list it adds to the buildings is named here with where the
// Rapier world gets it, and a new one fails until it's added to both.
const source = (file: string) => readFileSync(new URL(`../../../src/game/${file}`, import.meta.url), 'utf8');
const main = source('main.ts'),
  lab = source('rapier-lab.ts');

/** each list main.ts gives `buildings.addSolid`, and the text by which the Rapier world gets the same things */
const REACHES_RAPIER: Record<string, string> = {
  'yard.outlines': 'solids: [...yard.solids', // Skroten's yard, laid out once as outlines and once as Rapier's solids
  petrolStations: 'petrolStations.flatMap(st => st.solids)',
  standingSolids: 'drivenSolids: standingSolids',
  // the range's pavilion, clubhouse and pit, which rapier-lab.ts builds as boxes of their own
  'rangeSolids()': 'blocks: [...rangeBlocks(g.groundAt), ...groundsBlocks(g.groundAt)]',
};

describe('the solids main.ts adds to the buildings', () => {
  const lists = [...main.matchAll(/for \(const [^)]*? of ([\w.()]+)\)[^;\n]*buildings\.addSolid\(/g)].map(m => m[1]),
    // what main.ts hands startRapierLab, and the options rapier-lab.ts builds the world with
    rapier = [
      main.split('\n').find(l => l.includes('startRapierLab({')) ?? '',
      lab.slice(lab.indexOf('new PhysicsWorld(R, {')),
    ].join('\n');

  it('are each one the Rapier world gets too', () => {
    expect(lists.length).toBeGreaterThan(0);
    expect(lists.filter(l => !(l in REACHES_RAPIER))).toEqual([]);
    for (const l of lists) expect(rapier).toContain(REACHES_RAPIER[l]);
  });
});
