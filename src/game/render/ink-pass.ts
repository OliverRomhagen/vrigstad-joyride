// The ink drawn in one pass over the screen (?lab=webgpu,ink-pass, #1027; the plan is docs/plans/ink-pass.md), in place
// of the toon style's lines on every mesh (toon-style.ts). The scene is drawn once into three targets at once: its
// colour, its view-space normals and an ink mask that says which pixels belong to something that gets ink. A pass over
// the screen then draws a line where the depth jumps (a silhouette) or the normal turns sharply (a crease), on the
// pixels of inked things only, and mixes it over the colour. No mesh needs lines of its own, so a crowd can be one
// instanced mesh (#859). The first pass of its kind: a later one (#502's bold ink, #503's retro style) chains onto this
// pipeline's output rather than making its own.
import * as THREE from 'three';
import {
  color,
  Fn,
  float,
  If,
  mix,
  mrt,
  normalView,
  output,
  packNormalToRGB,
  pass,
  perspectiveDepthToViewZ,
  screenUV,
  smoothstep,
  sRGBTransferOETF,
  toneMapping,
  toneMappingExposure,
  uniform,
  unpackRGBToNormal,
  userData,
  vec2,
  vec4,
} from 'three/tsl';
import { BlendMode, RenderPipeline, type WebGPURenderer } from 'three/webgpu';
import { AS_WRITTEN, type TslNode as N } from '#world/mesh/tsl';
import { col } from '#world/three-legacy';
import { INK_COLOR, INK_COVERS_KEY, INK_KIND_KEY } from './ink-flag';
import { wantsMsaa } from './stage';

// as today's lines (toon-style.ts): a line where faces meet at more than this, at this opacity
const CREASE_DEG = 34;
const INK_OPACITY = 0.67;
// a silhouette where the depth jumps by more than this fraction of the nearer pixel's distance: a wall seen at a
// grazing angle changes depth smoothly, by well under this from one pixel to the next at the game's distances
const SILHOUETTE_STEP = 0.02;
// a small thing's ink fades out between these distances (m), on desktop and on a touch screen: the per-mesh lines
// stopped at the far end (INK_NEAR_M, INK_NEAR_COARSE_M), with a pop
const SMALL_FADE_M = { near: 50, far: 60 } as const;
const SMALL_FADE_COARSE_M = { near: 30, far: 40 } as const;

const _size = new THREE.Vector2();

export interface ScreenInk {
  /** draws the scene and its ink, in place of the renderer's render(scene, camera) */
  render(): void;
  dispose(): void;
}

/**
 * The pass for one scene seen by one camera. `toneMapping` is the tone mapping the materials apply themselves
 * (webgpu-renderer.ts, outputAsWebGLDoes), which the ink goes through too, so it matches the lines' colour.
 */
export function screenInk(
  renderer: WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  { coarse = false, mapping }: { coarse?: boolean; mapping: THREE.ToneMapping },
): ScreenInk {
  // multisampled as the WebGL game is (wantsMsaa): below 2x, without it thin parts such as the window frames break up
  // into dots; at 2x and up it isn't needed, and at 1280x720 by 2 it made the pass about 3 ms a frame. three resolves
  // the targets before the pass over the screen reads them (WebGPU, checked on an M3)
  const scenePass = pass(scene, camera, { samples: wantsMsaa(renderer.getPixelRatio()) ? 4 : 0 });
  const covers: N = userData(INK_COVERS_KEY, 'float');
  const kind: N = userData(INK_KIND_KEY, 'float');
  const targets = mrt({
    output,
    normal: vec4(packNormalToRGB(normalView), covers),
    ink: vec4(kind, 0, 0, covers),
  });
  // the two targets blend as the material does, so a transparent one (which blends) keeps what's under it
  const blend = new BlendMode(THREE.MaterialBlending);
  targets.setBlendMode('normal', blend).setBlendMode('ink', blend);
  scenePass.setMRT(targets);

  const colour: N = scenePass.getTextureNode('output');
  const normals: N = scenePass.getTextureNode('normal');
  const mask: N = scenePass.getTextureNode('ink');
  const depth: N = scenePass.getTextureNode('depth');
  const near = uniform(camera.near).onRenderUpdate(() => camera.near);
  const far = uniform(camera.far).onRenderUpdate(() => camera.far);
  const texel = uniform(new THREE.Vector2()).onRenderUpdate(() => {
    renderer.getDrawingBufferSize(_size);
    return _size.set(1 / _size.x, 1 / _size.y);
  });
  const fog = scene.fog instanceof THREE.FogExp2 ? scene.fog : null;
  const fogDensity = uniform(fog?.density ?? 0).onRenderUpdate(() => fog?.density ?? 0);
  const fade = coarse ? SMALL_FADE_COARSE_M : SMALL_FADE_M;
  const cosCrease = Math.cos((CREASE_DEG * Math.PI) / 180);
  // the lines' colour as the lines' material draws it: tone-mapped and encoded by the material, as every colour in
  // the frame already is (outputAsWebGLDoes)
  const inkRgb: N = sRGBTransferOETF(toneMapping(mapping, toneMappingExposure, color(col(INK_COLOR))));

  const distanceAt = (uv: N): N => perspectiveDepthToViewZ(depth.sample(uv).x, near, far).negate();
  const normalAt = (uv: N): N => unpackRGBToNormal(normals.sample(uv).xyz);

  const inked = Fn(() => {
    const uv: N = screenUV;
    const here = colour.sample(uv);
    const result = vec4(here).toVar();
    const inkKind: N = mask.sample(uv).x;
    If(inkKind.greaterThan(0.25), () => {
      const d: N = distanceAt(uv);
      const n: N = normalAt(uv);
      const right: N = uv.add(vec2(texel.x, 0));
      const down: N = uv.add(vec2(0, texel.y));
      const left: N = uv.sub(vec2(texel.x, 0));
      const up: N = uv.sub(vec2(0, texel.y));
      // a silhouette on the nearer side of a depth jump only, so it is one pixel wide and on the thing in front
      const step: N = d.mul(SILHOUETTE_STEP);
      const farther: N = distanceAt(right)
        .sub(d)
        .greaterThan(step)
        .or(distanceAt(down).sub(d).greaterThan(step))
        .or(distanceAt(left).sub(d).greaterThan(step))
        .or(distanceAt(up).sub(d).greaterThan(step));
      // a crease against the pixel to the right and the one below only, so it isn't drawn twice, two pixels wide
      const creased: N = n
        .dot(normalAt(right))
        .lessThan(cosCrease)
        .or(n.dot(normalAt(down)).lessThan(cosCrease));
      const line: N = farther.or(creased).select(float(1), float(0));
      // a small thing's ink fades out with distance; a piece of the houses' keeps it
      const small: N = inkKind.lessThan(0.75);
      const distanceFade: N = small.select(float(1).sub(smoothstep(fade.near, fade.far, d)), float(1));
      // into the fog, as the lines are fogged: three's FogExp2, 1 − exp(−(density · distance)²)
      const fogged: N = fogDensity.mul(d).pow2().negate().exp();
      const alpha: N = line.mul(INK_OPACITY).mul(distanceFade).mul(fogged);
      result.rgb.assign(mix(here.rgb, inkRgb, alpha));
    });
    return result;
  });

  const pipeline = new RenderPipeline(renderer, inked());
  // the materials already tone-map and encode their colours (outputAsWebGLDoes), so the pipeline converts nothing, and
  // its own quad is marked as written: that patch would otherwise tone-map and encode the finished frame a second time.
  // three r187 keeps the quad as _quadMesh, which it doesn't document: check it when three is upgraded
  pipeline.outputColorTransform = false;
  (pipeline as unknown as { _quadMesh: { material: THREE.Material } })._quadMesh.material.userData[AS_WRITTEN] = true;
  return {
    render: () => pipeline.render(),
    dispose: () => {
      pipeline.dispose();
      scenePass.dispose();
    },
  };
}
