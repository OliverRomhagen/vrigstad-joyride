// Builder edits (#779): fixes to the village made with the dev-mode builder and kept in the repo, applied to the base data
// before the game and the map read it. Mapping it in OSM is the better fix for anything OSM can say; an entry here says
// what isn't in OSM yet. The edit list itself arrives with the slice that reads it (#779, slice 2).
import type { Building, WorldData } from './data';

/** A building is named by where its base footprint's centre is, to half a metre (the data has no building ids yet). */
export type BuildingEdit =
  | { op: 'recolour'; at: readonly [number, number]; colour: string; note: string }
  | { op: 'translate'; at: readonly [number, number]; dx: number; dz: number; note: string };

/** The builder's saved edits. Ships empty: an entry comes from the dev-mode builder, through a PR. */
export const BUILDING_EDITS: readonly BuildingEdit[] = [];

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
