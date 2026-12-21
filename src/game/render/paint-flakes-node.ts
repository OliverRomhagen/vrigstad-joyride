// The metallic paint's flakes (paint-flakes.ts) for the WebGPU renderer (#870). WebGPURenderer ignores the
// GLSL patch, so it draws a flaked paint plain. It turns each ordinary material into a node material of the class its
// library names for that type, copying the material's fields over, so a flaked material's copy still carries the
// patch's onBeforeCompile. The classes here stand in for the library's own: they light a material exactly as the
// library's own would, and add the same glint when the copy carries the patch.
//
// This is the shape for a GLSL patch on an ordinary material that changes while you play: the patch stays as it is
// for WebGLRenderer, and the lab's renderer maps the material's type to a subclass that adds the same term in TSL. The
// material keeps its own class, so VehicleVisuals.paint can repaint it and setFlakes switch the patch on and off: each
// changes the material's cache key, and the renderer converts it again. The map holds one class per type, so a second
// patch on the same type joins these classes rather than mapping its own. A material the game makes for itself and
// never changes, such as the ink lines' or the lamps', is better ported as a node material made directly, as the sky
// and the water are, without the map.
import type * as THREE from 'three';
import {
  diffuseColor,
  dot,
  float,
  floor,
  fract,
  max,
  mix,
  normalize,
  normalView,
  positionGeometry,
  positionViewDirection,
  pow,
  smoothstep,
  vec3,
} from 'three/tsl';
import { MeshStandardNodeMaterial, MeshToonNodeMaterial, type WebGPURenderer } from 'three/webgpu';
import type { TslNode as N } from '#world/mesh/tsl';
import { FLAKE, hasFlakes } from './paint-flakes';
import { hasPearl } from './paint-pearl';

// a pearl paint isn't ported to TSL: it is drawn as the metallic one, glint and all (paint-pearl.ts)
const glints = (m: THREE.Material) => hasFlakes(m) || hasPearl(m);

/** A cell's tilt, each axis in 0..1: the same hash as the GLSL patch's flakeHash */
function flakeHash(cell: N): N {
  const p: N = fract(cell.mul(vec3(0.1031, 0.103, 0.0973))).toVar();
  p.addAssign(dot(p, p.yxz.add(33.33)));
  return fract(p.xxy.add(p.yxx).mul(p.zyx));
}

/** What the lighting model hands each direct light, as three r187's LightsNode.setupDirectLight calls it */
interface DirectLight {
  lightDirection: N;
  lightColor: N; // with the light's shadow in it
  lightNode: { light?: THREE.Light | null };
  reflectedLight: { directSpecular: N };
}

/**
 * The glint the GLSL patch adds, in the same space: view space, the flake's cell from the body's own position. Only
 * the sun, the game's one directional light, makes flakes glint, as in the patch. The cell comes from the raw position
 * attribute, as the patch's `position` does, not positionLocal, which has instancing and skinning in it. The toon style's GLSL has no
 * specular term, so the patch adds its glint to the emitted light there; TSL sums the specular term for every
 * lighting model, so both add it there.
 */
function addGlint({ lightDirection, lightColor, lightNode, reflectedLight }: DirectLight) {
  if (!(lightNode.light as THREE.DirectionalLight | null | undefined)?.isDirectionalLight) return;
  const tilt = flakeHash(floor(positionGeometry.mul(FLAKE.CELLS_PER_M)))
    .mul(2)
    .sub(1);
  const flake = normalize(normalView.add(tilt.mul(FLAKE.TILT)));
  const halfway = normalize(lightDirection.add(positionViewDirection));
  const facing = smoothstep(0, FLAKE.SUNLIT_FADE, dot(normalView, lightDirection));
  const rgb = diffuseColor.rgb;
  const glint = mix(vec3(1), rgb.div(max(max(rgb.r, rgb.g), rgb.b)), FLAKE.GLINT_TINT); // warm in the paint's own hue
  const sharp = pow(max(dot(flake, halfway), 0), float(FLAKE.GLINT_SHARPNESS));
  reflectedLight.directSpecular.addAssign(glint.mul(lightColor).mul(facing).mul(FLAKE.GLINT_STRENGTH).mul(sharp));
}

/** Wraps a lighting model's direct light so each one also adds the glint; three's types don't name direct()'s input */
function withGlint<M>(model: M): M {
  const m = model as { direct(input: DirectLight, builder: unknown): void };
  const direct = m.direct.bind(m);
  m.direct = (input, builder) => {
    direct(input, builder);
    addGlint(input);
  };
  return model;
}

class FlakedStandardNodeMaterial extends MeshStandardNodeMaterial {
  setupLightingModel() {
    const model = super.setupLightingModel();
    return glints(this) ? withGlint(model) : model;
  }
}

class FlakedToonNodeMaterial extends MeshToonNodeMaterial {
  setupLightingModel() {
    const model = super.setupLightingModel();
    return glints(this) ? withGlint(model) : model;
  }
}

/** each material type the flakes can be on: three's own node class for it, and the one that stands in for it */
const STAND_INS = [
  { type: 'MeshStandardMaterial', own: MeshStandardNodeMaterial, flaked: FlakedStandardNodeMaterial },
  { type: 'MeshToonMaterial', own: MeshToonNodeMaterial, flaked: FlakedToonNodeMaterial },
] as const;

/**
 * Makes the renderer convert the standard and toon materials with the classes above. Call it before the first render.
 * three's own NodeLibrary.addMaterial warns and keeps the old class for a type it already has, so this sets the map it
 * reads: checked against three r187, compare again when three is upgraded. When the map isn't there, or a type is
 * already mapped to something other than three's own class (a newer three, or another port that got there first), it
 * warns and leaves the map alone, so the paint is drawn plain and the ports after it still run. Says whether it did.
 */
export function drawFlakes(renderer: WebGPURenderer): boolean {
  const classes: unknown = (renderer.library as { materialNodes?: unknown }).materialNodes;
  if (!(classes instanceof Map) || STAND_INS.some(({ type, own }) => classes.get(type) !== own)) {
    console.warn("WebGPU renderer can't draw the paint flakes: three's material library isn't as in r187");
    return false;
  }
  for (const { type, flaked } of STAND_INS) classes.set(type, flaked);
  return true;
}
