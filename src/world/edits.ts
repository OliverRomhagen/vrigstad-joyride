// Builder edits (#779): fixes to the village made with the dev-mode builder and kept in the repo, applied to the base data
// before the game and the map read it. Mapping it in OSM is the better fix for anything OSM can say; an entry here says
// what isn't in OSM yet. The builder's save writes new entries above BUILDER_MARKER (see insertBuildingEdit).
import type { Building, WorldData } from './data';

/** A building is named by where its base footprint's centre is, to half a metre (the data has no building ids yet). */
export type BuildingEdit =
  | { op: 'recolour'; at: readonly [number, number]; colour: string; note: string }
  | { op: 'translate'; at: readonly [number, number]; dx: number; dz: number; note: string };

/** The line the builder's save inserts new edits above. Keep it inside the array, and keep its text unchanged. */
export const BUILDER_MARKER = '// builder: new edits are added above this line';

/** The builder's saved edits. Ships empty: an entry comes from the dev-mode builder, through a PR. */
export const BUILDING_EDITS: readonly BuildingEdit[] = [
  // builder: new edits are added above this line
];

/** The world with the building edits applied; `unmatched` lists edits that no building answered to, for the page to warn about. */
export function withBuildingEdits(
  data: WorldData,
  edits: readonly BuildingEdit[] = BUILDING_EDITS,
): { data: WorldData; unmatched: BuildingEdit[] } {
  if (edits.length === 0) return { data, unmatched: [] };
  const { buildings, unmatched } = applyBuildingEdits(data.b, edits);
  return { data: { ...data, b: buildings }, unmatched };
}

/** A building's key: the mean of its corners, rounded to 0.5 m. Computed from the base data, before any edit moves it. */
export function buildingKey(p: readonly number[]): string {
  let x = 0;
  let z = 0;
  const n = p.length / 2;
  for (let i = 0; i < p.length; i += 2) {
    x += p[i];
    z += p[i + 1];
  }
  return `${Math.round((x / n) * 2) / 2},${Math.round((z / n) * 2) / 2}`;
}

export interface AppliedBuildingEdits {
  buildings: Building[];
  /** edits that matched no building: the data changed, or the edit is stale. Warn about them; don't drop them silently. */
  unmatched: BuildingEdit[];
}

/**
 * Returns a new building list with the edits applied in order, and the input left as it was. Keys come from the base
 * data, so a second edit to the same building still finds it after the first one moved it.
 */
export function applyBuildingEdits(
  buildings: readonly Building[],
  edits: readonly BuildingEdit[],
): AppliedBuildingEdits {
  const byKey = new Map<string, number>();
  buildings.forEach((b, i) => {
    const key = buildingKey(b.p);
    if (byKey.has(key)) throw new Error(`two buildings share the edit key ${key}`);
    byKey.set(key, i);
  });
  const out = buildings.map(b => ({ ...b }));
  const unmatched: BuildingEdit[] = [];
  for (const edit of edits) {
    const i = byKey.get(`${edit.at[0]},${edit.at[1]}`);
    if (i === undefined) {
      unmatched.push(edit);
      continue;
    }
    const b = out[i];
    if (edit.op === 'recolour') {
      b.colour = edit.colour;
    } else {
      b.p = b.p.map((v, j) => (j % 2 === 0 ? v + edit.dx : v + edit.dz));
      if (b.g) b.g = [b.g[0] + edit.dx, b.g[1] + edit.dz, b.g[2] + edit.dx, b.g[3] + edit.dz, b.g[4]];
    }
  }
  return { buildings: out, unmatched };
}

/** The edit as the line to paste into BUILDING_EDITS, so a reviewer reads it as it will be saved. */
export function editLine(edit: BuildingEdit): string {
  const at = `[${edit.at[0]}, ${edit.at[1]}]`;
  const note = `'${edit.note.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`; // a quote in the note must not break the pasted line
  return edit.op === 'recolour'
    ? `{ op: 'recolour', at: ${at}, colour: '${edit.colour}', note: ${note} },`
    : `{ op: 'translate', at: ${at}, dx: ${edit.dx}, dz: ${edit.dz}, note: ${note} },`;
}

const MAX_SHIFT_M = 500; // a move further than this is a typo, not a fix
const MAX_NOTE = 200;

/** Checks a save request's body before anything is written to the repo. Throws with the reason when it's not a valid edit. */
export function parseBuildingEdit(input: unknown): BuildingEdit {
  const e = input as Record<string, unknown>;
  const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  if (!e || typeof e !== 'object') throw new Error('an edit is an object');
  if (!Array.isArray(e.at) || e.at.length !== 2 || !finite(e.at[0]) || !finite(e.at[1]))
    throw new Error('at is [x, z]');
  if (typeof e.note !== 'string' || e.note.length > MAX_NOTE)
    throw new Error(`note is text, at most ${MAX_NOTE} characters`);
  const at = [e.at[0], e.at[1]] as [number, number];
  if (e.op === 'recolour') {
    if (typeof e.colour !== 'string' || !/^#[0-9a-f]{6}$/i.test(e.colour)) throw new Error('colour is #rrggbb');
    return { op: 'recolour', at, colour: e.colour, note: e.note };
  }
  if (e.op === 'translate') {
    if (!finite(e.dx) || !finite(e.dz)) throw new Error('dx and dz are numbers');
    if (Math.abs(e.dx as number) > MAX_SHIFT_M || Math.abs(e.dz as number) > MAX_SHIFT_M)
      throw new Error(`a move is at most ${MAX_SHIFT_M} m`);
    return { op: 'translate', at, dx: e.dx as number, dz: e.dz as number, note: e.note };
  }
  throw new Error('op is recolour or translate');
}

/** The source with the edit's line inserted just above BUILDER_MARKER, indented like the list. Throws when the marker is gone. */
export function insertBuildingEdit(source: string, edit: BuildingEdit): string {
  // the marker's line inside the list, with its indent; the bare text also appears in the constant that names it
  const marker = source.indexOf(`  ${BUILDER_MARKER}`);
  if (marker < 0) throw new Error('edits.ts has no builder marker');
  const lineStart = source.lastIndexOf('\n', marker) + 1;
  return source.slice(0, lineStart) + `  ${editLine(edit)}\n` + source.slice(lineStart);
}

/** Inserts several edits, in order, above the marker: the whole save is one write, so the page reloads once. */
export function insertBuildingEdits(source: string, edits: readonly BuildingEdit[]): string {
  return edits.reduce((text, edit) => insertBuildingEdit(text, edit), source);
}

/** Checks a whole save before anything is written. Each edit is checked as parseBuildingEdit checks it. */
export function parseBuildingEdits(input: unknown): BuildingEdit[] {
  if (!Array.isArray(input)) throw new Error('send a list of edits');
  if (input.length > MAX_SAVE_EDITS) throw new Error(`save at most ${MAX_SAVE_EDITS} edits at once`);
  return input.map(parseBuildingEdit);
}
const MAX_SAVE_EDITS = 200;

/**
 * Adds an edit to the pending list of a builder session. A second move of the same building adds to its offset, a second
 * colour replaces the first, and a move that comes back to zero is dropped, so the saved file shows the net change only.
 */
export function mergePendingEdit(pending: readonly BuildingEdit[], edit: BuildingEdit): BuildingEdit[] {
  const same = (e: BuildingEdit) => e.op === edit.op && e.at[0] === edit.at[0] && e.at[1] === edit.at[1];
  const prev = pending.find(same);
  if (!prev) return [...pending, edit];
  if (edit.op === 'recolour') return pending.map(e => (e === prev ? edit : e));
  const old = prev as Extract<BuildingEdit, { op: 'translate' }>;
  const dx = old.dx + edit.dx;
  const dz = old.dz + edit.dz;
  if (dx === 0 && dz === 0) return pending.filter(e => e !== prev);
  return pending.map(e => (e === prev ? { ...old, dx, dz } : e));
}
