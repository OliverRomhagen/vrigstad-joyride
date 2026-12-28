// The places' buildings in the scene: a yellow door on each safehouse, and the measures of the kiosk's hatches in Torggrillen, which render/landmarks-works.ts draws. Their rings and
// icons are marks (render/mark-meshes.ts), and Skroten's yard is render/skroten.ts.
// Moved from src/game/main.ts (#177); main.ts passes in the scene, the height lookup and the shared box geometry and paint.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { type Door, KIOSK, type Places } from '#game/places';
import { DOOR_FRAME_TOP_M, DOOR_FRAME_W_M, DOOR_H_M, DOOR_W_M, STOOP_OUT_M, STOOP_W_M } from '#world/building-doors';
import { PLINTH_TOP_M } from '#world/buildings';
import {
  DOOR_FRAME_OUT_M,
  DOOR_LEAF_OUT_M,
  HOUSE_PLINTH,
  HOUSE_WHITE,
  STOOP_DROP_M,
  STOOP_SINK_M,
} from './house-meshes';
import { INK_FLAG } from './ink-flag';

const YELLOW = '#f2c230';

/** What the places' buildings read from the rest of the game. */
export interface PlaceMeshDeps {
  scene: THREE.Scene;
  places: Pick<Places, 'list'>;
  heightAt(x: number, z: number): number; // the terrain, which the doors stand on
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material; // vertex colours
}

/** Builds the places' buildings, once. */
export function placeBuildings(g: PlaceMeshDeps) {
  const { scene, heightAt, boxGeo, paintMat } = g;
  for (const p of g.places.list) {
    if (p.door && p.outline) scene.add(door(p.door, p.outline, heightAt, boxGeo, paintMat));
  }
}

function door(
  d: Door,
  outline: readonly number[],
  heightAt: PlaceMeshDeps['heightAt'],
  boxGeo: PlaceMeshDeps['boxGeo'],
  paintMat: THREE.Material,
) {
  // the houses' own front door (world-meshes.ts), from the same numbers: it starts at the plinth's top, PLINTH_TOP_M over
  // the highest ground under the house, and its stoop runs from there down to the ground. The safehouse's door stays
  // yellow, so it can be told from the rest. Each box is centred on the wall line, so it stands out half its depth
  let hi = -Infinity;
  for (let i = 0; i < outline.length; i += 2) hi = Math.max(hi, heightAt(outline[i], outline[i + 1]));
  const py = hi + PLINTH_TOP_M,
    frameH = DOOR_H_M + DOOR_FRAME_TOP_M,
    low = Math.min(heightAt(d.mx + d.nx * STOOP_OUT_M, d.mz + d.nz * STOOP_OUT_M), py - STOOP_DROP_M) - STOOP_SINK_M,
    stoopH = py - low;
  const m = new THREE.Mesh(
    boxGeo([
      [DOOR_FRAME_W_M, frameH, 2 * DOOR_FRAME_OUT_M, 0, frameH / 2, 0, HOUSE_WHITE],
      [DOOR_W_M, DOOR_H_M, 2 * DOOR_LEAF_OUT_M, 0, DOOR_H_M / 2, 0, YELLOW],
      [STOOP_W_M, stoopH, 2 * STOOP_OUT_M, 0, -stoopH / 2, 0, HOUSE_PLINTH],
    ]),
    paintMat,
  );
  m.position.set(d.mx, py, d.mz);
  m.rotation.y = Math.atan2(d.nx, d.nz);
  m.userData[INK_FLAG] = true;
  return m;
}

/** The kiosk's hatch and counter, over the house's base and from its middle (m), in its own frame, where the hatch faces +z: where the keeper stands (render/kiosk-keeper.ts). */
export const KIOSK_HATCH = {
  w: 1.9, // the window's width, and the opening's
  bottomM: 1.1, // the counter's top, so the booth's sill and the counter are one surface
  topM: 2.0,
  depthM: 0.55, // how far the booth behind the open hatch reaches in
  counterTopM: 1.1,
  counterFrontZ: KIOSK.d / 2 + 0.45,
} as const;
/** The secret hatch in the kiosk's back wall (m; it faces -z): small, at her face, and a niche behind it she stands in
 * on her night side (render/kiosk-keeper.ts). Its panel slides up into the wall over it. */
export const KIOSK_BACK_HATCH = {
  w: 0.7,
  bottomM: 1.3,
  topM: 1.8,
  depthM: 0.6,
} as const;
