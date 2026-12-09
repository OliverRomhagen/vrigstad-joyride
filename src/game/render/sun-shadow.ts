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

/** A texel of the game's sun shadow map, on a side (m). */
const SHADOW_TEXEL_M = SHADOW_BOX_M / SHADOW_MAP_TEXELS;

/**
 * How far ahead of the player, in the camera's direction, the shadow box is centred (m). As the grid turns about the
 * player, not the box's centre, how far ahead it is doesn't change the flicker: at 35 m as many pixels changed each
 * frame as at 50 (#695), and the shadows reached 15 m less far.
 */
export const SHADOW_AHEAD_M = 50;

// The box's depth, along the sunlight: from SHADOW_NEAR_M in front of the light to SHADOW_FAR_M. The light stands
// SHADOW_SUN_M from the box's centre towards the sun, so the box takes in casters up to SHADOW_SUN_M - SHADOW_NEAR_M
// (370 m) towards the sun from its centre: under the lowest sun a 20 m tree's shadow is 200 m long, and one further
// out than that would vanish from the ground near the player, and pop back as you drive. Receivers reach
// SHADOW_FAR_M - SHADOW_SUN_M (150 m) past the centre: the ground 100 m round the player, with the sun as low as the
// game has it. The depth bias is derived from the range (SHADOW_BIAS), so the depth doesn't lift shadows off their
// casters; the depth map's precision, 24 bits over 570 m (about 34 µm), is far finer than the bias.
/** Where the light stands from the box's centre, towards the sun (m): what the camera rig places it by. */
export const SHADOW_SUN_M = SHADOW_BOX_M / 2 + 350;
/** The shadow camera's near plane, from the light (m). */
export const SHADOW_NEAR_M = 50;
/** The shadow camera's far plane, from the light (m). */
export const SHADOW_FAR_M = SHADOW_SUN_M + 150;
/**
 * The depth bias, as a share of the depth range (three's unit): 0.3 of a texel of world depth, about 2 cm, which
 * only absorbs the map's rounding. It was -0.0006 of 750 m, 45 cm, which lifted shadows off their casters' feet.
 */
export const SHADOW_BIAS = (-0.3 * SHADOW_TEXEL_M) / (SHADOW_FAR_M - SHADOW_NEAR_M);
/**
 * How far each lookup moves out along the surface's normal (m): 1.5 texels, about 10 cm. This is what keeps walls the
 * sun grazes free of acne's stripes, as a texel of the map spans a long way across such a wall.
 */
export const SHADOW_NORMAL_BIAS_M = 1.5 * SHADOW_TEXEL_M;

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
