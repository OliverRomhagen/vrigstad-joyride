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
export const SPARK_HEX = ['#fff2c0', '#4aa8ff', '#ff8a1f'] as const;
/** The boost fire's bands and its rim (sRGB, drift-flame.ts): the rim a dark red, not the ink's blue-black, so it reads as hot. */
export const FIRE_HEX = { core: '#fff4c2', mid: '#ffa51f', outer: '#f2401c', rim: '#5a1208' } as const;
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

const _eye = new THREE.Vector3();

/**
 * Draws a halo a radius nearer the camera than where it is placed, so the car body or the road it glows from doesn't cut
 * it off in a hard line, while a wall or a car truly in front still hides it. Set from its position each time, not moved
 * from where it was drawn, so a second draw in a frame (the toon style's, with no world update between) lands the same.
 * The halo is a child of the scene, so its position is where it is in the world.
 */
export function nearerEye(halo: THREE.Sprite, camera: THREE.Camera) {
  const { position: p } = halo,
    e = halo.matrixWorld.elements;
  _eye
    .setFromMatrixPosition(camera.matrixWorld)
    .sub(p)
    .setLength(halo.scale.x / 2); // the halo's 1 m quad, scaled
  e[12] = p.x + _eye.x;
  e[13] = p.y + _eye.y;
  e[14] = p.z + _eye.z;
}

/**
 * The faked glow's two materials: a soft halo, tested against depth but drawn a radius nearer the camera (nearerEye),
 * and a pool of light laid on the road. Both untone-mapped, as the lamps' glow is (car-glow.ts).
 */
export class GlowLook {
  /** the soft disc the halos and pools are drawn with */
  private readonly texture: THREE.CanvasTexture;

  constructor(doc: Pick<Document, 'createElement'>) {
    this.texture = smokeTexture(doc);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  /** Frees the soft disc's texture, once nothing draws with it any more. */
  dispose() {
    this.texture.dispose();
  }

  halo(color: THREE.Color) {
    const halo = neverCulled(
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.texture,
          color,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
          fog: false, // fog pulls an additive glow toward grey: a far camera would see a smudge
        }),
      ),
    );
    halo.onBeforeRender = (_renderer, _scene, camera) => nearerEye(halo, camera);
    return halo;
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
          fog: false, // fog pulls an additive glow toward grey: a far camera would see a smudge
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -4,
        }),
      ),
    );
  }
}
const POOL = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
