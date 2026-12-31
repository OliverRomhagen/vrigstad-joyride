// The sights' places in the draw order. Each tests no depth, so it is drawn over the world, and the later in the order
// it is the more it is on top: the RC toys' aim cross over the mouse's aim square (render/rc-plane-mesh.ts), both over
// the homing lock's brackets (render/homing-lock.ts). Here, not in rc-plane-mesh.ts, which the game loads after the page with
// the RC toys, so that the brackets can read it without pulling the toys' meshes into the page.

/** the aim cross's place in the draw order: drawn over everything else, as it tests no depth */
export const CROSS_RENDER_ORDER = 10;
/** the mouse's aim square's: under the cross, so the cross reads on top as it comes into it */
export const TARGET_RENDER_ORDER = CROSS_RENDER_ORDER - 1;
/** the homing lock's brackets': under both, so neither ever swaps with them */
export const LOCK_RENDER_ORDER = TARGET_RENDER_ORDER - 1;
