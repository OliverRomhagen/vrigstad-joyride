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
/**
 * Set on the userData of a mesh that gets ink (the mesh itself, as INK_NO_FEET_FLAG is) to a name its shape shares with
 * other meshes whose geometry is swapped for another of the same shape (a car's body, which carries its paint): their
 * lines are built once under the name and kept, so disposing one of those geometries never frees lines still drawn.
 * The name stands for the whole shape, INK_NO_FEET_FLAG included: meshes with feet and without need names of their own.
 */
export const INK_SHARE_KEY = 'toonInkShare';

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
 * glows, sparks). One that's seen through leaves the mask under it as it was, so it cuts no hole in a line behind
 * it: the mask blends by its 0 as its alpha. An opaque material doesn't blend at all, so it writes the mask whole; a cut-out (a splat) is opaque, and lies flat on what it's stuck to, so it makes no edge.
 */
export const INK_COVERS_KEY = 'inkPassCovers';
/**
 * The attribute an inked mesh's geometry carries for the ink pass (bakeInkEdges in ink-edges.ts): per corner, what
 * blends into how near the nearest of its triangle's ink edges is, so the pass draws the same creases and open edges
 * as the per-mesh lines, and in the fourth byte which of those edges are open, which the pass draws twice as wide, as
 * no second face draws their other half. The toon style bakes it into each inked geometry the first time it's drawn.
 */
export const INK_EDGE_ATTRIBUTE = 'inkEdge';
