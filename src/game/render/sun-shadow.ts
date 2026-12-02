// Where the sun's shadow box goes each frame. The shadow is three's own: the light faces the sun and follows it every
// frame, and three draws the shadow into a square image laid over the world, facing the sun. If the square slides with
// the player by a fraction of one of its pixels, every shadow edge is drawn with other pixels each frame, and the edges
// crawl and shimmer as you drive, most of all the eaves' on the walls. So the box moves only in whole pixels, across
// the sun's own view; along the sun's direction it may move freely, as that doesn't shift the image. It is also pushed
// ahead of the camera, so its edge, where shadows stop, falls further out in the view.
//
// As the time of day turns the sun, the image turns with it, and every edge is drawn with slightly other pixels: that
// can't be held still with a single image facing the sun. The box is kept small instead (SHADOW_BOX_M), so its pixels
// are small and each redraw moves an edge by little (#695). Shadows that reach further, at the same sharpness, need
// cascades (#880).

type Vec3 = { x: number; y: number; z: number };

/** Texels along each side of the game's sun shadow map. */
export const SHADOW_MAP_TEXELS = 2048;
/**
 * Width of the square box the game's sun shadow covers (m), centred SHADOW_AHEAD_M ahead of the player: a texel is
 * SHADOW_BOX_M / SHADOW_MAP_TEXELS, about 7 cm. 220 m made it 11 cm, and the edges' steps as the sun turned showed.
 */
export const SHADOW_BOX_M = 140;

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

/**
 * Writes into `out` where the shadow box goes from `from`, a point of its pixel grid, towards `focus` without its pixels sliding:
 * across the sun's view only in whole texels, along the sun freely: `texelX` is a texel's width (m) along the image's
 * x, the shadow camera's right, and `texelY` its height along the image's y. `out` may be `from`. `sunDir` points to the sun
 * and is normalised. The shadow camera looks along -sunDir with three's default up (0, 1, 0), so its axes are
 * right = up × sunDir and up' = sunDir × right.
 *
 * The steps are counted from `from`, and the grid turns about it as the time of day turns the sun: a grid counted from
 * a fixed point such as the world's origin would turn about that, and slide under a player far from it, so shadows
 * would crawl with nobody moving. The game counts from a point at the player (camera-rig.ts), moved there by this
 * function too, so the image turns about the player. Counted from the box's centre, 50 m ahead, as the shadows near
 * the player turned about a point 50 m off, about 1.6 times as many pixels changed each frame (#695).
 */
export function steadyShadowCentre(
  out: Vec3,
  from: Vec3,
  focus: Vec3,
  sunDir: Vec3,
  texelX: number,
  texelY: number,
): Vec3 {
  // right = (0, 1, 0) × d, normalised; the sun is never straight overhead in the game, so it has a length
  let rx = sunDir.z,
    rz = -sunDir.x;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  // up' = d × right
  const ux = sunDir.y * rz,
    uy = sunDir.z * rx - sunDir.x * rz,
    uz = -sunDir.y * rx;
  const fx = from.x,
    fy = from.y,
    fz = from.z,
    dx = focus.x - fx,
    dy = focus.y - fy,
    dz = focus.z - fz,
    sa = Math.round((dx * rx + dz * rz) / texelX) * texelX,
    sb = Math.round((dx * ux + dy * uy + dz * uz) / texelY) * texelY,
    w = dx * sunDir.x + dy * sunDir.y + dz * sunDir.z;
  out.x = fx + rx * sa + ux * sb + sunDir.x * w;
  out.y = fy + uy * sb + sunDir.y * w;
  out.z = fz + rz * sa + uz * sb + sunDir.z * w;
  return out;
}
