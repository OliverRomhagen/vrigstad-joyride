// The game's and the map's renderer (#876, measured in #57): three's WebGPURenderer, which uses WebGPU where the
// browser has it and WebGL 2 where it doesn't, or where WebGPU throws as it starts (`?gpu=webgl2` forces the fallback,
// to measure it). A start that doesn't settle in time is started again on WebGL 2 (startOnCanvas); where that fails
// too, the page can't draw. Nothing makes a WebGLRenderer since #876.
//
// WebGPURenderer turns the ordinary materials into node materials by itself, but it can't run hand-written GLSL: a
// ShaderMaterial isn't drawn, and an onBeforeCompile patch is ignored. portScene swaps in the TSL ports of the sky, the
// water and the sunlight streaks, and hides the shaders that have no port yet, so they're listed rather than throwing
// every frame. A patch on an ordinary material is drawn by the renderer's own conversion instead (drawFlakes, for the
// paint's flakes).
import * as THREE from 'three';
import { sRGBTransferOETF, toneMapping, toneMappingExposure, vec4 } from 'three/tsl';
import { ClippingGroup, NodeMaterial, WebGPURenderer } from 'three/webgpu';
import type { RenderInfo } from '#game/presentation/debug-overlay';
import { AS_WRITTEN, type TslNode as N } from '#world/mesh/tsl';
import type { WaterMaterial } from '#world/mesh/water-material';
import { WaterNodeMaterial } from '#world/mesh/water-node-material';
import { forceWebGL2, GPU_PARAM, GpuBackend } from './gpu-backend';
import type { LitWindows } from './lit-windows';
import { drawFlakes } from './paint-flakes-node';
import { drawPointsAtSize } from './sized-points';
import type { Sky } from './sky';
import { skyNodeMaterial } from './sky-node';
import type { StreetLights } from './street-lights';
import { expFog, haloNodeMaterial, poolNodeMaterial, windowGlowNodeMaterial } from './street-lights-node';
import type { SunStreaks } from './sun-streaks';
import { sunStreaksNodeMaterial } from './sun-streaks-node';

/**
 * How long the page waits for WebGPU's device before it starts the renderer again on WebGL 2 (ms). The game waits on the
 * start, so a browser whose adapter or device request never settles would otherwise hang on the intro. A start takes
 * well under a second on the laptops measured. Once the loader of #542 exists, the start is one of its parts that Start
 * waits for, and this is when that part counts as failed: the game then plays on WebGL 2.
 */
const START_TIMEOUT_MS = 8000;
/** How long the second start, on WebGL 2, may take (ms): it does nothing asynchronous of its own, so it settles at once. */
const RETRY_TIMEOUT_MS = 2000;
// what a GPU emulated in software calls itself: SwiftShader (Chrome's, which CI's smoke tests draw on), Mesa's llvmpipe and
// softpipe, and Windows' Microsoft Basic Render Driver
const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|basic render/i;
// what Chrome and Safari give as WebGL's plain renderer name, which says nothing of the GPU
const MASKED_GPU_NAME = 'WebKit WebGL';

/** what three says of a lost device */
type DeviceLostInfo = Parameters<WebGPURenderer['onDeviceLost']>[0];

export interface WebGPUStart {
  renderer: WebGPURenderer;
  backend: GpuBackend;
  /** the GPU is emulated in software (isSoftwareGpu), where a multisampled pass costs seconds (#1213) */
  softwareGpu: boolean;
  maxAnisotropy: number;
  maxTextureSize: number;
  /** the part of `renderer.info` the dev overlay reads, in WebGLRenderer's shape: WebGPU's `calls` counts renders, not draws */
  info: RenderInfo;
  /** sets the output up as WebGLRenderer's and the paint's flakes, then portScene; handed out here with the renderer it ports for */
  port: typeof portScene;
  clipGroup: typeof clipGroup;
  /**
   * the tone mapping the materials apply themselves once port has run, for the ink drawn in one pass over the screen
   * (ink-pass.ts), whose output step matches it; the game makes that pass, so the map, which has no ink, doesn't load it
   */
  readonly mapping: THREE.ToneMapping;
  /**
   * Calls `lost` when the device is lost, after three's own handler has stopped the drawing; at once if it was lost
   * before this was called, while the page was still setting up. Without it, a loss in that window showed only a black
   * canvas. One handler: a second replaces the first.
   */
  whenLost(lost: (info: DeviceLostInfo) => void): void;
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
function outputAsWebGLDoes(renderer: WebGPURenderer): THREE.ToneMapping {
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
  holdOutputOff(renderer);
  return mapping;
}

/**
 * Turns the renderer's own tone mapping and encoding off, for good. The materials took the tone mapping in
 * outputAsWebGLDoes, once: setting either back on later would bring three's output pass back and apply both twice
 * (#998), so a later write of another value is ignored with a warning. three's own writes pass: it only saves and
 * restores these around a pass of its own, or sets them off.
 */
export function holdOutputOff(renderer: Pick<WebGPURenderer, 'toneMapping' | 'outputColorSpace'>) {
  const hold = <K extends 'toneMapping' | 'outputColorSpace'>(key: K, value: WebGPURenderer[K]) =>
    Object.defineProperty(renderer, key, {
      configurable: true,
      enumerable: true,
      get: () => value,
      set: (next: WebGPURenderer[K]) => {
        if (next !== value)
          console.warn(
            `WebGPU renderer ignores renderer.${key} = ${next}: the materials tone-map and encode by themselves`,
          );
      },
    });
  hold('toneMapping', THREE.NoToneMapping);
  hold('outputColorSpace', THREE.LinearSRGBColorSpace);
}

/** What a WebGPU device says of its adapter (GPUAdapterInfo; isFallbackAdapter is newer than the rest, so optional) */
interface GpuAdapterInfo {
  vendor?: string;
  architecture?: string;
  description?: string;
  isFallbackAdapter?: boolean;
}

/**
 * Whether the GPU is emulated in software: a fallback WebGPU adapter, or an adapter or WebGL context that names a software
 * renderer (SOFTWARE_GPU). WebGL's plain renderer name is read first: Firefox gives the real one there, and warns that
 * WEBGL_debug_renderer_info is deprecated. Only when it is the masked name (MASKED_GPU_NAME, as Chrome's is) is the
 * unmasked one asked for. A browser that hides both, as Safari does, counts as a real GPU.
 */
export function isSoftwareGpu(
  gpu: GpuAdapterInfo | Pick<WebGL2RenderingContext, 'getExtension' | 'getParameter' | 'RENDERER'> | null | undefined,
): boolean {
  if (!gpu) return false;
  if ('getParameter' in gpu) {
    const names = (name: unknown) => typeof name === 'string' && SOFTWARE_GPU.test(name);
    const plain = gpu.getParameter(gpu.RENDERER);
    if (names(plain)) return true;
    if (plain !== MASKED_GPU_NAME) return false;
    const debug = gpu.getExtension('WEBGL_debug_renderer_info');
    return !!debug && names(gpu.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  }
  return (
    !!gpu.isFallbackAdapter ||
    SOFTWARE_GPU.test(`${gpu.vendor ?? ''} ${gpu.architecture ?? ''} ${gpu.description ?? ''}`)
  );
}

/**
 * Keeps a lost device for the page's handler, which is only set once the page has set itself up: three looks
 * onDeviceLost up when the device is lost, so a loss from here on is kept, and handed to the handler when it comes
 * (whenLost). three's own handler still runs first, and stops the drawing.
 */
export function keepDeviceLoss(renderer: Pick<WebGPURenderer, 'onDeviceLost'>): WebGPUStart['whenLost'] {
  const stopDrawing = renderer.onDeviceLost.bind(renderer);
  let lostBefore: DeviceLostInfo | null = null;
  let handler: ((info: DeviceLostInfo) => void) | null = null;
  renderer.onDeviceLost = info => {
    stopDrawing(info);
    if (handler) handler(info);
    else lostBefore = info;
  };
  return lost => {
    handler = lost;
    if (lostBefore) lost(lostBefore);
  };
}

/**
 * Makes the renderer and waits for its device; throws where neither WebGPU nor WebGL 2 can start. `antialias` is
 * fixed when the renderer is made, so the page decides it from the pixel ratio it will draw at (wantsMsaa in stage.ts).
 */
async function startWebGPU(canvas: HTMLCanvasElement, search: string, antialias: boolean): Promise<WebGPUStart> {
  const forceWebGL = new URLSearchParams(search).get(GPU_PARAM) === GpuBackend.WEBGL2;
  const renderer = new WebGPURenderer({ canvas, antialias, forceWebGL });
  const whenLost = keepDeviceLoss(renderer); // before init(), which may lose the device already
  // a start that fails here has nothing to free: three r187's dispose() frees only a renderer that finished init()
  await renderer.init();
  // the backends aren't typed in three's declarations past these flags and the context they hold
  const backend = renderer.backend as unknown as {
    isWebGPUBackend?: boolean;
    device?: { limits: { maxTextureDimension2D: number }; adapterInfo?: GpuAdapterInfo };
    gl?: WebGL2RenderingContext;
  };
  const isWebGPU = !!backend.isWebGPUBackend;
  const maxTextureSize = isWebGPU
    ? (backend.device?.limits.maxTextureDimension2D ?? 8192)
    : (backend.gl?.getParameter(backend.gl.MAX_TEXTURE_SIZE) ?? 4096);
  const softwareGpu = isWebGPU ? isSoftwareGpu(backend.device?.adapterInfo) : isSoftwareGpu(backend.gl ?? null);
  const { info } = renderer;
  // the tone mapping the materials apply themselves, once port has taken it over from the renderer
  let mapping: THREE.ToneMapping = renderer.toneMapping;
  return {
    renderer,
    backend: isWebGPU ? GpuBackend.WEBGPU : GpuBackend.WEBGL2,
    softwareGpu,
    maxAnisotropy: renderer.getMaxAnisotropy(),
    maxTextureSize,
    clipGroup,
    port: (...args) => {
      // after the page's setUpRenderer, whose tone mapping and exposure this takes over
      mapping = outputAsWebGLDoes(renderer);
      drawFlakes(renderer);
      return portScene(...args);
    },
    get mapping() {
      return mapping;
    },
    whenLost,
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
 * startWebGPU, and where it doesn't settle in time (an adapter request that hangs), the same renderer started again on
 * WebGL 2. Where WebGPU throws instead, three has already fallen back to WebGL 2 inside the first start, so a first
 * start that fails means WebGL 2 failed too, and the second only tries it once more. The first start, still running
 * after a timeout, would take WebGL 2's context on its canvas if WebGPU failed in it later, so the second start draws
 * on a fresh canvas, returned here: a copy with the same id and attributes, put where the old one was. `gpu` is null
 * where neither starts, and the page shows that it can't draw. Nothing may listen on the canvas before this is called.
 * `retryOnWebGL2: false` skips the second start, for a start that is itself the rescue of a WebGL 2 start that failed.
 */
export async function startOnCanvas(
  canvas: HTMLCanvasElement,
  search: string,
  antialias: boolean,
  { retryOnWebGL2 = true, start = startWebGPU, timeoutMs = START_TIMEOUT_MS } = {},
): Promise<{ gpu: WebGPUStart | null; canvas: HTMLCanvasElement }> {
  const first = await startWithin(start(canvas, search, antialias), timeoutMs);
  if (first) return { gpu: first, canvas };
  const fresh = canvas.cloneNode() as HTMLCanvasElement;
  canvas.replaceWith(fresh);
  // a start already forced onto WebGL 2 (?gpu=webgl2, the Force WebGL 2 setting, a tab after two lost devices) has
  // nothing left to fall back to, nor has a rescue whose WebGL 2 start already failed
  if (!retryOnWebGL2 || new URLSearchParams(search).get(GPU_PARAM) === GpuBackend.WEBGL2)
    return { gpu: null, canvas: fresh };
  console.warn('Starting the renderer again on WebGL 2');
  return {
    gpu: await startWithin(start(fresh, forceWebGL2(search), antialias), Math.min(timeoutMs, RETRY_TIMEOUT_MS)),
    canvas: fresh,
  };
}

/** A start, or null with a warning when it fails or takes longer than `timeoutMs`; one that starts too late is freed. */
async function startWithin(started: Promise<WebGPUStart>, timeoutMs: number): Promise<WebGPUStart | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no renderer after ${timeoutMs} ms`)), timeoutMs);
  });
  try {
    return await Promise.race([started, timedOut]);
  } catch (err) {
    console.warn('Renderer failed to start', err);
    started.then(
      late => disposeQuietly(late.renderer),
      () => {},
    );
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Frees a renderer that is no longer used. three's dispose() is async; an error in it changes nothing here. */
function disposeQuietly(renderer: WebGPURenderer) {
  Promise.resolve()
    .then(() => renderer.dispose())
    .catch(() => {});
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

/** A lit-window material that can be swapped for its WebGPU port: LitWindows and WindowSpill */
export type WindowGlow = Pick<LitWindows, 'portMaterial'>;

/**
 * Swaps the ported materials in, once the scene is built, and hides every mesh whose material can't be drawn yet.
 * Returns the names of what it hid, for the console and the PR. A port that throws is warned about and left out: the
 * sky is then hidden, as the renderer would fail on its shader every frame, and the water keeps its own material, drawn
 * without its patch. This catches only what fails while a port is made (a uniform or define it expects is gone): TSL
 * builds the shader at the first render, where a mistake in the port still fails. The materials swapped out are freed
 * when their owner frees its own, so dispose() frees the ones in use.
 */
export function portScene(
  scene: THREE.Scene,
  sky: Sky,
  water: readonly WaterMaterial[],
  streaks: SunStreaks | null,

  lamps: Pick<StreetLights, 'portMaterials'> | null,
  windowGlows: readonly WindowGlow[] = [],
): string[] {
  const hidden = new Set<string>();
  // the streaks' quad, like the sky, is swapped before the walk below, which would hide its ShaderMaterial
  if (streaks)
    try {
      const glsl = streaks.quad.material as THREE.ShaderMaterial;
      streaks.quad.material = sunStreaksNodeMaterial(streaks.uniforms, glsl);
      glsl.dispose(); // SunStreaks.dispose() frees the quad's material, now the port
    } catch (err) {
      console.warn('WebGPU renderer could not port the sunlight streaks', err);
      // out of the scene, not hidden: SunStreaks.update shows a hidden quad again, but keeps one out of the scene hidden
      streaks.quad.removeFromParent();
      hidden.add('the sunlight streaks');
    }
  // the lamps' pools and halos fade to black in the fog; a port that throws while it is made leaves three's own
  // conversion of them, drawn with the fog's pale colour, as before the port (a mistake in its shader fails at the first
  // render instead, as above)
  const fog = expFog(scene);
  if (lamps && fog)
    try {
      lamps.portMaterials((pools, halos) => {
        const pool = poolNodeMaterial(pools, fog);
        try {
          return [pool, haloNodeMaterial(halos, fog)];
        } catch (err) {
          pool.dispose(); // made, but never drawn
          throw err;
        }
      });
    } catch (err) {
      console.warn("WebGPU renderer could not port the street lamps' fog", err);
    }
  // the lit windows' panes and cones likewise: a failed port leaves them as three converts them
  if (fog)
    for (const glow of windowGlows)
      try {
        glow.portMaterial(source => windowGlowNodeMaterial(source, fog));
      } catch (err) {
        console.warn("WebGPU renderer could not port the lit windows' fog", err);
      }
  try {
    const glsl = sky.mesh.material;
    sky.mesh.material = skyNodeMaterial(sky.uniforms, sky.defines);
    glsl.dispose(); // Sky.dispose() frees the mesh's material, now the port
  } catch (err) {
    console.warn('WebGPU renderer could not port the sky', err);
    sky.mesh.visible = false;
    hidden.add(sky.mesh.name || 'the sky');
  }
  for (const name of portMeshes(scene, water, sky.mesh)) hidden.add(name);
  // after the material ports above, so a sprite takes over a ported points material rather than the one it replaced
  const points: THREE.Points[] = [];
  scene.traverse(object => {
    if (object instanceof THREE.Points) points.push(object);
  });
  for (const p of points)
    try {
      drawPointsAtSize(p);
    } catch (err) {
      console.warn(`WebGPU renderer could not draw ${p.name || 'a glow'} at its size`, err); // drawn one pixel wide, as before
    }
  return [...hidden];
}

/**
 * Swaps each water material for its TSL port on the meshes that use it, and hides every other mesh whose hand-written
 * shader can't be drawn. Returns the names of what it hid. `skip` is left as it is (the game's sky, swapped before).
 * The map calls it alone: the water is the only hand-written shader it draws, and its colours are used as written, so
 * it takes none of the game's output (outputAsWebGLDoes).
 */
export function portMeshes(scene: THREE.Scene, water: readonly WaterMaterial[], skip?: THREE.Object3D): string[] {
  const hidden = new Set<string>();
  const ported = new Map<THREE.Material, THREE.Material>();
  for (const w of water)
    try {
      const node = new WaterNodeMaterial(w);
      // WaterMaterial.dispose() frees its own material, no longer drawn: the port goes with it
      w.material.addEventListener('dispose', () => node.dispose());
      ported.set(w.material, node);
    } catch (err) {
      console.warn('WebGPU renderer could not port the water', err);
    }
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object === skip) return;
    const swap = ported.get(object.material);
    if (swap) object.material = swap;
    else if (object.material instanceof THREE.ShaderMaterial) {
      object.visible = false;
      hidden.add(object.name || object.material.name || 'a ShaderMaterial');
    }
  });
  return [...hidden];
}
