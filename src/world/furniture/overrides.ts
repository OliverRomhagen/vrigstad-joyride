// Local knowledge that isn't in OpenStreetMap yet (#144): add, remove or move street furniture. Mapping it in OSM is
// the better fix; an entry here says why it is needed. The builder's save (#779) writes new entries above
// FURNITURE_MARKER, the same way house edits go into src/world/edits.ts.
import { insideBounds } from '#world/bounds';
import type { WorldBounds } from '#world/data';
import type { FurnitureKind } from './definitions';

export type FurnitureOverride =
  | {
      op: typeof FurnitureOp.ADD;
      key: string;
      kind: FurnitureKind;
      x: number;
      z: number;
      rotationY: number;
      note: string;
    }
  /** a generated placement's id, as the hook and ?debug=furniture show it */
  | { op: typeof FurnitureOp.REMOVE; id: string; note: string }
  /** rotationY is optional: left out, the placement keeps its own turn */
  | { op: typeof FurnitureOp.MOVE; id: string; x: number; z: number; rotationY?: number; note: string };

/** What a furniture override does. The values are what the saved lines in `FURNITURE_OVERRIDES` and the save request carry. */
export const FurnitureOp = { ADD: 'add', REMOVE: 'remove', MOVE: 'move' } as const;

/** The id prefix of a placement an override adds (`ovr:<key>`), as the game, the hook and the builder all name it. */
export const OVERRIDE_PREFIX = 'ovr:';

/** The line the builder's save inserts new furniture edits above. Keep it inside the array, and keep its text unchanged. */
export const FURNITURE_MARKER = '// builder: new furniture edits are added above this line';

export const FURNITURE_OVERRIDES: readonly FurnitureOverride[] = [
  {
    op: 'remove',
    id: 'gen:mailbox:h-6175.-9003',
    note: "Slättsjön's shed by the bathing place: nobody lives in it (#2602)",
  },
  {
    op: 'remove',
    id: 'gen:wheelie-bin:h-6175.-9003:0',
    note: "Slättsjön's shed by the bathing place: nobody lives in it (#2602)",
  },
  // builder: new furniture edits are added above this line
];

/** The kinds a builder can add, as the catalogue lists them. */
export const CATALOGUE_KINDS = ['bench', 'street-lamp', 'waste-bin'] as const satisfies readonly FurnitureKind[];
export type CatalogueKind = (typeof CATALOGUE_KINDS)[number];
/** Whether a kind is one the builder can add. */
export const isCatalogueKind = (kind: unknown): kind is CatalogueKind =>
  (CATALOGUE_KINDS as readonly unknown[]).includes(kind);

const MAX_NOTE = 200;

/** The override as the line to paste into FURNITURE_OVERRIDES. */
export function furnitureEditLine(o: FurnitureOverride): string {
  const note = `'${o.note.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (o.op === FurnitureOp.REMOVE) return `{ op: '${FurnitureOp.REMOVE}', id: '${o.id}', note: ${note} },`;
  if (o.op === FurnitureOp.MOVE) {
    const turn = o.rotationY === undefined ? '' : `, rotationY: ${o.rotationY}`;
    return `{ op: '${FurnitureOp.MOVE}', id: '${o.id}', x: ${o.x}, z: ${o.z}${turn}, note: ${note} },`;
  }
  return `{ op: '${FurnitureOp.ADD}', key: '${o.key}', kind: '${o.kind}', x: ${o.x}, z: ${o.z}, rotationY: ${o.rotationY}, note: ${note} },`;
}

/** Checks a save's furniture edits before anything is written, against the world's `bounds` (WorldData.bounds). Throws with the reason when one isn't valid. */
export function parseFurnitureEdits(input: unknown, bounds: WorldBounds): FurnitureOverride[] {
  if (!Array.isArray(input)) throw new Error('furniture is a list of edits');
  return input.map(raw => {
    const e = raw as Record<string, unknown>;
    const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
    if (!e || typeof e !== 'object') throw new Error('a furniture edit is an object');
    if (typeof e.note !== 'string' || e.note.length > MAX_NOTE)
      throw new Error(`note is text, at most ${MAX_NOTE} characters`);
    if (e.op === FurnitureOp.REMOVE) {
      if (typeof e.id !== 'string' || !/^[\w:./-]+$/.test(e.id)) throw new Error('remove needs the placement id');
      return { op: FurnitureOp.REMOVE, id: e.id, note: e.note };
    }
    if (!finite(e.x) || !finite(e.z) || !insideBounds(bounds, e.x as number, e.z as number))
      throw new Error('x and z are inside the world');
    if (e.rotationY !== undefined && !finite(e.rotationY)) throw new Error('rotationY is a number');
    if (e.op === FurnitureOp.MOVE) {
      if (typeof e.id !== 'string' || !/^[\w:./-]+$/.test(e.id)) throw new Error('move needs the placement id');
      const rotationY = e.rotationY === undefined ? undefined : (e.rotationY as number);
      return { op: FurnitureOp.MOVE, id: e.id, x: e.x as number, z: e.z as number, rotationY, note: e.note };
    }
    if (e.op === FurnitureOp.ADD) {
      if (typeof e.key !== 'string' || !/^[\w.-]+$/.test(e.key)) throw new Error('add needs a key');
      if (!isCatalogueKind(e.kind)) throw new Error('kind is in the catalogue');
      if (!finite(e.rotationY)) throw new Error('rotationY is a number');
      return {
        op: FurnitureOp.ADD,
        key: e.key,
        kind: e.kind as FurnitureKind,
        x: e.x as number,
        z: e.z as number,
        rotationY: e.rotationY as number,
        note: e.note,
      };
    }
    throw new Error('op is add, move or remove');
  });
}

/** The source with each line inserted just above FURNITURE_MARKER, in order. Throws when the marker is gone. */
export function insertFurnitureEdits(source: string, edits: readonly FurnitureOverride[]): string {
  const at = `  ${FURNITURE_MARKER}`;
  const marker = source.indexOf(at);
  if (marker < 0) throw new Error('overrides.ts has no furniture marker');
  const lineStart = source.lastIndexOf('\n', marker) + 1;
  const lines = edits.map(e => `  ${furnitureEditLine(e)}\n`).join('');
  return source.slice(0, lineStart) + lines + source.slice(lineStart);
}
