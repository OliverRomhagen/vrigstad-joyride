// Builder edits (#779): fixes to the village made with the dev-mode builder and kept in the repo, applied to the base data
// before the game and the map read it. Mapping it in OSM is the better fix for anything OSM can say; an entry here says
// what isn't in OSM yet. The builder's save writes new entries above BUILDER_MARKER (see insertBuildingEdit).
import type { Building, WorldData } from './data';

/**
 * A house is named by where its footprint's centre is, to half a metre (the data has no building ids yet). An `add` names
 * the house it makes by the same key, so later edits can change it.
 */
export type BuildingEdit =
  | { op: typeof BuildingEditOp.RECOLOUR; at: readonly [number, number]; colour: string; note: string }
  | { op: typeof BuildingEditOp.TRANSLATE; at: readonly [number, number]; dx: number; dz: number; note: string }
  | { op: typeof BuildingEditOp.ROTATE; at: readonly [number, number]; degrees: number; note: string }
  | {
      op: typeof BuildingEditOp.ADD;
      at: readonly [number, number];
      w: number;
      d: number;
      h: number;
      colour?: string;
      note: string;
    };

/** What a building edit does. The values are what the saved lines in `BUILDING_EDITS` and the save request carry. */
export const BuildingEditOp = { RECOLOUR: 'recolour', TRANSLATE: 'translate', ROTATE: 'rotate', ADD: 'add' } as const;

/** The key a building edit names its house by (`at`): "x,z". The one place the key is built. */
export const editKey = (at: readonly [number, number]): string => `${at[0]},${at[1]}`;

/** The point a key names: the inverse of `editKey`. */
export const parseEditKey = (key: string): [number, number] => key.split(',').map(Number) as [number, number];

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
): { data: WorldData; unmatched: BuildingEdit[]; addedKeys: string[] } {
  if (edits.length === 0) return { data, unmatched: [], addedKeys: [] };
  const { buildings, unmatched, keys } = applyBuildingEdits(data.b, edits);
  // the houses the edits added are the tail of the list: their keys let the renderer colour them by hash, not by the roll
  return { data: { ...data, b: buildings }, unmatched, addedKeys: keys.slice(data.b.length) };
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
  return editKey([Math.round((x / n) * 2) / 2, Math.round((z / n) * 2) / 2]);
}

/** A rectangle footprint centred on (x, z), as a flat [x, z, ...] outline. Its key is (x, z) exactly when x, z are half metres. */
export function footprintRect(x: number, z: number, w: number, d: number): number[] {
  const hw = w / 2;
  const hd = d / 2;
  return [x - hw, z - hd, x + hw, z - hd, x + hw, z + hd, x - hw, z + hd];
}

/** Turns (dx, dz) by `degrees` about the vertical axis; 90 is the quarter turn (dx, dz) → (-dz, dx). */
function turnVector(dx: number, dz: number, degrees: number): [number, number] {
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [dx * c - dz * s, dx * s + dz * c];
}

/** The footprint turned by `degrees` around its own centre, so the house stays where it is. */
export function rotateFootprint(p: readonly number[], degrees: number): number[] {
  const [cx, cz] = centroid(p);
  const out = [...p];
  for (let i = 0; i < p.length; i += 2) {
    const [dx, dz] = turnVector(p[i] - cx, p[i + 1] - cz, degrees);
    out[i] = cx + dx;
    out[i + 1] = cz + dz;
  }
  return out;
}

/** An angle in degrees, wrapped to (-180, 180], so a turn past a half round reads as the short way round. */
export const wrapDegrees = (d: number): number => d - 360 * Math.ceil((d - 180) / 360);

export interface AppliedBuildingEdits {
  buildings: Building[];
  /** edits that matched no building: the data changed, or the edit is stale. Warn about them; don't drop them silently. */
  unmatched: BuildingEdit[];
  /** each building's edit key by its index in `buildings`: the base key for a base house, the add's key for an added one */
  keys: string[];
}

/**
 * Returns a new building list with the edits applied in order, and the input left as it was. Keys come from the base
 * data, and an added house joins them when it's added, so a second edit to the same house still finds it.
 */
export function applyBuildingEdits(
  buildings: readonly Building[],
  edits: readonly BuildingEdit[],
): AppliedBuildingEdits {
  const byKey = new Map<string, number>();
  const keys: string[] = [];
  buildings.forEach((b, i) => {
    const key = buildingKey(b.p);
    if (byKey.has(key)) throw new Error(`two buildings share the edit key ${key}`);
    byKey.set(key, i);
    keys.push(key);
  });
  const out = buildings.map(b => ({ ...b }));
  const unmatched: BuildingEdit[] = [];
  for (const edit of edits) {
    const key = editKey(edit.at);
    if (edit.op === BuildingEditOp.ADD) {
      if (byKey.has(key)) {
        unmatched.push(edit); // a house already stands there
        continue;
      }
      out.push({ p: footprintRect(edit.at[0], edit.at[1], edit.w, edit.d), h: edit.h, k: 0, colour: edit.colour });
      byKey.set(key, out.length - 1);
      keys.push(key);
      continue;
    }
    const i = byKey.get(key);
    if (i === undefined) {
      unmatched.push(edit);
      continue;
    }
    const b = out[i];
    if (edit.op === BuildingEditOp.RECOLOUR) {
      b.colour = edit.colour;
    } else if (edit.op === BuildingEditOp.ROTATE) {
      const [cx, cz] = centroid(b.p);
      if (b.g) b.g = turnRidge(b.g, cx, cz, edit.degrees);
      b.p = rotateFootprint(b.p, edit.degrees);
    } else {
      b.p = b.p.map((v, j) => (j % 2 === 0 ? v + edit.dx : v + edit.dz));
      if (b.g) b.g = [b.g[0] + edit.dx, b.g[1] + edit.dz, b.g[2] + edit.dx, b.g[3] + edit.dz, b.g[4]];
    }
  }
  return { buildings: out, unmatched, keys };
}

/** The mean of a footprint's corners: the point the walls turn about, so the roof turns with them. */
export function centroid(p: readonly number[]): [number, number] {
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < p.length; i += 2) {
    cx += p[i];
    cz += p[i + 1];
  }
  return [cx / (p.length / 2), cz / (p.length / 2)];
}

/** The roof ridge turned with its house, about the same centre as the walls. */
function turnRidge(g: NonNullable<Building['g']>, cx: number, cz: number, degrees: number): Building['g'] {
  const turn = (x: number, z: number) => {
    const [dx, dz] = turnVector(x - cx, z - cz, degrees);
    return [cx + dx, cz + dz];
  };
  const [ax, az] = turn(g[0], g[1]);
  const [bx, bz] = turn(g[2], g[3]);
  return [ax, az, bx, bz, g[4]];
}

/** The edit as the line to paste into BUILDING_EDITS, so a reviewer reads it as it will be saved. */
export function editLine(edit: BuildingEdit): string {
  const at = `[${edit.at[0]}, ${edit.at[1]}]`;
  const note = `'${edit.note.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`; // a quote in the note must not break the pasted line
  switch (edit.op) {
    case BuildingEditOp.RECOLOUR:
      return `{ op: '${BuildingEditOp.RECOLOUR}', at: ${at}, colour: '${edit.colour}', note: ${note} },`;
    case BuildingEditOp.ROTATE:
      return `{ op: '${BuildingEditOp.ROTATE}', at: ${at}, degrees: ${edit.degrees}, note: ${note} },`;
    case BuildingEditOp.ADD: {
      const colour = edit.colour ? `, colour: '${edit.colour}'` : '';
      return `{ op: '${BuildingEditOp.ADD}', at: ${at}, w: ${edit.w}, d: ${edit.d}, h: ${edit.h}${colour}, note: ${note} },`;
    }
    default:
      return `{ op: '${BuildingEditOp.TRANSLATE}', at: ${at}, dx: ${edit.dx}, dz: ${edit.dz}, note: ${note} },`;
  }
}

const MAX_SHIFT_M = 500; // a move further than this is a typo, not a fix
const MAX_NOTE = 200;
const MAX_HOUSE_M = 60; // the widest and deepest a house can be
const MAX_WALL_M = 30;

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
  const hex = typeof e.colour === 'string' && /^#[0-9a-f]{6}$/i.test(e.colour);
  if (e.op === BuildingEditOp.RECOLOUR) {
    if (!hex) throw new Error('colour is #rrggbb');
    return { op: BuildingEditOp.RECOLOUR, at, colour: e.colour as string, note: e.note };
  }
  if (e.op === BuildingEditOp.TRANSLATE) {
    if (!finite(e.dx) || !finite(e.dz)) throw new Error('dx and dz are numbers');
    if (Math.abs(e.dx as number) > MAX_SHIFT_M || Math.abs(e.dz as number) > MAX_SHIFT_M)
      throw new Error(`a move is at most ${MAX_SHIFT_M} m`);
    return { op: BuildingEditOp.TRANSLATE, at, dx: e.dx as number, dz: e.dz as number, note: e.note };
  }
  if (e.op === BuildingEditOp.ROTATE) {
    if (!finite(e.degrees) || Math.abs(e.degrees as number) > 360) throw new Error('degrees is a turn of at most 360');
    return { op: BuildingEditOp.ROTATE, at, degrees: e.degrees as number, note: e.note };
  }
  if (e.op === BuildingEditOp.ADD) {
    const size = (v: unknown, max: number) => finite(v) && (v as number) >= 2 && (v as number) <= max;
    if (!size(e.w, MAX_HOUSE_M) || !size(e.d, MAX_HOUSE_M)) throw new Error(`w and d are 2 to ${MAX_HOUSE_M} m`);
    if (!size(e.h, MAX_WALL_M)) throw new Error(`h is 2 to ${MAX_WALL_M} m`);
    if (e.colour !== undefined && !hex) throw new Error('colour is #rrggbb');
    const colour = e.colour === undefined ? undefined : (e.colour as string);
    return { op: BuildingEditOp.ADD, at, w: e.w as number, d: e.d as number, h: e.h as number, colour, note: e.note };
  }
  throw new Error('op is recolour, translate, rotate or add');
}

/** The source with the edit's line inserted just above BUILDER_MARKER, indented like the list. Throws when the marker is gone. */
export function insertBuildingEdit(source: string, edit: BuildingEdit): string {
  // the marker's line inside the list, with its indent; the bare text also appears in the constant that names it
  const marker = source.indexOf(`  ${BUILDER_MARKER}`);
  if (marker < 0) throw new Error('edits.ts has no builder marker');
  const lineStart = source.lastIndexOf('\n', marker) + 1;
  return source.slice(0, lineStart) + `  ${editLine(edit)}\n` + source.slice(lineStart);
}

/** Inserts several edits, in order, above the marker: the whole save is one write. */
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
 * Adds an edit to the pending list of a builder session. A second move of the same house adds to its offset, a second
 * colour replaces the first, turns add up, and a move or turn that comes back to nothing is dropped, so the saved file
 * shows the net change only. A new house is always its own entry.
 */
export function mergePendingEdit(pending: readonly BuildingEdit[], edit: BuildingEdit): BuildingEdit[] {
  if (edit.op === BuildingEditOp.ADD) return [...pending, edit];
  const same = (e: BuildingEdit) => e.op === edit.op && e.at[0] === edit.at[0] && e.at[1] === edit.at[1];
  const prev = pending.find(same);
  if (!prev) return [...pending, edit];
  if (edit.op === BuildingEditOp.RECOLOUR) return pending.map(e => (e === prev ? edit : e));
  if (edit.op === BuildingEditOp.ROTATE) {
    // to 0.01°, so the sums stay tidy in the saved file
    const degrees = Math.round(wrapDegrees((prev as { degrees: number }).degrees + edit.degrees) * 100) / 100;
    if (degrees === 0) return pending.filter(e => e !== prev);
    return pending.map(e => (e === prev ? { ...edit, degrees } : e));
  }
  const old = prev as Extract<BuildingEdit, { op: typeof BuildingEditOp.TRANSLATE }>;
  const dx = old.dx + edit.dx;
  const dz = old.dz + edit.dz;
  if (dx === 0 && dz === 0) return pending.filter(e => e !== prev);
  return pending.map(e => (e === prev ? { ...old, dx, dz } : e));
}
