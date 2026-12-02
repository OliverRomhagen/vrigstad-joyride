// Where the sun's shadow box goes each frame. The shadow is drawn into a square image laid over the world; whenever its
// pixels move over the ground by a fraction of one, every shadow edge is drawn with other pixels, and the edges crawl and
// shimmer as you drive, most of all the eaves' on the walls, or jump all at once as the time of day turns the sun. So the
// image lies on the ground, sheared along the sun rather than facing it, and moves only in whole pixels of a grid fixed
// to the world (GroundShadow). It is also pushed ahead of the camera, so its edge, where shadows stop, falls further out
// in the view.

import * as THREE from 'three';

type Vec3 = { x: number; y: number; z: number };

/** Texels along each side of the game's sun shadow map: a texel is SHADOW_BOX_M / SHADOW_MAP_TEXELS, about 11 cm. */
export const SHADOW_MAP_TEXELS = 2048;
/** Width of the square box the game's sun shadow covers (m), centred SHADOW_AHEAD_M ahead of the player. */
export const SHADOW_BOX_M = 220;

/** How far ahead of the player, in the camera's direction, the shadow box is centred (m). */
export const SHADOW_AHEAD_M = 50;

/**
 * Writes into `out` the point SHADOW_AHEAD_M ahead of the player at (`x`, `z`), away from the camera at (`camX`, `camZ`)
 * across the ground, at height `y`. Only the camera's direction counts, not how far back it sits.
 *
 * It follows the view as it is now, not smoothed: the box then stays ahead of what you look at however fast the view
 * turns, so its edge in the view stays far out. Smoothed, a quick look behind you would leave the box behind the camera
 * for a moment, and its edge 60 m in front of you.
 */
export function shadowFocus(out: Vec3, x: number, z: number, y: number, camX: number, camZ: number): Vec3 {
  const k = SHADOW_AHEAD_M / (Math.hypot(x - camX, z - camZ) || 1);
  out.x = x + (x - camX) * k;
  out.y = y;
  out.z = z + (z - camZ) * k;
  return out;
}

/** How far the player may climb or drop from the shadow image's ground plane before the plane follows them (m). */
export const SHADOW_PLANE_BAND_M = 4;
/** How far above and below its ground plane the shadow box reaches (m): the depth it draws casters and receivers in. */
export const SHADOW_DEPTH_M = 150;

/**
 * The ground plane's height for a player at `playerY`, given the plane at `planeY` last frame (NaN at first). It stays
 * put while the player is within SHADOW_PLANE_BAND_M of it, as each move of the plane slides the image over everything
 * not on it: the plane follows a drive up a hill in a few jumps, not in a crawl of every edge.
 */
export function shadowPlaneHeight(planeY: number, playerY: number): number {
  return Math.abs(playerY - planeY) <= SHADOW_PLANE_BAND_M ? planeY : playerY;
}

/**
 * Writes into `out` the centre of the shadow box on the ground plane at `planeY`: where `focus` falls along the sun
 * `sunDir` (normalised, pointing to the sun), moved to the nearest whole texel of a grid fixed to the world's x and z.
 */
export function groundShadowCentre(out: Vec3, focus: Vec3, planeY: number, sunDir: Vec3, texel: number): Vec3 {
  const drop = (focus.y - planeY) / sunDir.y;
  out.x = Math.round((focus.x - sunDir.x * drop) / texel) * texel;
  out.y = planeY;
  out.z = Math.round((focus.z - sunDir.z * drop) / texel) * texel;
  return out;
}

/**
 * Writes into `out` the shadow camera's view for a box centred on `centre`, on its ground plane: the image lies on that
 * plane (x east, y north, depth up) and is sheared along the sun, so every point along a ray of sunlight falls on one
 * pixel. A shadow image facing the sun turns with it, and every edge in it is drawn with other pixels as the day goes by;
 * this one turns with nothing, so its pixels keep their place on the ground and a shadow's edge moves only as fast as
 * the shadow does (#695). The depth runs SHADOW_DEPTH_M above and below the plane, as the camera's near 0 and far
 * 2 × SHADOW_DEPTH_M.
 */
export function groundShadowView(out: THREE.Matrix4, centre: Vec3, sunDir: Vec3): THREE.Matrix4 {
  const kx = sunDir.x / sunDir.y,
    kz = sunDir.z / sunDir.y,
    y0 = centre.y;
  // biome-ignore format: the matrix reads as its four rows
  return out.set(
    1, -kx, 0, kx * y0 - centre.x,
    0, kz, -1, centre.z - kz * y0,
    0, 1, 0, -y0 - SHADOW_DEPTH_M,
    0, 0, 0, 1,
  );
}

const _proj = new THREE.Matrix4();

/**
 * The game's sun shadow, drawn on the ground plane (groundShadowView) rather than facing the sun. It takes over
 * `sun.shadow`'s matrices, which three otherwise points from the light to its target each frame; the light keeps
 * shading from where the sun is.
 */
export class GroundShadow {
  private planeY = Number.NaN;
  private readonly view = new THREE.Matrix4();
  private readonly centre = { x: 0, y: 0, z: 0 };

  constructor(private readonly sun: THREE.DirectionalLight) {
    const shadow = sun.shadow,
      cam = shadow.camera;
    cam.near = 0;
    cam.far = 2 * SHADOW_DEPTH_M;
    cam.updateProjectionMatrix();
    // WebGPURenderer draws the shadow with render(scene, shadow.camera), which would rebuild the view from the camera's
    // position and rotation, left at the origin, and lose the one set below
    cam.matrixWorldAutoUpdate = false;
    // what three's LightShadow.updateMatrices does after its lookAt, with our view in place of the lookAt's
    shadow.updateMatrices = () => {
      cam.matrixWorldInverse.copy(this.view);
      cam.matrixWorld.copy(this.view).invert();
      _proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      shadow.getFrustum().setFromProjectionMatrix(_proj, cam.coordinateSystem, cam.reversedDepth);
      const depth01 = cam.coordinateSystem === THREE.WebGPUCoordinateSystem || cam.reversedDepth; // depth already 0–1
      shadow.matrix
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, depth01 ? 1 : 0.5, depth01 ? 0 : 0.5, 0, 0, 0, 1)
        .multiply(_proj);
    };
  }

  /** Places the box SHADOW_AHEAD_M ahead of the player, around `focus`, for a player standing at height `playerY`. */
  place(focus: Vec3, playerY: number, sunDir: Vec3) {
    const cam = this.sun.shadow.camera;
    this.planeY = shadowPlaneHeight(this.planeY, playerY);
    groundShadowCentre(this.centre, focus, this.planeY, sunDir, (cam.right - cam.left) / this.sun.shadow.mapSize.x);
    groundShadowView(this.view, this.centre, sunDir);
    const { x, y, z } = this.centre;
    this.sun.target.position.set(x, y, z);
    this.sun.position.set(x + sunDir.x * 400, y + sunDir.y * 400, z + sunDir.z * 400); // where the light shades from
  }
}
