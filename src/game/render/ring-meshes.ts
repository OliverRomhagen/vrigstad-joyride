// The ring course's hoops (#2068, lab rc): one instanced mesh, so the whole course is one draw call. Red and white as
// the RC plane's trim, they hang upright where the course says, each facing the way it is flown. While you fly the
// plane the ring to fly through next is lit gold, the ones behind you go grey, and a ring missed flashes red for a
// moment: slowly (two flashes a second), and held steady for someone who asked for less motion. They are signals, so
// they read at any hour: unlit (MeshBasicMaterial, which the toon style leaves as it is), with a light from above
// baked into each face, so a hoop keeps its shape and its facets at noon and at midnight alike. Reads the run, never
// writes it; the rules are in sim/ring-course.ts.
import * as THREE from 'three';
import type { Ring } from '#game/sim/ring-course';
import { col } from '#world/three-legacy';

/** m across the hoop's tube: chunky as a toy's, so a ring reads at 100 m */
const TUBE_M = 0.45;
/** how many faces round the tube and round the hoop: few, each shaded flat, for the toys' faceted look */
const TUBE_SIDES = 8,
  HOOP_SIDES = 36;
/** s a missed ring flashes, and flashes a second while it does (under three: ACCESSIBILITY.md) */
const MISS_FLASH_S = 1.2,
  MISS_FLASHES_PER_S = 2;

const WAITING = col('#d8262c'), // a ring of the course, before it's your next
  NEXT = col('#f2c230'), // the ring to fly through next: the plane's wing yellow
  PASSED = col('#6b7078'), // behind you this run: dim, unlit as it is, at night too
  MISSED = col('#ff3b30');
/** the baked light on a face: SHADE_LOW facing straight down, 1 facing up, as a sky over it would light it */
const SHADE_LOW = 0.62;

export class RingMeshes {
  private readonly mesh: THREE.InstancedMesh;
  private readonly count: number;
  private flashRing = -1;
  private flashUntilS = 0;
  // what the colours were last set for: they are written only when one of these changes
  private shownNext = -2;
  private shownFlash = -2;
  private shownFlashOn = false;

  /**
   * Hangs `rings` in `scene`, their centres `y` m over the ground under them. `calmMotion` says whether the player asked
   * for less motion, read as a miss flashes.
   */
  constructor(
    scene: THREE.Scene,
    rings: readonly Ring[],
    groundAt: (x: number, z: number) => number,
    private readonly calmMotion: () => boolean,
  ) {
    this.count = rings.length;
    // one geometry for every ring: their radii are the course's, so a ring of another size is scaled from the first
    const r0 = rings[0]?.radiusM ?? 1,
      geo = shadedHoop(r0),
      mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, rings.length));
    this.mesh.count = rings.length;
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      p = new THREE.Vector3(),
      s = new THREE.Vector3();
    rings.forEach((r, k) => {
      // the torus lies in its own xy plane, facing +z: turned about y by −h it faces the way the ring is flown (h 0 north)
      q.setFromEuler(e.set(0, -r.h, 0));
      const k0 = r.radiusM / r0;
      m.compose(p.set(r.x, groundAt(r.x, r.z) + r.y, r.z), q, s.set(k0, k0, k0));
      this.mesh.setMatrixAt(k, m);
      this.mesh.setColorAt(k, WAITING);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    // the course spans Torget and more: its bounds are worked out once, as the rings never move
    this.mesh.computeBoundingSphere();
    scene.add(this.mesh);
  }

  /** Flashes ring `k`, which was just missed, from `nowS` (s, the frame clock). */
  flash(k: number, nowS: number) {
    this.flashRing = k;
    this.flashUntilS = nowS + MISS_FLASH_S;
  }

  /**
   * Colours the rings for this frame: `next` is the ring to fly through next and those before it are behind you, while
   * `flying`; otherwise every ring waits. `nowS` is the frame clock (s), for a miss's flash.
   */
  draw(next: number, flying: boolean, nowS: number) {
    let flashing = -1,
      flashOn = false;
    if (this.flashRing >= 0 && nowS < this.flashUntilS) {
      flashing = this.flashRing;
      // calm: held red for the flash's time, not blinking
      flashOn = this.calmMotion() || Math.floor((this.flashUntilS - nowS) * MISS_FLASHES_PER_S * 2) % 2 === 0;
    } else this.flashRing = -1;
    const shownNext = flying ? next : -1;
    if (shownNext === this.shownNext && flashing === this.shownFlash && flashOn === this.shownFlashOn) return;
    this.shownNext = shownNext;
    this.shownFlash = flashing;
    this.shownFlashOn = flashOn;
    for (let k = 0; k < this.count; k++) {
      const c =
        k === flashing && flashOn ? MISSED : !flying ? WAITING : k === next ? NEXT : k < next ? PASSED : WAITING;
      this.mesh.setColorAt(k, c);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** Takes the rings out of the scene and frees their geometry and material: the lab's code is done with them. */
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}

/**
 * One hoop of radius `r` m, a face at a time (no shared corners), each face's colour the light from above on it, so the
 * unlit material draws it shaded and faceted.
 */
function shadedHoop(r: number) {
  const indexed = new THREE.TorusGeometry(r, TUBE_M / 2, TUBE_SIDES, HOOP_SIDES),
    geo = indexed.toNonIndexed();
  indexed.dispose();
  geo.computeVertexNormals(); // without shared corners, each face's own normal
  const normal = geo.getAttribute('normal'),
    shades = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    const shade = SHADE_LOW + (1 - SHADE_LOW) * (normal.getY(i) * 0.5 + 0.5);
    shades[i * 3] = shades[i * 3 + 1] = shades[i * 3 + 2] = shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  return geo;
}
