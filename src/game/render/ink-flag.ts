// In a module of its own: the modules that build meshes set it (and the seams use its colour), and the toon style
// (src/game/render/toon-style.ts) reads it, without either importing the other.
/** Set on an object's userData to give every opaque mesh under it ink lines in the toon style. */
export const INK_FLAG = 'toonInk';
/** The ink lines' colour (sRGB), which the timber houses' board seams share. */
export const INK_COLOR = 0x10151c;
/**
 * Set on the userData of a mesh that gets ink (the mesh itself: it isn't inherited, as INK_FLAG is) when it is built
 * with no floor (the house shells): its open bottom edges, its feet, get no ink line. The ground buries the walls'
 * and the plinths', on a slope unevenly; the corner boards' stand on the plinth and the chimneys' are inside the roof.
 */
export const INK_NO_FEET_FLAG = 'toonInkNoFeet';
/**
 * Set on the userData of a mesh that gets ink (the mesh itself, as INK_NO_FEET_FLAG is) when it is a piece of
 * something bigger (a chunk of the village's house shells): its lines are drawn from any distance, however small the
 * piece is, and left to the camera's culling. A chunk with one house in it would otherwise count as a small thing.
 */
export const INK_ANY_DISTANCE_FLAG = 'toonInkAnyDistance';

// For the ink drawn in one pass over the screen (ink-pass.ts): here, so the toon style writes them
// without importing the pass, which needs three's WebGPU build
/**
 * The key a drawn object's userData carries for this pass, which the toon style writes on every object it walks each
 * frame (InkKind): read per object as it's drawn, so one material shared by an inked and a plain mesh needs no copy.
 */
export const INK_KIND_KEY = 'inkPassKind';
/**
 * What the ink mask holds for an object, in its red channel (0 to 1, as an 8-bit target stores it). A small thing's
 * ink fades with distance, as the per-mesh lines of a small thing stop being drawn (INK_NEAR_M); a piece of something
 * bigger (a chunk of the houses) keeps its ink at any distance.
 */
export const InkKind = { NONE: 0, SMALL: 0.5, ANY_DISTANCE: 1 } as const;
export type InkKind = (typeof InkKind)[keyof typeof InkKind];
/**
 * The key a drawn object's userData carries for whether it covers what's behind it (1) or is seen through (0: glass,
 * glows, sparks). One that's seen through leaves the normals and the mask under it as they were, so it cuts no hole in
 * a line behind it: the two targets blend by its 0 as their alpha. An opaque material doesn't blend at all, so it
 * writes them whole; a cut-out (a splat) is opaque, and lies flat on what it's stuck to, so it makes no edge.
 */
export const INK_COVERS_KEY = 'inkPassCovers';
/**
 * The key a drawn object's userData carries for which piece it is, for the ink pass's seams: two inked pieces that
 * meet flush (a tail lamp's lens set into the body, a trim strip) make neither a silhouette nor a crease, so the pass
 * draws a line where the piece changes, as each piece's own lines outlined it. 0 for an object without ink.
 */
export const INK_ID_KEY = 'inkPassId';
// 1/φ: stepping by it spreads consecutive object ids far apart over 0 to 1, so pieces made one after the other (a
// car's parts) get ids that differ by much more than one step of an 8-bit target
const GOLDEN_RATIO_FRACTION = 0.6180339887;
/** A piece's id from its object's id (Object3D.id): one of 255 steps from 1/255 to 1, never 0, as an 8-bit target stores it. */
export function inkPieceId(objectId: number) {
  return Math.round(((objectId * GOLDEN_RATIO_FRACTION) % 1) * 254 + 1) / 255;
}
