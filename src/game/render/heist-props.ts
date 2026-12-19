// The night heist's props (?lab=heist, #1722): the vault set into the back wall of Gamla Bankgården, its door swung open
// on a small lit case with Ängeln in it, and the crosser waiting on Ägostigen, a faint ring round it once you have Ängeln. Reads the heist, never writes
// it. Where they stand is in ../sim/bank-heist.ts.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import type { BoxPart } from '../box-part';
import { BIKE, VAULT } from '../sim/bank-heist';
import { HeistPhase, type HeistPlan, type HeistState, heistRunning, lootInPlace } from '../sim/heist';
import { glowDot } from './car-glow';
import { INK_FLAG } from './ink-flag';

const STEEL = '#5a5f63',
  STEEL_LIGHT = '#7a8085',
  /** the vault's inside, behind the open door: a warm brown, drawn unlit, so the lamp seems to light it */
  VAULT_BACK = '#4a3a22',
  BRASS = '#b08d3c',
  WALNUT = '#4a3324', // the case's plinth, as a museum's
  /** Ängeln, an old gilt bookmark, and the little lamp in the case's lid: drawn unlit, so they read as lit in the dark */
  GILT = '#ffd27a',
  CASE_LAMP = '#ffe9bd',
  /** the exit's ring: the same gold, faint */
  RING = '#ffd27a',
  TYRE = '#1c1c1c',
  PLASTIC = '#e3e3e0', // the crosser's white plastics and its blue frame
  FRAME = '#2a4d9b',
  CHROME = '#9a9a9a';
/** the exit ring's inner and outer radius (m), and how see-through it is (0 … 1 opaque) */
const RING_IN_M = 3.2,
  RING_OUT_M = 3.5,
  RING_OPACITY = 0.3;
/** the case lamp's glow: a faint additive sprite this wide (m), this strong (0 … 1), at the case (local m) */
const GLOW_M = 1.2,
  GLOW_OPACITY = 0.35,
  GLOW_AT: readonly [x: number, y: number, z: number] = [0, 1.1, -0.7];

/**
 * The vault, built facing local −z (out of the wall): the steel frame in the wall, its hollow, the door swung open to the
 * left, and a plinth in front with a case of four posts (its back and the case's lit lid are drawn apart, unlit).
 */
function vault(): BoxPart[] {
  const parts: BoxPart[] = [
    [1.3, 1.7, 0.3, 0, 0.85, 0, STEEL],
    [0.12, 1.1, 0.9, -0.62, 0.95, -0.6, STEEL_LIGHT],
    [0.04, 0.3, 0.3, -0.7, 1.0, -0.7, BRASS],
    [0.5, 0.9, 0.5, 0, 0.45, -0.7, WALNUT],
  ];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) parts.push([0.03, 0.34, 0.03, sx * 0.2, 1.07, -0.7 + sz * 0.2, BRASS]);
  return parts;
}

/** The crosser, a few boxes facing local −z: two wheels, the fork, the frame and tank, the seat, the bars and a fender. */
function bike(): BoxPart[] {
  return [
    [0.1, 0.62, 0.62, 0, 0.31, -0.7, TYRE],
    [0.1, 0.62, 0.62, 0, 0.31, 0.7, TYRE],
    [0.06, 0.55, 0.06, 0, 0.62, -0.66, CHROME],
    [0.2, 0.3, 0.9, 0, 0.72, -0.05, FRAME],
    [0.24, 0.12, 0.4, 0, 0.92, -0.3, PLASTIC],
    [0.24, 0.08, 0.7, 0, 0.92, 0.3, TYRE],
    [0.7, 0.04, 0.04, 0, 1.02, -0.6, TYRE],
    [0.14, 0.04, 0.5, 0, 0.74, -0.82, PLASTIC],
  ];
}

export interface HeistPropsDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material;
  plan: HeistPlan;
  /** makes the glow's canvas */
  doc: Pick<Document, 'createElement'>;
}

export class HeistProps {
  private readonly loot: THREE.Mesh;
  private readonly glow: THREE.Sprite;
  private readonly ring: THREE.Mesh;
  private readonly bike: THREE.Mesh;

  constructor(g: HeistPropsDeps) {
    const { scene, groundAt, boxGeo, paintMat, plan, doc } = g;
    const safe = new THREE.Mesh(boxGeo(vault()), paintMat),
      // not tone mapped, so the gilt and the lamp keep their colour at night
      unlit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    safe.position.set(VAULT.x, groundAt(VAULT.x, VAULT.z), VAULT.z);
    safe.rotation.y = -VAULT.h; // local −z turned to face VAULT.h
    safe.castShadow = safe.receiveShadow = true;
    safe.userData[INK_FLAG] = true; // inked, as the places are
    scene.add(safe);
    safe.add(
      new THREE.Mesh(
        boxGeo([
          [0.9, 1.1, 0.04, 0, 0.95, -0.16, VAULT_BACK],
          [0.44, 0.03, 0.44, 0, 1.25, -0.7, CASE_LAMP],
        ]),
        unlit,
      ),
    );
    // the bookmark, standing up in the case: a gilt strip and its tassel
    this.loot = new THREE.Mesh(
      boxGeo([
        [0.08, 0.28, 0.01, 0, 1.09, -0.7, GILT],
        [0.012, 0.05, 0.012, 0, 0.925, -0.7, GILT],
      ]),
      unlit,
    );
    safe.add(this.loot);
    // the lamp's glow round the case, while Ängeln lies in it: a sprite, no light, so it costs one draw
    this.glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowDot(doc),
        color: col(CASE_LAMP),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: GLOW_OPACITY,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.glow.position.set(...GLOW_AT);
    this.glow.scale.setScalar(GLOW_M);
    safe.add(this.glow);
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(RING_IN_M, RING_OUT_M, 48),
      new THREE.MeshBasicMaterial({
        color: col(RING),
        transparent: true,
        opacity: RING_OPACITY,
        depthWrite: false,
        // drawn over the road it lies on, as the blob shadows are (models.ts)
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -6,
      }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.set(plan.exit.x, groundAt(plan.exit.x, plan.exit.z) + 0.06, plan.exit.z);
    this.ring.visible = false;
    scene.add(this.ring);
    this.bike = new THREE.Mesh(boxGeo(bike()), paintMat);
    this.bike.position.set(BIKE.x, groundAt(BIKE.x, BIKE.z), BIKE.z);
    this.bike.rotation.y = -BIKE.h;
    this.bike.castShadow = true;
    this.bike.userData[INK_FLAG] = true;
    this.bike.visible = false;
    scene.add(this.bike);
  }

  /** Once a frame: Ängeln shows in its case while it lies there, the bike waits while the heist runs, and its ring shows once you carry Ängeln. */
  update(s: Readonly<HeistState>) {
    this.loot.visible = this.glow.visible = lootInPlace(s);
    this.ring.visible = s.phase === HeistPhase.CARRYING;
    this.bike.visible = heistRunning(s);
  }
}
