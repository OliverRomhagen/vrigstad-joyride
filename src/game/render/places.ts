// The places in the scene: a mark ring on the ground (render/ground-ring.ts) and a spinning gem over each one, a yellow door on each safehouse, the kiosk building on Torget,
// and Skroten's ring, wide enough for a car (its yard is render/skroten.ts).
// Moved from src/game/main.ts (#177); main.ts passes in the scene, the height lookup and the shared box geometry and paint.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { type Door, KIOSK, type Places } from '#game/places';
import { DOOR_FRAME_TOP_M, DOOR_FRAME_W_M, DOOR_H_M, DOOR_W_M, STOOP_W_M } from '#world/building-doors';
import { PLINTH_TOP_M } from '#world/buildings';
import { col } from '#world/three-legacy';
import { groundRing, MARK_RING_HIGH_LIFT_M, markRingMaterial } from './ground-ring';
import {
  DOOR_FRAME_OUT_M,
  DOOR_LEAF_OUT_M,
  HOUSE_PLINTH,
  HOUSE_WHITE,
  STOOP_DROP_M,
  STOOP_OUT_M,
  STOOP_SINK_M,
} from './house-meshes';
import { INK_FLAG } from './ink-flag';

const SAFE_COLOUR = 0x4fd27a,
  KIOSK_COLOUR = 0xf2c230;
/** Skroten's rings, on the yard and on the workshop's lift (sRGB). */
export const SKROT_COLOUR = 0xd2692f;
/** a place's see-through gem, over its ring */
const gemMaterial = (colour: number) =>
  new THREE.MeshBasicMaterial({ color: col(colour), transparent: true, opacity: 0.9, depthWrite: false }); // one side only, so a little more solid than the old two-sided 0.8
const RING_R_M = 1.25; // a place's ring, round where you stand to use it (the reach, REACH_M in game/places.ts, is a little wider)
const SKROT_RING_SCALE = 3; // Skroten's ring is this much wider than the others, round a car
const GEM_SPIN = 1.6; // rad/s
const WHITE = '#e8e2d2',
  RED = '#c8372d',
  YELLOW = '#f2c230';

/** What the places' meshes read from the rest of the game. */
export interface PlaceMeshDeps {
  scene: THREE.Scene;
  places: Pick<Places, 'list'>;
  heightAt(x: number, z: number): number; // the terrain, which the doors, the kiosk and the gems stand on
  groundAt(x: number, z: number): number; // what is walked on, roads and pavements included, which the rings lie on
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material; // vertex colours
}

/** The meshes of the places; `update` spins the gems. */
export class PlaceMeshes {
  private readonly gems: THREE.Mesh[] = [];

  constructor(g: PlaceMeshDeps) {
    const { scene, heightAt, boxGeo, paintMat } = g;
    const gemGeo = new THREE.OctahedronGeometry(0.42);
    for (const p of g.places.list) {
      // each building goes in just before its ring and gem
      if (p.door && p.outline) scene.add(door(p.door, p.outline, heightAt, boxGeo, paintMat));
      else if (p.kind === 'kiosk') scene.add(kiosk(heightAt, boxGeo, paintMat));
      const colour = p.kind === 'safe' ? SAFE_COLOUR : p.kind === 'kiosk' ? KIOSK_COLOUR : SKROT_COLOUR,
        r = p.kind === 'skrot' ? RING_R_M * SKROT_RING_SCALE : RING_R_M,
        ring = groundRing(
          p.x,
          p.z,
          r,
          markRingMaterial(colour),
          g.groundAt,
          p.kind === 'skrot' ? MARK_RING_HIGH_LIFT_M : undefined,
        ),
        gem = new THREE.Mesh(gemGeo, gemMaterial(colour));
      gem.position.set(p.x, heightAt(p.x, p.z) + 3.6, p.z);
      scene.add(ring, gem);
      this.gems.push(gem);
    }
  }

  update(dt: number) {
    for (const gem of this.gems) gem.rotation.y += dt * GEM_SPIN;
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

/** The kiosk's hatch and counter, from its middle (m; the hatch faces +z): where the keeper stands (render/kiosk-keeper.ts). */
export const KIOSK_HATCH = {
  w: 1.9, // the window's width, and the opening's
  bottomM: 1.1, // the counter's top, so the booth's sill and the counter are one surface
  topM: 2.0,
  depthM: 0.55, // how far the booth behind the open hatch reaches in
  counterTopM: 1.1,
  counterFrontZ: 1.55,
} as const;
/** The secret hatch in the kiosk's back wall (m; it faces -z): small, at her face, and a niche behind it she stands in
 * on her night side (render/kiosk-keeper.ts). Its panel slides up into the wall over it, which is just tall enough. */
export const KIOSK_BACK_HATCH = {
  w: 0.7,
  bottomM: 1.3,
  topM: 1.8,
  depthM: 0.6,
} as const;
const KIOSK_INSIDE = '#b9ad97'; // the booth's back wall: the kiosk's white, a shade in from the light

// the kiosk's walls, open at the hatch: a booth behind it for the keeper, and a niche behind the secret hatch in the
// back wall. Full-height columns down its sides, and the boxes round each opening
// only as wide as it: the ink draws a line where one box's edge meets another's face, so a box as wide as the wall
// would rule a line across it at the opening's sill and lintel, and give the secret hatch away.
function kioskWalls(): BoxPart[] {
  const { w, d, heightM: h } = KIOSK,
    { w: hw, bottomM: lo, topM: hi, depthM: dz } = KIOSK_HATCH,
    { w: bw, bottomM: blo, topM: bhi, depthM: bdz } = KIOSK_BACK_HATCH,
    side = (w - hw) / 2, // the columns either side of the front hatch, the kiosk's whole depth
    backSide = (hw - bw) / 2, // and inside them, either side of the back hatch, the niche's depth
    front = d / 2 - dz / 2, // the middle of the boxes round the front opening
    back = -d / 2 + bdz / 2; // and round the back one
  return [
    ...[-1, 1].map((s): BoxPart => [side, h, d, (s * (hw + side)) / 2, h / 2, 0, WHITE]),
    [hw, h, d - dz - bdz, 0, h / 2, (bdz - dz) / 2, WHITE], // between the booth and the niche
    [hw, lo, dz, 0, lo / 2, front, WHITE], // under the counter
    [hw, h - hi, dz, 0, (h + hi) / 2, front, WHITE], // over the hatch
    [hw, hi - lo, 0.02, 0, (lo + hi) / 2, d / 2 - dz + 0.01, KIOSK_INSIDE],
    ...[-1, 1].map((s): BoxPart => [backSide, h, bdz, (s * (bw + backSide)) / 2, h / 2, back, WHITE]),
    [bw, blo, bdz, 0, blo / 2, back, WHITE], // under the back hatch
    [bw, h - bhi, bdz, 0, (h + bhi) / 2, back, WHITE], // over it, where it slides up into
    [bw, bhi - blo, 0.02, 0, (blo + bhi) / 2, -d / 2 + bdz - 0.01, KIOSK_INSIDE],
  ];
}

function kiosk(heightAt: PlaceMeshDeps['heightAt'], boxGeo: PlaceMeshDeps['boxGeo'], paintMat: THREE.Material) {
  const { x, z } = KIOSK;
  const m = new THREE.Mesh(
    boxGeo([
      ...kioskWalls(),
      [3.5, 0.18, 3, 0, 2.39, 0.25, RED],
      [2.2, 0.1, 0.5, 0, 1.052, 1.3, '#7a4a3c'], // the counter, 2 mm over the booth's sill, whose top it overlaps: no z-fight
      [2.4, 0.5, 0.1, 0, 2.75, 1.2, YELLOW],
      [0.5, 2.3, 0.04, -1.25, 1.15, 1.1, RED],
      [0.5, 2.3, 0.04, 1.25, 1.15, 1.1, RED],
    ]),
    paintMat,
  );
  m.position.set(x, heightAt(x, z), z);
  m.castShadow = true;
  m.userData[INK_FLAG] = true;
  return m;
}
