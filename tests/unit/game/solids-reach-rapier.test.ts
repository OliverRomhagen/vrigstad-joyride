import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The player's car drives on Rapier, which knows nothing of BuildingIndex: a solid or a barrier that main.ts only adds to
// the buildings stops the player on foot and drive(), but the car drives through it (the churchyard wall did, #2551).
// This reads main.ts's source, as no unit test can build the page: each thing it adds to the buildings is named here with
// where the Rapier world or the Rapier car gets it, and a new one fails until it's added to both.
const source = (file: string) => readFileSync(new URL(`../../../src/game/${file}`, import.meta.url), 'utf8');
const main = source('main.ts'),
  lab = source('rapier-lab.ts');

/** each list main.ts gives `buildings.addSolid`, and the text by which the Rapier world gets the same things */
const SOLIDS_REACH_RAPIER: Record<string, string> = {
  'yard.outlines': 'solids: [...yard.solids', // Skroten's yard, laid out once as outlines and once as Rapier's solids
  petrolStations: 'petrolStations.flatMap(st => st.solids)',
  standingSolids: 'drivenSolids: standingSolids',
  roomFurniture: '...roomFurniture.map(solidStoodUp)', // the salon's counter, basin, shelf, waiting chairs and closet (#2924), and the pizzeria's furniture (#133)
  // the range's pavilion, clubhouse and pit, which rapier-lab.ts builds as boxes of their own
  'rangeSolids()': 'blocks: [...rangeBlocks(g.groundAt), ...groundsBlocks(g.groundAt)]',
};

/** the getter by which the Arena gets the physics world, on the line that makes it: the weapons' deps have one too */
const ARENA_PHYSICS = { line: 'new Arena(', text: 'get physics() { return rapierLab?.world ?? null; }' };

/**
 * each barrier main.ts gives `buildings.addBarrier`, and the text by which the Rapier world or car gets it: anywhere in
 * main.ts, or on the line that holds `line` where the text alone isn't one of a kind
 */
const BARRIERS_REACH_RAPIER: Record<string, { line?: string; text: string }> = {
  bridges: { text: 'railings: bridges.railingWalls()' },
  skrotenGate: { text: 'gate: skrotenGate' }, // the Rapier car's drive meets the gate itself (driven-obstacles.ts)
  // the people cars stop at as at a wall each get a capsule in the physics world (rapier-run.ts, followSolidPerson)
  yardOwner: { text: '{ at: () => yardOwner.body' },
  gillet: { text: '{ at: () => gillet.body' },
  pastornTalk: { text: '{ at: () => pastornTalk.pose' },
  // the arena's bales, walls and rack get boxes in the physics world (arena.ts, syncBlocks)
  'arena.obstacles': ARENA_PHYSICS,
  'arena.fixtures': ARENA_PHYSICS,
  trunks: { text: 'get trunks() { return treeTrunks; }' }, // as the gate, through the drive
  // The salon's door needs nothing of Rapier: openRoom cuts the room and its doorway out of the buildings only, and the
  // Rapier world builds the whole outline of every house but Skroten's passable halls (wallTriangles), so the Rapier car
  // meets the beige house's wall where the door hangs, open or shut. Of what rides drive(), the shut door stops only what
  // has a radius of WALL_R_M or more (shop-door.ts), the jetski: the crosser, the flakmoped and the RC buggy, narrower,
  // go through its doorway
  salonDoor: { line: 'const salonDoor = new ShopDoor(', text: 'room: salonRoomBox' }, // the door hangs in the salon's room, on the house's front
  // The pizzeria's door needs nothing of Rapier: its doorway (PIZZERIA_DOOR, 1.5 m) is narrower than any car on the
  // Rapier drive (1.7 m at the least), so the room's walls either side stop the car, open or shut. Of what rides
  // drive(), the shut door stops only what has a radius of WALL_R_M or more (shop-door.ts), the jetski: the crosser, the
  // flakmoped and the RC buggy, narrower, go through its doorway
  pizzeriaDoor: { line: 'const pizzeriaDoor = new ShopDoor(', text: 'room: pizzeriaRoomBox' }, // the room whose walls the doorway is cut in
};

describe('what main.ts adds to the buildings', () => {
  const solidLines = main.split('\n').filter(l => l.includes('buildings.addSolid(')),
    // the list a `for (… of <list>)` loop hands it, or a bare call's argument
    solids = solidLines.map(
      l =>
        l.match(/for \(const [^)]*? of ([\w.()]+)\)[^;\n]*buildings\.addSolid\(/)?.[1] ??
        l.match(/buildings\.addSolid\(([^)]*)\)/)?.[1] ??
        l,
    ),
    barriers = [...main.matchAll(/buildings\.addBarrier\(([^)]*)\)/g)].map(m => m[1]),
    // what main.ts hands startRapierLab, and the options rapier-lab.ts builds the world with
    rapier = [
      main.split('\n').find(l => l.includes('startRapierLab({')) ?? '',
      lab.slice(lab.indexOf('new PhysicsWorld(R, {')),
    ].join('\n');

  it('are each a solid the Rapier world gets too', () => {
    expect(solids.length).toBeGreaterThan(0);
    expect(solids.filter(l => !(l in SOLIDS_REACH_RAPIER))).toEqual([]);
    for (const l of solids) expect(rapier).toContain(SOLIDS_REACH_RAPIER[l]);
  });

  it('are each a barrier the Rapier world or car meets too', () => {
    expect(barriers.length).toBeGreaterThan(0);
    expect(barriers.filter(b => !(b in BARRIERS_REACH_RAPIER))).toEqual([]);
    for (const b of barriers) {
      const { line, text } = BARRIERS_REACH_RAPIER[b];
      expect(line ? (main.split('\n').find(l => l.includes(line)) ?? '') : main).toContain(text);
    }
  });
});
