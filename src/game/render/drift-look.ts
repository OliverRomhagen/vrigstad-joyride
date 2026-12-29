// What the drift's fire and sparks share (#2788): their colours, the ink their hulls are drawn in, the beat drawn fire
// moves on, and the faked glow that stands in for a bloom pass. Worked out in the drift fire draft
// (#2769).
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { INK_COLOR } from './ink-flag';
import { smokeTexture } from './puffs';

/** Drawn fire and sparks move on twos: a new shape this often (s), not every frame. */
export const STEP_S = 1 / 12;

/** The sparks' colours as the turbo charges (sRGB): white, blue past the first turbo, orange past the second. */
const SPARK_HEX = ['#fff2c0', '#4aa8ff', '#ff8a1f'] as const;
export const SPARK_COLS = SPARK_HEX.map(hex => col(hex));
/** The hulls' ink, the toon style's lines' colour. */
const INK = col(INK_COLOR);
/** A hull's material: the shape drawn a little bigger behind itself in ink, its back faces only, so it rims the shape. */
export const inkHull = () => new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

/**
 * A number in [0, 1) for a step and a part, the same every time it is asked: the shape a tongue or a blade keeps for the
 * whole of a step (STEP_S). Not the seeded rnd(): it is asked again each frame, and must give the same answer.
 */
export function stepNoise(step: number, part: number) {
  let h = Math.imul(step | 0, 0x27d4eb2d) ^ Math.imul((part | 0) + 1, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Where the first frame draws every part once, out of sight under the ground (m, y), so the renderer builds their
 * shaders as play starts rather than at the first drift or boost: each new one is a stall of a few hundred ms the first
 * time a device builds it. Nothing of them is culled, so they are drawn wherever the camera looks.
 */
export const WARM_AT = new THREE.Vector3(0, -40, 0);

/** Drawn whatever the camera's view, so the first frame's warming draws it (WARM_AT). */
export function neverCulled<T extends THREE.Object3D>(o: T): T {
  o.frustumCulled = false;
  return o;
}

/** The glow's opacity: `day` in daylight, `night` in the dark, between them as it gets dark (dark: 0 to 1). */
export const glowOpacity = (dark: number, day: number, night: number) => day + (night - day) * dark;

/**
 * The faked glow's two materials: a soft halo, added onto everything in front of it as a bloom's light would be (tested
 * against depth, the ground cut it off in a hard line), and a pool of light laid on the road. Both untone-mapped, as the
 * lamps' glow is (car-glow.ts).
 */
export class GlowLook {
  private readonly texture: THREE.CanvasTexture;

  constructor(doc: Pick<Document, 'createElement'>) {
    this.texture = smokeTexture(doc);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  halo(color: THREE.Color) {
    return neverCulled(
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.texture,
          color,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      ),
    );
  }

  pool(color: THREE.Color) {
    return neverCulled(
      new THREE.Mesh(
        POOL,
        new THREE.MeshBasicMaterial({
          map: this.texture,
          color,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -4,
        }),
      ),
    );
  }
}
const POOL = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
