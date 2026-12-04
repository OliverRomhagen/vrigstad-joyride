// What the TSL ports for the WebGPU spike (?lab=webgpu, #57) share: the sky (src/game/render/sky-node.ts), the water
// (water-node-material.ts) and the renderer's output (src/game/render/webgpu-renderer.ts).
import type * as THREE from 'three';
import { uniform } from 'three/tsl';

// biome-ignore lint/suspicious/noExplicitAny: TSL nodes are typed per operation, which generic helpers can't name
export type TslNode = any;

/**
 * A TSL uniform that follows a GLSL material's uniform: it reads the value once a frame, so the code that writes the
 * GLSL uniform (the daylight, the clouds, the water's tick) goes on writing where it writes today.
 */
export function followUniform(source: THREE.IUniform): TslNode {
  return uniform(source.value).onRenderUpdate(() => source.value);
}

/**
 * The key in a node material's `userData` that marks its colours as already in the output's sRGB, as a GLSL shader
 * with no output conversion writes them (the sky): the renderer's output step then neither tone-maps nor encodes them.
 */
export const AS_WRITTEN = 'asWritten';
