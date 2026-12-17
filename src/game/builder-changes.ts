// The unsaved build-mode changes as text (#779): the panel's list, for checking before Save, and the lines to paste into
// the two edit files, as Save writes them (Copy and Download). No DOM, so the tests can read it. x is east and z is south.
import { type BuildingEdit, BuildingEditOp, editLine } from '#world/edits';
import type { FurnitureKind } from '#world/furniture/definitions';
import { FurnitureOp, type FurnitureOverride, furnitureEditLine } from '#world/furniture/overrides';

const num = (v: number) => `${Math.round(v * 100) / 100}`;
const place = (x: number, z: number) => `x ${num(x)}, z ${num(z)}`;
const label = (kind: FurnitureKind) => kind.replace(/-/g, ' ');

/** A house edit in words. The house is named by where it stood before the edits, as the edit names it. */
export function describeBuildingEdit(e: BuildingEdit): string {
  switch (e.op) {
    case BuildingEditOp.RECOLOUR:
      return `Painted the house at ${place(e.at[0], e.at[1])} ${e.colour}`;
    case BuildingEditOp.TRANSLATE: {
      const east = e.dx === 0 ? '' : e.dx > 0 ? `${num(e.dx)} m east` : `${num(-e.dx)} m west`;
      const south = e.dz === 0 ? '' : e.dz > 0 ? `${num(e.dz)} m south` : `${num(-e.dz)} m north`;
      return `Moved the house at ${place(e.at[0], e.at[1])} ${[east, south].filter(Boolean).join(' and ')}`;
    }
    case BuildingEditOp.ROTATE:
      return `Turned the house at ${place(e.at[0], e.at[1])} by ${num(e.degrees)}°`;
    case BuildingEditOp.ADD:
      return `Added a ${num(e.w)} × ${num(e.d)} m house at ${place(e.at[0], e.at[1])}`;
  }
}

/** A street furniture edit in words. `kindOf` gives the kind of a piece that already exists, by its id. */
export function describeFurnitureEdit(o: FurnitureOverride, kindOf: (id: string) => FurnitureKind | undefined): string {
  switch (o.op) {
    case FurnitureOp.ADD:
      return `Added a ${label(o.kind)} at ${place(o.x, o.z)}`;
    case FurnitureOp.MOVE: {
      const kind = kindOf(o.id);
      const turn = o.rotationY === undefined ? '' : ` and turned it to ${num((o.rotationY * 180) / Math.PI)}°`;
      return `Moved a ${kind ? label(kind) : 'piece'} to ${place(o.x, o.z)}${turn}`;
    }
    case FurnitureOp.REMOVE: {
      const kind = kindOf(o.id);
      return `Removed a ${kind ? label(kind) : 'piece'}`;
    }
  }
}

/** The unsaved changes as the lines to paste into the two edit files, each above its marker. */
export function editsSource(buildings: readonly BuildingEdit[], furniture: readonly FurnitureOverride[]): string {
  return [
    '// src/world/edits.ts: paste above BUILDER_MARKER',
    ...buildings.map(e => `  ${editLine(e)}`),
    '',
    '// src/world/furniture/overrides.ts: paste above FURNITURE_MARKER',
    ...furniture.map(o => `  ${furnitureEditLine(o)}`),
    '',
  ].join('\n');
}
