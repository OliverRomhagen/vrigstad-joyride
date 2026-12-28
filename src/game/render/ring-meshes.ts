// A course's rings (#2068, lab rc): one instanced mesh, so the whole course is one draw call. Red as the RC plane's
// trim, hoops hang upright where the course says, each facing the way it is flown; a course of gates on the ground
// (GateLook.CONES, the RC car's) has a pair of cones each with a chalk line between them instead, as a kid marks a
// track: two instanced meshes, the cones and the lines, so a cone stays a cone's size at any gate's width. While you fly the
// plane the ring to fly through next is lit gold, the ones behind you go grey, and a ring missed flashes red for a
// moment: slowly (two flashes a second), and held steady for someone who asked for less motion. They are signals, so
// they read at any hour: unlit (MeshBasicMaterial, which the toon style leaves as it is), with a light from above
// baked into each face, so a hoop keeps its shape and its facets at noon and at midnight alike. Reads the run, never
// writes it; the rules are in sim/ring-course.ts.
import * as THREE from 'three';
import { GateLook, type Ring } from '#game/sim/ring-course';
import { col } from '#world/three-legacy';

/** m across the hoop's tube: chunky as a toy's, so a ring reads at 100 m */
const TUBE_M = 0.45;
/** a gate's cone: m across its foot and m tall, a toy track's, and how many faces round it */
const CONE_FOOT_M = 0.16,
  CONE_TALL_M = 0.24,
  CONE_SIDES = 6;
/** the chalk line between a gate's cones: m wide, and m over the ground, so it doesn't flicker in it */
const CHALK_WIDE_M = 0.06,
  CHALK_UP_M = 0.015;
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

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _a = new THREE.Vector3();

// `geo` as `count` of the course's marks, unlit and coloured each on its own
function instanced(geo: THREE.BufferGeometry, count: number) {
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }), Math.max(1, count));
  mesh.count = count;
  return mesh;
}

/** One instanced mesh of the course's, and how many of its instances each ring has: a gate's two cones, its one line. */
interface Part {
  mesh: THREE.InstancedMesh;
  perRing: number;
}

export class RingMeshes {
  private readonly parts: Part[];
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
    look: GateLook = GateLook.HOOP,
  ) {
    this.count = rings.length;
    this.parts = look === GateLook.CONES ? this.gates(rings, groundAt) : this.hoops(rings, groundAt);
    for (const { mesh } of this.parts) {
      for (let k = 0; k < rings.length; k++) this.colour(k, WAITING);
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      // the course spans Torget and more: its bounds are worked out once, as the rings never move
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
  }

  // one geometry for every hoop: their radii are the course's, so a ring of another size is scaled from the first
  private hoops(rings: readonly Ring[], groundAt: (x: number, z: number) => number): Part[] {
    const r0 = rings[0]?.radiusM ?? 1,
      mesh = instanced(shadedHoop(r0), rings.length);
    rings.forEach((r, k) => {
      // the torus lies in its own xy plane, facing +z: turned about y by −h it faces the way the ring is flown (h 0 north)
      _q.setFromEuler(_e.set(0, -r.h, 0, 'XYZ'));
      const k0 = r.radiusM / r0;
      mesh.setMatrixAt(k, _m.compose(_p.set(r.x, groundAt(r.x, r.z) + r.y, r.z), _q, _s.set(k0, k0, k0)));
    });
    return [{ mesh, perRing: 1 }];
  }

  // a cone at each end of a gate, each on the ground under it, and the line between them laid from one foot to the
  // other, so it lies on a slope as the cones stand
  private gates(rings: readonly Ring[], groundAt: (x: number, z: number) => number): Part[] {
    const cones = instanced(shadedCone(), rings.length * 2),
      lines = instanced(shadedLine(), rings.length);
    rings.forEach((r, k) => {
      _q.setFromEuler(_e.set(0, -r.h, 0, 'XYZ'));
      // across the way it is driven: the gate's x, as the hoop's plane is
      _a.set(r.radiusM, 0, 0).applyQuaternion(_q);
      const yLeft = groundAt(r.x - _a.x, r.z - _a.z),
        yRight = groundAt(r.x + _a.x, r.z + _a.z);
      _s.set(1, 1, 1);
      cones.setMatrixAt(2 * k, _m.compose(_p.set(r.x - _a.x, yLeft, r.z - _a.z), _q, _s));
      cones.setMatrixAt(2 * k + 1, _m.compose(_p.set(r.x + _a.x, yRight, r.z + _a.z), _q, _s));
      const tilt = Math.atan2(yRight - yLeft, 2 * r.radiusM);
      _q.setFromEuler(_e.set(0, -r.h, tilt, 'YXZ'));
      lines.setMatrixAt(
        k,
        _m.compose(_p.set(r.x, (yLeft + yRight) / 2, r.z), _q, _s.set(Math.hypot(2 * r.radiusM, yRight - yLeft), 1, 1)),
      );
    });
    return [
      { mesh: cones, perRing: 2 },
      { mesh: lines, perRing: 1 },
    ];
  }

  private colour(k: number, c: THREE.Color) {
    for (const { mesh, perRing } of this.parts) for (let i = 0; i < perRing; i++) mesh.setColorAt(k * perRing + i, c);
  }

  /** Flashes ring `k`, which was just missed, from `nowS` (s, the frame clock). */
  flash(k: number, nowS: number) {
    this.flashRing = k;
    this.flashUntilS = nowS + MISS_FLASH_S;
  }

  /**
   * Colours the rings for this frame: `next` is the ring to fly through next and those before it are behind you, while
   * `flying`, the course on; otherwise they are hidden. `nowS` is the frame clock (s), for a miss's flash.
   */
  draw(next: number, flying: boolean, nowS: number) {
    for (const { mesh } of this.parts) mesh.visible = flying; // the course stands only while its challenge is picked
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
      this.colour(k, c);
    }
    for (const { mesh } of this.parts) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  /** Takes the rings out of the scene and frees their geometry and material: the lab's code is done with them. */
  dispose() {
    for (const { mesh } of this.parts) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    }
  }
}

/**
 * One hoop of radius `r` m, a face at a time (no shared corners), each face's colour the light from above on it, so the
 * unlit material draws it shaded and faceted.
 */
function shadedHoop(r: number) {
  const indexed = new THREE.TorusGeometry(r, TUBE_M / 2, TUBE_SIDES, HOOP_SIDES);
  return shaded(indexed);
}

/** A gate's cone, its foot on the ground at its middle, shaded as the hoop is. */
function shadedCone() {
  return shaded(new THREE.ConeGeometry(CONE_FOOT_M / 2, CONE_TALL_M, CONE_SIDES).translate(0, CONE_TALL_M / 2, 0));
}

/** A gate's chalk line, 1 m long along x and scaled to its gate's width, on the ground at its middle. */
function shadedLine() {
  return shaded(new THREE.BoxGeometry(1, CHALK_UP_M, CHALK_WIDE_M).translate(0, CHALK_UP_M / 2, 0));
}

// `indexed` a face at a time, each face's colour the light from above on it
function shaded(indexed: THREE.BufferGeometry) {
  const geo = indexed.index ? indexed.toNonIndexed() : indexed;
  if (geo !== indexed) indexed.dispose();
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
