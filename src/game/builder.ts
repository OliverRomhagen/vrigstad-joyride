// The builder's console commands (#779, slice 3): pick the building nearest you, then print the edit that changes it,
// ready to paste into BUILDING_EDITS in src/world/edits.ts. Dev mode only. A saved edit shows after the next reload:
// the live preview would need the building meshes rebuilt, which slice 4 may do.
import type { Building, WorldData } from '../world/data';
import { type BuildingEdit, buildingKey } from '../world/edits';
import type { Commands } from './commands';
import { UsageError } from './commands';

export interface NearestBuilding {
  index: number;
  building: Building;
  key: string;
}

/** The building whose footprint centre is closest to (x, z), by the same key the edits use. Null when there are none. */
export function nearestBuilding(buildings: readonly Building[], x: number, z: number): NearestBuilding | null {
  let best: NearestBuilding | null = null;
  let bestD2 = Infinity;
  for (let index = 0; index < buildings.length; index++) {
    const building = buildings[index];
    const key = buildingKey(building.p);
    const [cx, cz] = key.split(',').map(Number);
    const d2 = (cx - x) ** 2 + (cz - z) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = { index, building, key };
    }
  }
  return best;
}

/** The edit as the line to paste into BUILDING_EDITS, so a reviewer reads it as it will be saved. */
export function editLine(edit: BuildingEdit): string {
  const at = `[${edit.at[0]}, ${edit.at[1]}]`;
  const note = `'${edit.note.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`; // a quote in the note must not break the pasted line
  return edit.op === 'recolour'
    ? `{ op: 'recolour', at: ${at}, colour: '${edit.colour}', note: ${note} },`
    : `{ op: 'translate', at: ${at}, dx: ${edit.dx}, dz: ${edit.dz}, note: ${note} },`;
}

/** `build near`, then `build move <dx> <dz> [note]` or `build colour <#hex> [note]`, each printing its edit line. */
export function registerBuilderCommands(
  commands: Pick<Commands, 'register'>,
  deps: { base: WorldData; caller(): { x: number; z: number } },
): void {
  let selected: NearestBuilding | null = null;
  const needSelection = (): NearestBuilding => {
    if (!selected) throw new UsageError('Pick a building first: build near');
    return selected;
  };
  const noteFrom = (words: string[]) => words.join(' ') || 'builder edit';
  commands.register('build', {
    usage: 'near | move <dx> <dz> [note] | colour <#hex> [note]',
    help: 'pick the building nearest you, then print the edit that changes it',
    examples: ['build near', 'build move 2 0 moved to the plot line', 'build colour #c8a060 survey 2026'],
    run: () => 'Use build near, build move or build colour.',
    subcommands: {
      near: {
        help: 'select the building nearest you',
        run: () => {
          const { x, z } = deps.caller();
          selected = nearestBuilding(deps.base.b, x, z);
          if (!selected) return 'No building here.';
          const { key, building } = selected;
          return `Selected building ${key} (wall ${building.h} m, ${building.p.length / 2} corners).`;
        },
      },
      move: {
        usage: '<dx> <dz> [note]',
        help: 'print the edit that moves the selected building by dx, dz metres',
        run: a => {
          const { key } = needSelection();
          const [dx, dz] = [Number(a[0]), Number(a[1])];
          if (!Number.isFinite(dx) || !Number.isFinite(dz)) throw new UsageError('build move needs two numbers: dx dz');
          const at = key.split(',').map(Number) as [number, number];
          return editLine({ op: 'translate', at, dx, dz, note: noteFrom(a.slice(2)) });
        },
      },
      colour: {
        usage: '<#hex> [note]',
        help: 'print the edit that paints the selected building',
        run: a => {
          const { key } = needSelection();
          if (!/^#[0-9a-f]{6}$/i.test(a[0] ?? '')) throw new UsageError('build colour needs a colour like #c8a060');
          const at = key.split(',').map(Number) as [number, number];
          return editLine({ op: 'recolour', at, colour: a[0], note: noteFrom(a.slice(1)) });
        },
      },
    },
  });
}
