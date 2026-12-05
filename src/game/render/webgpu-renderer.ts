// The WebGPU spike (?lab=webgpu, #57): draws the game with three's WebGPURenderer, which uses WebGPU where the browser
// has it and WebGL 2 where it doesn't (`?gpu=webgl2` forces the fallback, to measure it). Loaded with import() behind
// the flag, so without it the page makes a WebGLRenderer exactly as before.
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
import { GpuBackend } from './gpu-backend';
import { inkNodeMaterial } from './ink-node';
import { type ScreenInk, screenInk } from './ink-pass';
import { drawFlakes } from './paint-flakes-node';
import { drawPointsAtSize } from './sized-points';
import type { Sky } from './sky';
import { skyNodeMaterial } from './sky-node';
import type { StreetLights } from './street-lights';
import { expFog, haloNodeMaterial, poolNodeMaterial } from './street-lights-node';
import type { SunStreaks } from './sun-streaks';
import { sunStreaksNodeMaterial } from './sun-streaks-node';

/**
 * How long the page waits for WebGPU's device before it draws with a WebGLRenderer instead (ms). The game waits on the
 * start, so a browser whose adapter or device request never settles would otherwise hang on the intro. A start takes
 * well under a second on the laptops measured. Once the loader of #542 exists, the start is one of its parts that Start
 * waits for, and this is when that part counts as failed: the game then plays on WebGL.
 */
const START_TIMEOUT_MS = 8000;

export interface WebGPUStart {
  renderer: WebGPURenderer;
  /** the ink lines' material, pulled towards the camera in TSL (ink-node.ts), for ToonStyle's portInk; reached through this lazy start so three/webgpu loads only behind the lab's import() */
  portInk: typeof inkNodeMaterial;
  backend: GpuBackend;
  maxAnisotropy: number;
  maxTextureSize: number;
  /** the part of `renderer.info` the dev overlay reads, in WebGLRenderer's shape: WebGPU's `calls` counts renders, not draws */
  info: RenderInfo;
  /** sets the output up as WebGLRenderer's and the paint's flakes, then portScene; handed out here so the page needs no second import() */
  port: typeof portScene;
  clipGroup: typeof clipGroup;
  /**
   * the ink drawn in one pass over the screen (ink-pass.ts, ?lab=ink-pass), for ToonStyle's screenInk; made after
   * port, whose output step it matches. Reached through this lazy start so three/webgpu loads only behind the lab
   */
  screenInk(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    opts: { coarse?: boolean; overlays?: readonly THREE.Object3D[] },
  ): ScreenInk;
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
            `Lab: webgpu ignores renderer.${key} = ${next}: the materials tone-map and encode by themselves`,
          );
      },
    });
  hold('toneMapping', THREE.NoToneMapping);
  hold('outputColorSpace', THREE.LinearSRGBColorSpace);
}

/**
 * Makes the renderer and waits for its device; throws where neither WebGPU nor WebGL 2 can start. `antialias` is
 * fixed when the renderer is made, so the page decides it from the pixel ratio it will draw at (wantsMsaa in stage.ts).
 */
async function startWebGPU(canvas: HTMLCanvasElement, search: string, antialias: boolean): Promise<WebGPUStart> {
  const forceWebGL = new URLSearchParams(search).get('gpu') === GpuBackend.WEBGL2;
  const renderer = new WebGPURenderer({ canvas, antialias, forceWebGL });
  // a start that fails here has nothing to free: three r187's dispose() frees only a renderer that finished init()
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
  // the tone mapping the materials apply themselves, once port has taken it over from the renderer
  let mapping: THREE.ToneMapping = renderer.toneMapping;
  return {
    renderer,
    portInk: inkNodeMaterial,
    backend: isWebGPU ? GpuBackend.WEBGPU : GpuBackend.WEBGL2,
    maxAnisotropy: renderer.getMaxAnisotropy(),
    maxTextureSize,
    clipGroup,
    port: (...args) => {
      // after the page's setUpRenderer, whose tone mapping and exposure this takes over
      mapping = outputAsWebGLDoes(renderer);
      drawFlakes(renderer);
      return portScene(...args);
    },
    screenInk: (scene, camera, opts) => screenInk(renderer, scene, camera, { ...opts, mapping }),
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
  antialias: boolean,
  start = startWebGPU,
  timeoutMs = START_TIMEOUT_MS,
): Promise<{ gpu: WebGPUStart | null; canvas: HTMLCanvasElement }> {
  const started = start(canvas, search, antialias);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no renderer after ${timeoutMs} ms`)), timeoutMs);
  });
  try {
    return { gpu: await Promise.race([started, timedOut]), canvas };
  } catch (err) {
    console.warn('Lab: webgpu failed', err);
    // one that starts after all, too late, is freed: the page has already made a WebGLRenderer
    started.then(
      late => disposeQuietly(late.renderer),
      () => {},
    );
    const fresh = canvas.cloneNode() as HTMLCanvasElement;
    canvas.replaceWith(fresh);
    return { gpu: null, canvas: fresh };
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
): string[] {
  const hidden = new Set<string>();
  // the streaks' quad, like the sky, is swapped before the walk below, which would hide its ShaderMaterial
  if (streaks)
    try {
      const glsl = streaks.quad.material as THREE.ShaderMaterial;
      streaks.quad.material = sunStreaksNodeMaterial(streaks.uniforms, glsl);
      glsl.dispose(); // SunStreaks.dispose() frees the quad's material, now the port
    } catch (err) {
      console.warn('Lab: webgpu could not port the sunlight streaks', err);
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
      console.warn("Lab: webgpu could not port the street lamps' fog", err);
    }
  try {
    const glsl = sky.mesh.material;
    sky.mesh.material = skyNodeMaterial(sky.uniforms, sky.defines);
    glsl.dispose(); // Sky.dispose() frees the mesh's material, now the port
  } catch (err) {
    console.warn('Lab: webgpu could not port the sky', err);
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
      console.warn(`Lab: webgpu could not draw ${p.name || 'a glow'} at its size`, err); // drawn one pixel wide, as before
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
      console.warn('Lab: webgpu could not port the water', err);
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
