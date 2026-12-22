// The pearl finish (#461): a paint whose hue turns as the surface turns from the eye, so a car shifts colour as it drives round a
// bend. A patch on the paint's own material like the flakes' (paint-flakes.ts), which VehicleVisuals and the garage's finish drawer
// put on and take off. The WebGPU renderer ignores GLSL patches: there a pearl paint is drawn as the metallic one (the node classes
// in paint-flakes-node.ts give it the flakes' glint), which is the honest fallback until the shift is ported to TSL.
import * as THREE from 'three';

/** The shift's numbers. */
const PEARL = {
  SWING_RAD: 1.2, // how far the hue turns between a surface facing the eye and one edge-on, round the paint's grey axis
  REST: 0.3, // the share of the way to edge-on where the paint is its own colour: facing the eye it leans one way, grazing the other
  SHEEN: 0.18, // how much the grazing edge washes towards white, like the sheen on a pearl
} as const;

const glsl = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n)); // a whole number would be an int in GLSL

// before the lights: the paint's colour as the lighting reads it is turned about the grey axis by the angle between the surface and
// the eye. STANDARD's lighting reads a second copy of it (diffuseContribution), so both are set; the toon shader has the one
const FRAGMENT = `
{
  float pearlEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  float pearlAngle = (pearlEdge - ${glsl(PEARL.REST)}) * ${glsl(PEARL.SWING_RAD)} * 2.0;
  vec3 pearlAxis = vec3(0.57735);
  vec3 pearlFrom = material.diffuseColor;
  vec3 pearlTo = pearlFrom * cos(pearlAngle) + cross(pearlAxis, pearlFrom) * sin(pearlAngle) + pearlAxis * dot(pearlAxis, pearlFrom) * (1.0 - cos(pearlAngle));
  pearlTo = clamp(mix(pearlTo, vec3(1.0), pearlEdge * pearlEdge * ${glsl(PEARL.SHEEN)}), 0.0, 1.0);
  material.diffuseColor = pearlTo;
#ifdef STANDARD
  material.diffuseContribution = pearlTo * ( 1.0 - metalnessFactor );
#endif
}
#include <lights_fragment_begin>`;

const patchPearl = (shader: THREE.WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', FRAGMENT);
};
const pearlKey = () => 'paint-pearl';

/** Whether a material wears the pearl patch. */
export const hasPearl = (material: THREE.Material) => material.onBeforeCompile === patchPearl;

/** Puts the pearl shift in a paint, or takes it out (`on` false); a material the patch already matches is left alone. */
export function setPearl(material: THREE.MeshStandardMaterial | THREE.MeshToonMaterial, on: boolean) {
  if (hasPearl(material) === on) return;
  material.onBeforeCompile = on ? patchPearl : THREE.Material.prototype.onBeforeCompile;
  material.customProgramCacheKey = on ? pearlKey : THREE.Material.prototype.customProgramCacheKey;
  material.needsUpdate = true;
}
