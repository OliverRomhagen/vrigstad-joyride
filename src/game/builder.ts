// The builder's console commands (#779): pick the building nearest you, print the edit that changes it, and save it to
// src/world/edits.ts. Dev mode only. A saved edit shows at once: the houses are redrawn in place, without a reload.
import type { Building, WorldData } from '#world/data';
import { type BuildingEdit, BuildingEditOp, buildingKey, editLine, parseEditKey } from '#world/edits';
import { pointInPolygon } from '#world/polygon';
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
    const [cx, cz] = parseEditKey(key);
    const d2 = (cx - x) ** 2 + (cz - z) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = { index, building, key };
    }
  }
  return best;
}

/** The building whose footprint holds the ground point (x, z), or null on the open ground. */
export function buildingAt(buildings: readonly Building[], x: number, z: number): NearestBuilding | null {
  for (let index = 0; index < buildings.length; index++) {
    const building = buildings[index];
    if (pointInPolygon(building.p, x, z)) return { index, building, key: buildingKey(building.p) };
  }
  return null;
}

/**
 * The house the view ray meets first: the ray is walked in steps, and the first point inside a footprint at wall height
 * is the house. Null when the ray reaches open ground, or nothing within maxM. Walking the ray, not the ground point,
 * is what makes a click on a wall pick that house.
 */
export function buildingOnRay(
  buildings: readonly Building[],
  origin: { x: number; y: number; z: number },
  dir: { x: number; y: number; z: number },
  groundAt: (x: number, z: number) => number,
  maxM = 300,
  stepM = 0.5,
): NearestBuilding | null {
  for (let t = 0; t <= maxM; t += stepM) {
    const x = origin.x + dir.x * t;
    const y = origin.y + dir.y * t;
    const z = origin.z + dir.z * t;
    const ground = groundAt(x, z);
    const hit = buildingAt(buildings, x, z);
    if (hit) {
      if (y >= ground - 0.2 && y <= ground + hit.building.h + 4) return hit; // 4 m above the walls: the roof and a chimney
    } else if (y < ground) {
      return null;
    }
  }
  return null;
}

/**
 * `build near`, then `build move <dx> <dz> [note]` or `build colour <#hex> [note]`, each printing its edit line; `build save`
 * sends the last one to the repo through `save` (the page's dev server writes it).
 */
export function registerBuilderCommands(
  commands: Pick<Commands, 'register'>,
  deps: {
    base: WorldData;
    caller(): { x: number; z: number };
    /** absent on a built page, where no dev server can write the file: `build save` then says it needs pnpm run dev */
    save?: (edits: BuildingEdit[]) => Promise<void>;
    /** `build` with no words: opens or closes the build mode (build-mode.ts) */
    toggleMode(on?: boolean): string;
  },
): void {
  let selected: NearestBuilding | null = null;
  let lastEdit: BuildingEdit | null = null;
  const needSelection = (): NearestBuilding => {
    if (!selected) throw new UsageError('Pick a building first: build near');
    return selected;
  };
  const noteFrom = (words: string[]) => words.join(' ') || 'builder edit';
  const print = (edit: BuildingEdit) => {
    lastEdit = edit;
    return deps.save ? editLine(edit) + '\n(build save writes it to src/world/edits.ts)' : editLine(edit);
  };
  commands.register('build', {
    usage: 'on | off | near | move <dx> <dz> [note] | colour <#hex> [note] | save',
    help: 'pick the building nearest you, then print or save the edit that changes it',
    examples: ['build near', 'build move 2 0 moved to the plot line', 'build colour #c8a060 survey 2026', 'build save'],
    run: a => {
      const word = a[0]?.toLowerCase();
      if (a.length && word !== 'on' && word !== 'off')
        throw new UsageError('build takes on, off, near, move, colour or save');
      return deps.toggleMode(word === 'on' ? true : word === 'off' ? false : undefined);
    },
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
          const at = parseEditKey(key);
          return print({ op: BuildingEditOp.TRANSLATE, at, dx, dz, note: noteFrom(a.slice(2)) });
        },
      },
      colour: {
        usage: '<#hex> [note]',
        help: 'print the edit that paints the selected building',
        run: a => {
          const { key } = needSelection();
          if (!/^#[0-9a-f]{6}$/i.test(a[0] ?? '')) throw new UsageError('build colour needs a colour like #c8a060');
          const at = parseEditKey(key);
          return print({ op: BuildingEditOp.RECOLOUR, at, colour: a[0], note: noteFrom(a.slice(1)) });
        },
      },
      save: {
        help: 'save the last printed edit to src/world/edits.ts (the house redraws at once)',
        run: () => {
          const save = deps.save;
          if (!save)
            throw new UsageError('Saving needs pnpm run dev: only the dev server can write src/world/edits.ts.');
          if (!lastEdit) throw new UsageError('Nothing to save yet: build move or build colour first.');
          const edit = lastEdit;
          // the edit is forgotten only once it's saved: a refused save can be tried again
          save([edit]).then(
            () => {
              if (lastEdit === edit) lastEdit = null;
            },
            () => {
              // the page's save logs why it failed; the edit stays for another try
            },
          );
          return 'Saving. The change shows at once when it is written.';
        },
      },
    },
  });
}
