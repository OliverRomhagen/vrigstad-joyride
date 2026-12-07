// The ink lines' pull towards the camera (toon-style.ts, INK_PULL) for the WebGPU lab (?lab=webgpu, #870). The
// renderer turns the lines' LineBasicMaterial into its own node material by itself, but ignores the GLSL patch that
// pulls them, so they flicker into the surfaces they sit on. The style makes this material once and never changes it,
// so it is made here directly, the way the sky and the water are, and handed to the style when it is built.
import type * as THREE from 'three';
import type { Node, NodeBuilder } from 'three/webgpu';
import { LineBasicNodeMaterial } from 'three/webgpu';
import type { TslNode as N } from '#world/mesh/tsl';
import { INK_PULL } from './toon-style';

/**
 * A line material whose points are drawn INK_PULL of their distance nearer the camera, along the line of sight, as the
 * GLSL patch moves `mvPosition` after `project_vertex`. setupPositionView is the view-space position both the
 * projection and the fog read, so the fog sees the pulled point as the GLSL's does.
 */
class PulledInkMaterial extends LineBasicNodeMaterial {
  setupPositionView(builder: NodeBuilder): Node {
    return (super.setupPositionView(builder) as N).mul(1 - INK_PULL);
  }
}

/** The ink's port, with the look of `glsl` (the style's LineBasicMaterial), which the caller then frees. */
export function inkNodeMaterial(glsl: THREE.LineBasicMaterial): THREE.Material {
  const ink = new PulledInkMaterial();
  // the look the GLSL material draws with: a property added to that material later must be copied here too
  ink.name = glsl.name;
  ink.color.copy(glsl.color);
  ink.opacity = glsl.opacity;
  ink.transparent = glsl.transparent;
  ink.depthWrite = glsl.depthWrite;
  ink.depthTest = glsl.depthTest;
  ink.fog = glsl.fog;
  ink.visible = glsl.visible;
  return ink;
}
