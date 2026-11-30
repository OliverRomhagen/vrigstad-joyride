// The WebGPU spike (?lab=webgpu, #57): draws the game with three's WebGPURenderer, which uses WebGPU where the browser
// has it and WebGL 2 where it doesn't (`?gpu=webgl2` forces the fallback, to measure it). Loaded with import() behind
// the flag, so without it the page makes a WebGLRenderer exactly as before.
//
// WebGPURenderer turns the ordinary materials into node materials by itself, but it can't run hand-written GLSL: a
// ShaderMaterial isn't drawn, and an onBeforeCompile patch is ignored. portScene swaps in the TSL ports of the sky and
// the water, and hides the shaders that have no port yet, so they're listed rather than throwing every frame.
import * as THREE from 'three';
import { densityFogFactor, fog, sRGBTransferEOTF, uniform } from 'three/tsl';
import { ColorSpaceNode, WebGPURenderer } from 'three/webgpu';
import type { WaterMaterial } from '../../world/mesh/water-material';
import { WaterNodeMaterial } from '../../world/mesh/water-node-material';
import type { Sky } from './sky';
import { skyNodeMaterial } from './sky-node';

const GpuBackend = { WEBGPU: 'webgpu', WEBGL2: 'webgl2' } as const;
type GpuBackend = (typeof GpuBackend)[keyof typeof GpuBackend];

/** The part of `renderer.info` the dev overlay reads, in WebGLRenderer's shape: WebGPU's `calls` counts renders, not draws. */
export interface GpuRenderInfo {
  render: { calls: number; triangles: number };
  memory: { geometries: number; textures: number };
}

export interface WebGPUStart {
  renderer: WebGPURenderer;
  backend: GpuBackend;
  maxAnisotropy: number;
  maxTextureSize: number;
  info: GpuRenderInfo;
  /** portScene, handed out here so the page calls it without a second import() */
  port: typeof portScene;
}

/**
 * The game turns three's colour management off (three-legacy.ts). WebGLRenderer still decodes sRGB textures and encodes
 * its output to sRGB then, but WebGPURenderer skips every conversion, so the frame comes out dark and saturated. This
 * makes its conversions run as WebGLRenderer's do. A real move would turn colour management on instead (#600).
 */
function convertColoursAsWebGLDoes() {
  const proto = ColorSpaceNode.prototype as unknown as { setup(this: unknown, builder: unknown): unknown };
  const setup = proto.setup;
  proto.setup = function (builder) {
    const was = THREE.ColorManagement.enabled;
    THREE.ColorManagement.enabled = true;
    try {
      return setup.call(this, builder);
    } finally {
      THREE.ColorManagement.enabled = was;
    }
  };
}

/** Makes the renderer and waits for its device; throws where neither WebGPU nor WebGL 2 can start. */
export async function startWebGPU(canvas: HTMLCanvasElement, search: string): Promise<WebGPUStart> {
  convertColoursAsWebGLDoes();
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
    port: portScene,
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
 * Swaps the ported materials in, once the scene is built, and hides every mesh whose material can't be drawn yet.
 * Returns the names of what it hid, for the console and the PR.
 */
export function portScene(scene: THREE.Scene, sky: Sky, water: readonly WaterMaterial[]): string[] {
  sky.mesh.material = skyNodeMaterial(sky.uniforms, sky.defines);
  // WebGLRenderer adds fog after the output's sRGB encoding, so its colour is written in sRGB; this renderer adds it
  // before, so the colour is decoded first. The daylight recolours it in place, which the uniform reads
  if (scene.fog instanceof THREE.FogExp2) {
    const { color, density } = scene.fog;
    (scene as THREE.Scene & { fogNode: unknown }).fogNode = fog(
      sRGBTransferEOTF(uniform(color)),
      densityFogFactor(density),
    );
  }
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
