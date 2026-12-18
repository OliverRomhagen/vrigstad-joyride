// The street lamps' pools and halos (street-lights.ts) for the WebGPU renderer (#870). Their GLSL fades an
// additive glow to black in the fog (fogToBlack), a patch WebGPURenderer ignores: it converts the materials by itself
// and mixes them toward the fog's pale colour, so far away even an unlit pool or halo adds that colour to the ground
// and the sky. The game makes these materials itself and never changes them, so the port makes node materials directly,
// as the sky's and the water's are, with the same settings and the fog mixed toward black.
import * as THREE from 'three';
import { densityFogFactor, reference, vec4 } from 'three/tsl';
import { MeshBasicNodeMaterial, type NodeMaterial, PointsNodeMaterial } from 'three/webgpu';
import type { TslNode as N } from '#world/mesh/tsl';

/**
 * Mixes `material`'s output toward black by the scene's fog, where three mixes it toward the fog's colour: the GLSL's
 * fog_fragment with fogColor 0, so rgb · (1 − fog factor). One difference: three r187 calls setupFog from setupOutput,
 * before the colour is encoded, where WebGLRenderer's fog_fragment comes after colorspace_fragment, so a pool in mid
 * fog is a little brighter than on WebGL. three's own fog does the same for every material under WebGPU, so the pools
 * stay in step with the ground under them.
 */
function fogToBlack(material: NodeMaterial, fog: THREE.FogExp2) {
  const density: N = reference('density', 'float', fog);
  // three's own takes the scene's fog from the builder; this one is the scene's too, given, so only its colour differs.
  // three r187's setupFog(builder, out): re-check this override when three moves past r187
  (material as unknown as { setupFog(builder: unknown, out: N): N }).setupFog = (_builder, out) =>
    vec4(out.rgb.mul(densityFogFactor(density).oneMinus()), out.a);
  return material;
}

/** The pools' node material, with the GLSL material's settings: `source` is the MeshBasicMaterial street-lights.ts makes */
export function poolNodeMaterial(source: THREE.MeshBasicMaterial, fog: THREE.FogExp2): MeshBasicNodeMaterial {
  const node = new MeshBasicNodeMaterial({
    map: source.map,
    vertexColors: source.vertexColors,
    transparent: source.transparent,
    depthWrite: source.depthWrite,
    blending: source.blending,
    polygonOffset: source.polygonOffset,
    polygonOffsetFactor: source.polygonOffsetFactor,
    polygonOffsetUnits: source.polygonOffsetUnits,
    toneMapped: source.toneMapped,
  });
  fogToBlack(node, fog);
  return node;
}

/**
 * The lit windows' panes and cones' node material (lit-windows.ts, window-spill.ts), fading to black in the fog as the
 * pools do. Unlike a pool's, its `color` is the source's own object, which update() sets each frame to the night's light.
 */
export function windowGlowNodeMaterial(source: THREE.MeshBasicMaterial, fog: THREE.FogExp2): MeshBasicNodeMaterial {
  const node = poolNodeMaterial(source, fog);
  node.side = source.side;
  node.color = source.color;
  return node;
}

/**
 * The halos' node material, with the GLSL material's settings. It changes only the fog: the halos' size comes from the
 * sprite that portScene hangs under them afterwards (sized-points.ts), since WebGPU draws a point one pixel wide.
 */
export function haloNodeMaterial(source: THREE.PointsMaterial, fog: THREE.FogExp2): PointsNodeMaterial {
  const node = new PointsNodeMaterial({
    size: source.size,
    sizeAttenuation: source.sizeAttenuation,
    map: source.map,
    vertexColors: source.vertexColors,
    transparent: source.transparent,
    depthWrite: source.depthWrite,
    blending: source.blending,
    toneMapped: source.toneMapped,
  });
  fogToBlack(node, fog);
  return node;
}

/** The scene's fog, as the ports need it: three's FogExp2, the only kind the game uses (render/stage.ts) */
export function expFog(scene: THREE.Scene): THREE.FogExp2 | null {
  if (scene.fog instanceof THREE.FogExp2) return scene.fog;
  console.warn("WebGPU renderer: the street lamps' fog is not FogExp2, so they keep three's fog");
  return null;
}
