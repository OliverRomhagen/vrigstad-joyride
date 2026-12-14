// The places in the scene: a ring on the ground and a spinning gem over each one, a yellow door on each safehouse, the kiosk building on Torget,
// and Skroten's ring, wide enough for a car (its yard is render/skroten.ts).
// Moved from src/game/main.ts (#177); main.ts passes in the scene, the height lookup and the shared box geometry and paint.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { type Door, KIOSK, type Places } from '#game/places';
import { INK_FLAG } from './ink-flag';
import { PLINTH_OUT_M } from './world-meshes';

const SAFE_COLOUR = 0x4fd27a,
  KIOSK_COLOUR = 0xf2c230;
/** Skroten's rings, on the yard and on the workshop's lift (sRGB). */
export const SKROT_COLOUR = 0xd2692f;
/** A place's see-through ring; the workshop lift's ring is made from it too, so the rings stay alike when one is retuned. */
export const ringMaterial = (colour: number) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour).convertSRGBToLinear(),
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
const SKROT_RING_SCALE = 3; // Skroten's ring is this much wider than the others, round a car
const GEM_SPIN = 1.6; // rad/s
const WHITE = '#e8e2d2',
  RED = '#c8372d',
  YELLOW = '#f2c230',
  PLINTH = '#5b5d5b'; // the houses' plinth and stoop (world-meshes.ts)

/** What the places' meshes read from the rest of the game. */
export interface PlaceMeshDeps {
  scene: THREE.Scene;
  places: Pick<Places, 'list' | 'doors'>;
  heightAt(x: number, z: number): number;
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material; // vertex colours
  glass: string;
}

/** The meshes of the places; `update` spins the gems. */
export class PlaceMeshes {
  private readonly gems: THREE.Mesh[] = [];

  constructor(g: PlaceMeshDeps) {
    const { scene, heightAt, boxGeo, paintMat } = g;
    const ringGeo = new THREE.RingGeometry(0.95, 1.25, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const gemGeo = new THREE.OctahedronGeometry(0.42);
    let doorI = 0;
    for (const p of g.places.list) {
      // each building goes in just before its ring and gem
      if (p.kind === 'safe') scene.add(door(g.places.doors[doorI++], heightAt, boxGeo, paintMat));
      else if (p.kind === 'kiosk') scene.add(kiosk(heightAt, boxGeo, paintMat, g.glass));
      const mat = ringMaterial(p.kind === 'safe' ? SAFE_COLOUR : p.kind === 'kiosk' ? KIOSK_COLOUR : SKROT_COLOUR);
      const y = heightAt(p.x, p.z),
        ring = new THREE.Mesh(ringGeo, mat),
        gem = new THREE.Mesh(gemGeo, mat);
      ring.position.set(p.x, y + 0.4, p.z);
      if (p.kind === 'skrot') ring.scale.setScalar(SKROT_RING_SCALE);
      gem.position.set(p.x, y + 3.6, p.z);
      scene.add(ring, gem);
      this.gems.push(gem);
    }
  }

  update(dt: number) {
    for (const gem of this.gems) gem.rotation.y += dt * GEM_SPIN;
  }
}

function door(d: Door, heightAt: PlaceMeshDeps['heightAt'], boxGeo: PlaceMeshDeps['boxGeo'], paintMat: THREE.Material) {
  // the houses' own front door (world-meshes.ts): a white frame 1.2 m wide, a 1.0 × 2.1 m door and a stoop in the plinth's
  // grey; the safehouse's door stays yellow, so it can be told from the rest. Centred on the wall line, so each box stands
  // out half its depth: the frame 4.5 cm and the door 6.5 cm past the wall, the plinth's 8 cm, the stoop 50 cm
  const out = (cm: number) => 2 * (PLINTH_OUT_M + cm / 100);
  const m = new THREE.Mesh(
    boxGeo([
      [1.2, 2.25, out(3), 0, 1.125, 0, WHITE],
      [1.0, 2.1, out(5), 0, 1.05, 0, YELLOW],
      [1.6, 0.18, 2 * 0.5, 0, 0.09, 0, PLINTH],
    ]),
    paintMat,
  );
  m.position.set(d.mx, heightAt(d.mx, d.mz), d.mz);
  m.rotation.y = Math.atan2(d.nx, d.nz);
  m.userData[INK_FLAG] = true;
  return m;
}

function kiosk(
  heightAt: PlaceMeshDeps['heightAt'],
  boxGeo: PlaceMeshDeps['boxGeo'],
  paintMat: THREE.Material,
  glass: string,
) {
  const { x, z } = KIOSK;
  const m = new THREE.Mesh(
    boxGeo([
      [KIOSK.w, KIOSK.heightM, KIOSK.d, 0, KIOSK.heightM / 2, 0, WHITE],
      [3.5, 0.18, 3, 0, 2.39, 0.25, RED],
      [1.9, 0.9, 0.06, 0, 1.55, 1.1, glass],
      [2.2, 0.1, 0.5, 0, 1.05, 1.3, '#7a4a3c'],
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
