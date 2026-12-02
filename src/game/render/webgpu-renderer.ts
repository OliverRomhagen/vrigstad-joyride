// The WebGPU spike (?lab=webgpu, #57): draws the game with three's WebGPURenderer, which uses WebGPU where the browser
// has it and WebGL 2 where it doesn't (`?gpu=webgl2` forces the fallback, to measure it). Loaded with import() behind
// the flag, so without it the page makes a WebGLRenderer exactly as before.
//
// WebGPURenderer turns the ordinary materials into node materials by itself, but it can't run hand-written GLSL: a
// ShaderMaterial isn't drawn, and an onBeforeCompile patch is ignored. portScene swaps in the TSL ports of the sky and
// the water, and hides the shaders that have no port yet, so they're listed rather than throwing every frame.
import * as THREE from 'three';
import { sRGBTransferOETF, toneMapping, toneMappingExposure, vec4 } from 'three/tsl';
import { ClippingGroup, NodeMaterial, WebGPURenderer } from 'three/webgpu';
import { AS_WRITTEN, type TslNode as N } from '../../world/mesh/tsl';
import type { WaterMaterial } from '../../world/mesh/water-material';
import { WaterNodeMaterial } from '../../world/mesh/water-node-material';
import type { RenderInfo } from '../presentation/debug-overlay';
import type { Sky } from './sky';
import { skyNodeMaterial } from './sky-node';

const GpuBackend = { WEBGPU: 'webgpu', WEBGL2: 'webgl2' } as const;
export type GpuBackend = (typeof GpuBackend)[keyof typeof GpuBackend];

export interface WebGPUStart {
  renderer: WebGPURenderer;
  backend: GpuBackend;
  maxAnisotropy: number;
  maxTextureSize: number;
  /** the part of `renderer.info` the dev overlay reads, in WebGLRenderer's shape: WebGPU's `calls` counts renders, not draws */
  info: RenderInfo;
  /** sets the output up as WebGLRenderer's, then portScene; handed out here so the page needs no second import() */
  port: typeof portScene;
  clipGroup: typeof clipGroup;
}

/**
 * Makes the output what WebGLRenderer makes of the same scene, with colour management off (three-legacy.ts).
 * WebGLRenderer tone-maps and encodes to sRGB in each material, before fog, and not at all in a ShaderMaterial without
 * them (the sky): the fog and the sky's colours are written in sRGB for that. WebGPURenderer draws the frame into a
 * buffer and tone-maps and encodes all of it in a pass of its own, after fog, sky included. So each node material does
 * both here, before fog, with the renderer's tone mapping and its live exposure, and the renderer neither tone-maps nor
 * converts its output, which also leaves out that extra full-screen pass. A material marked AS_WRITTEN (the sky) is
 * left as it is.
 *
 * Sampled textures need nothing: both backends upload sRGB textures in sRGB formats, so the GPU decodes them, as it
 * does for WebGLRenderer. What this doesn't cover: a render into a target of its own (a mirror, a screen) would get the
 * tone mapping and encoding too, then again on screen. None is drawn with this renderer yet; colour management on
 * (#600) would end the difference.
 *
 * This copies by hand what three's own output step does, and patches a method three doesn't document
 * (NodeMaterial.setupOutput). Checked against three r187: compare the two again when three is upgraded.
 */
function outputAsWebGLDoes(renderer: WebGPURenderer) {
  const mapping = renderer.toneMapping;
  const material = NodeMaterial.prototype as unknown as {
    setupOutput(this: THREE.Material, builder: unknown, output: N): N;
  };
  const output = material.setupOutput;
  material.setupOutput = function (builder, out) {
    if (this.userData[AS_WRITTEN]) return output.call(this, builder, out);
    const rgb: N = this.toneMapped ? toneMapping(mapping, toneMappingExposure as N, out.rgb) : out.rgb;
    const encoded: N = sRGBTransferOETF(rgb);
    return output.call(this, builder, vec4(encoded, out.a));
  };
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
}

/** Makes the renderer and waits for its device; throws where neither WebGPU nor WebGL 2 can start. */
async function startWebGPU(canvas: HTMLCanvasElement, search: string): Promise<WebGPUStart> {
  const forceWebGL = new URLSearchParams(search).get('gpu') === GpuBackend.WEBGL2;
  const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL });
  await renderer.init();
  // the backends aren't typed in three's declarations past these flags and the context they hold
  const backend = renderer.backend as unknown as {
    isWebGPUBackend?: boolean;
    device?: { limits: { maxTextureDimension2D: number } };
    gl?: WebGL2RenderingContext;
  };
  const isWebGPU = !!backend.isWebGPUBackend;
  const maxTextureSize = isWebGPU
    ? (backend.device?.limits.maxTextureDimension2D ?? 8192)
    : (backend.gl?.getParameter(backend.gl.MAX_TEXTURE_SIZE) ?? 4096);
  const { info } = renderer;
  return {
    renderer,
    backend: isWebGPU ? GpuBackend.WEBGPU : GpuBackend.WEBGL2,
    maxAnisotropy: renderer.getMaxAnisotropy(),
    maxTextureSize,
    clipGroup,
    port: (...args) => {
      // after the page's setUpRenderer, whose tone mapping and exposure this takes over
      outputAsWebGLDoes(renderer);
      return portScene(...args);
    },
    info: {
      render: {
        get calls() {
          return info.render.drawCalls;
        },
        get triangles() {
          return info.render.triangles;
        },
      },
      memory: info.memory,
    },
  };
}

/**
 * startWebGPU, or null with a warning where it can't start. A start that fails may already hold the canvas's context,
 * which a WebGLRenderer can't share, so the renderer made in its place draws on the fresh canvas this returns: a copy
 * with the same id and attributes, put where the old one was. Nothing may listen on the canvas before this is called.
 */
export async function startOnCanvas(
  canvas: HTMLCanvasElement,
  search: string,
  start = startWebGPU,
): Promise<{ gpu: WebGPUStart | null; canvas: HTMLCanvasElement }> {
  try {
    return { gpu: await start(canvas, search), canvas };
  } catch (err) {
    console.warn('Lab: webgpu failed', err);
    const fresh = canvas.cloneNode() as HTMLCanvasElement;
    canvas.replaceWith(fresh);
    return { gpu: null, canvas: fresh };
  }
}

/**
 * A group that cuts what hangs in it where all of `planes` agree, the planes read every frame. WebGPURenderer clips
 * only this way: it ignores a material's own clippingPlanes, which WebGLRenderer clips by (the driver's view,
 * cockpit.ts). Checked against three r187, where the class is in three's WebGPU build only.
 */
function clipGroup(planes: THREE.Plane[]): THREE.Group {
  const group = new ClippingGroup();
  group.clippingPlanes = planes;
  group.clipIntersection = true;
  return group;
}

/**
 * Swaps the ported materials in, once the scene is built, and hides every mesh whose material can't be drawn yet.
 * Returns the names of what it hid, for the console and the PR.
 */
export function portScene(scene: THREE.Scene, sky: Sky, water: readonly WaterMaterial[]): string[] {
  sky.mesh.material = skyNodeMaterial(sky.uniforms, sky.defines);
  const ported = new Map<THREE.Material, THREE.Material>();
  for (const w of water) ported.set(w.material, new WaterNodeMaterial(w));
  const hidden = new Set<string>();
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object === sky.mesh) return;
    const swap = ported.get(object.material);
    if (swap) object.material = swap;
    else if (object.material instanceof THREE.ShaderMaterial) {
      object.visible = false;
      hidden.add(object.name || object.material.name || 'a ShaderMaterial');
    }
  });
  return [...hidden];
}
