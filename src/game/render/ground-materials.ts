// In a module of its own, as house-materials.ts is: the textures lab (normal-tile.ts) names the ground's material and the
// toon style reads the name, so the always-loaded toon style doesn't pull the lab's module into the page.
/** The terrain's material name when it wears the generated relief (?lab=textures, #1039), which gives it the ground ramp. Lower case: `finishOf` compares it so. */
export const GROUND_RELIEF_MATERIAL = 'ground relief';
