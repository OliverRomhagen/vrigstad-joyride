// The ink drawn in one pass over the screen (#1027; the plan is docs/plans/ink-pass.md), in place
// of the toon style's lines on every mesh (toon-style.ts). The scene is drawn once into two targets at once: its colour
// and an ink mask that says which pixels belong to something that gets ink, and how near each is to one of its mesh's
// ink edges, the creases and open edges the per-mesh lines draw, which the toon style bakes into each inked geometry
// (bakeInkEdges in ink-edges.ts). A pass over the screen then draws those edges, and a line where the depth jumps (a
// silhouette, which outlines a round shape too), on the pixels of inked things only, and mixes it over the colour. No
// mesh needs lines of its own, so a crowd can be one instanced mesh (#859). The first pass of its kind: a later one (#502's bold ink,
// #503's retro style) chains onto this pipeline's output rather than making its own.
import * as THREE from 'three';
import {
  attribute,
  color,
  dFdx,
  dFdy,
  Fn,
  float,
  If,
  mix,
  mrt,
  output,
  pass,
  perspectiveDepthToViewZ,
  screenUV,
  smoothstep,
  sRGBTransferOETF,
  toneMapping,
  toneMappingExposure,
  uniform,
  userData,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { BlendMode, type NodeBuilder, RenderPipeline, type WebGPURenderer } from 'three/webgpu';
import { AS_WRITTEN, type TslNode as N } from '#world/mesh/tsl';
import { col, srgb } from '#world/three-legacy';
import { GpuBackend } from './gpu-backend';
import { FULL, OPEN_EDGE_STEP } from './ink-edges';
import { INK_COLOR, INK_COVERS_KEY, INK_EDGE_ATTRIBUTE, INK_KIND_KEY } from './ink-flag';
import { wantsMsaa } from './stage';

// as today's lines (toon-style.ts)
const INK_OPACITY = 0.67;
// half an edge's line, in device pixels from the edge, as each of the two faces at a crease draws its half: a line of
// one device pixel, as the per-mesh lines are. A screen of one device pixel to a CSS pixel gets a little more, as its
// thin lines read fainter than the per-mesh lines, which the multisampling spreads over the pixels beside them
const EDGE_HALF_PX = 0.5;
const EDGE_HALF_LOW_DPR_PX = 0.7;
// a coordinate's change across a pixel is never taken as less than this, so an edge without ink, whose coordinate is
// 1 all over its triangle, is far away instead of divided by 0
const MIN_STEP = 1e-6;
// a silhouette where the depth bends by more than this fraction of the pixel's distance, measured as the second
// difference across it (left + right − 2 · here), on the nearer side. A flat wall seen at a grazing angle changes depth
// by 2% or more from one pixel to the next 70 m off, but at a steady rate, so its second difference stays near 0
const SILHOUETTE_STEP = 0.02;
// a small thing's ink fades out between these distances (m), on desktop and on a touch screen: the per-mesh lines
// stopped at the far end (INK_NEAR_M, INK_NEAR_COARSE_M), with a pop
const SMALL_FADE_M = { near: 50, far: 60 } as const;
const SMALL_FADE_COARSE_M = { near: 30, far: 40 } as const;
// a pixel is inked when at least this much of it belongs to something inked: multisampling averages the mask at edges
const INKED_COVERAGE = 0.1;
/**
 * The layer the drawn-on-top objects (`overlays`) are moved to, out of the scene pass: a full-screen effect with its
 * own fragment shader (the sun's streaks) writes no mask, which WebGPU refuses to draw into these targets,
 * so the whole frame is lost. Each is drawn instead in a small scene of its own, by a stand-in that shares its geometry
 * and material, and screen-blended over the inked frame, as its own blending does today.
 */
const OVERLAY_LAYER = 31;

const _size = new THREE.Vector2();

export interface ScreenInk {
  /** draws the scene and its ink, in place of the renderer's render(scene, camera) */
  render(): void;
  dispose(): void;
}

/** The parts of the renderer three's scene pass switches to its own while it draws, and puts back only if nothing throws. */
type PassState = Pick<
  WebGPURenderer,
  | 'getRenderTarget'
  | 'setRenderTarget'
  | 'getMRT'
  | 'setMRT'
  | 'autoClear'
  | 'autoClearColor'
  | 'autoClearDepth'
  | 'autoClearStencil'
  | 'opaque'
  | 'transparent'
  | 'contextNode'
  | 'lighting'
>;

/** The renderer's plain settings the scene pass changes, beside its target and MRT. */
type HeldSettings = Pick<
  PassState,
  | 'autoClear'
  | 'autoClearColor'
  | 'autoClearDepth'
  | 'autoClearStencil'
  | 'opaque'
  | 'transparent'
  | 'contextNode'
  | 'lighting'
>;

/**
 * Notes what three r187's `PassNode.updateBefore` changes on the renderer (`hold`) and puts it back (`restore`). A throw
 * inside the pass skips three's own restore, and the renderer would then draw every later frame, the plain fallback's
 * too, into the pass's offscreen target instead of the screen. Made once per pass and held again before each draw, so a
 * frame allocates nothing for the rare one that throws.
 * Only the renderer's target, MRT and these settings: the rest three changes in a pass needs no hold here.
 * `RenderPipeline.render` also switches the tone mapping and output colour space, which holdOutputOff
 * (webgpu-renderer.ts) pins anyway, and XR, which is never on. `PassNode` touches the camera's layer mask and the
 * scene's override material only when given `setLayers` or an `overrideMaterial`, which this pass doesn't use: one that
 * does needs them held too.
 */
export class RendererStateHold {
  private target: Parameters<PassState['setRenderTarget']>[0] = null;
  private mrt: Parameters<PassState['setMRT']>[0] = null;
  private readonly settings: HeldSettings;
  constructor(private readonly renderer: PassState) {
    this.settings = pickSettings(renderer);
  }
  hold() {
    const { renderer, settings } = this;
    this.target = renderer.getRenderTarget();
    this.mrt = renderer.getMRT();
    settings.autoClear = renderer.autoClear;
    settings.autoClearColor = renderer.autoClearColor;
    settings.autoClearDepth = renderer.autoClearDepth;
    settings.autoClearStencil = renderer.autoClearStencil;
    settings.opaque = renderer.opaque;
    settings.transparent = renderer.transparent;
    settings.contextNode = renderer.contextNode;
    settings.lighting = renderer.lighting;
  }
  restore() {
    this.renderer.setRenderTarget(this.target);
    this.renderer.setMRT(this.mrt);
    Object.assign(this.renderer, this.settings);
  }
}

function pickSettings(renderer: PassState): HeldSettings {
  const { autoClear, autoClearColor, autoClearDepth, autoClearStencil, opaque, transparent, contextNode, lighting } =
    renderer;
  return { autoClear, autoClearColor, autoClearDepth, autoClearStencil, opaque, transparent, contextNode, lighting };
}

/** What a scene pass's samples are decided from (passSamples). */
export interface PassGpu {
  softwareGpu?: boolean;
  backend?: GpuBackend;
  /** the pixel ratio the game started at: MSAA stays as chosen then, whatever the ratio drops to (sim/pixel-ratio.ts) */
  startRatio?: number;
}

/**
 * How many samples a pixel the scene pass takes: multisampled as the renderer's canvas is (wantsMsaa): below 2x, without
 * it thin parts such as the window frames break up into dots; at 2x and up it isn't needed, and at 1280x720 by 2 it made
 * the pass about 3 ms a frame. three resolves the targets before the pass over the screen reads them (WebGPU, checked on
 * an M3). Not on a GPU emulated in software (`softwareGpu`, the smoke tests' SwiftShader): there the multisampled pass
 * made the start about 4 s slower and each frame nearly twice as long (#1213), which the dots aren't worth. Nor on the
 * WebGL 2 fallback, which resolves each of the multisampled targets on its own: on a phone at 1.5x the pass cost about
 * 6 ms a frame there against nothing on WebGPU (#1212).
 */
export const passSamples = (
  renderer: Pick<WebGPURenderer, 'getPixelRatio'>,
  { softwareGpu = false, backend = GpuBackend.WEBGPU, startRatio }: PassGpu,
) => (!softwareGpu && backend !== GpuBackend.WEBGL2 && wantsMsaa(startRatio ?? renderer.getPixelRatio()) ? 4 : 0);

/**
 * A pass over the screen that shows `output` as it is: the materials already tone-map and encode their colours
 * (outputAsWebGLDoes), so the pipeline converts nothing, and its own quad is marked as written: that patch would
 * otherwise tone-map and encode the finished frame a second time. three r187 keeps the quad as _quadMesh, which it
 * doesn't document: check it when three is upgraded.
 */
export function writtenPipeline(renderer: WebGPURenderer, output: N): RenderPipeline {
  const pipeline = new RenderPipeline(renderer, output);
  pipeline.outputColorTransform = false;
  (pipeline as unknown as { _quadMesh: { material: THREE.Material } })._quadMesh.material.userData[AS_WRITTEN] = true;
  return pipeline;
}

/**
 * The pass for one scene seen by one camera. `toneMapping` is the tone mapping the materials apply themselves
 * (webgpu-renderer.ts, outputAsWebGLDoes), which the ink goes through too, so it matches the lines' colour. `grade` changes the
 * finished picture's colours, ink and overlays included, as its last step (film-grade.ts).
 */
export function screenInk(
  renderer: WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  {
    coarse = false,
    mapping,
    overlays = [],
    grade,
    ...gpu
  }: {
    coarse?: boolean;
    mapping: THREE.ToneMapping;
    overlays?: readonly THREE.Object3D[];
    grade?: (rgb: N) => N;
  } & PassGpu,
): ScreenInk {
  const scenePass = pass(scene, camera, { samples: passSamples(renderer, gpu) });
  const covers: N = userData(INK_COVERS_KEY, 'float');
  const kind: N = userData(INK_KIND_KEY, 'float');
  // the mask: red, whether it gets ink; green, whether it's a small thing; blue, how much of the pixel one of its
  // mesh's ink edges covers. Apart, so a pixel half covered by a house's edge, averaged by the multisampling, still
  // reads as a house's and not as a small thing's
  const inkedFlag: N = kind.greaterThan(0.25).select(float(1), float(0));
  const smallFlag: N = kind.greaterThan(0.25).and(kind.lessThan(0.75)).select(float(1), float(0));
  const edgeHalfPx = uniform(EDGE_HALF_PX).onRenderUpdate(
    () => ((gpu.startRatio ?? renderer.getPixelRatio()) <= 1 ? EDGE_HALF_LOW_DPR_PX : EDGE_HALF_PX), // the start's, so lines keep their width in drawing-buffer pixels as the ratio drops (a little wider on screen), and a screen that started above 1x never takes the 1x boost
  );
  // from the baked edges (bakeInkEdges): each coordinate over its change across a pixel is the distance in device
  // pixels from the edge it measures, and the line covers what's within half its width of the nearest, with a pixel's
  // soft edge. An open edge has no face beyond it to draw the other half, so its distance counts half, and its half is
  // the whole line. A geometry without them (anything not inked) writes no edge, and asks for no attribute it lacks.
  // hasGeometryAttribute is three's own (NodeBuilder.js), missing from @types/three
  const edgeCover: N = Fn((builder: NodeBuilder) => {
    const geometryOf = builder as NodeBuilder & { hasGeometryAttribute(name: string): boolean };
    if (!geometryOf.hasGeometryAttribute(INK_EDGE_ATTRIBUTE)) return float(0);
    const baked: N = attribute(INK_EDGE_ATTRIBUTE, 'vec4');
    const e: N = baked.xyz;
    // the gradient's length, not fwidth's |dx| + |dy|, which is √2 too much on a diagonal and thins its line
    const ex: N = dFdx(e),
      ey: N = dFdy(e);
    const px: N = e.div(ex.mul(ex).add(ey.mul(ey)).sqrt().max(MIN_STEP));
    // the open edges' bits (OPEN_EDGE_STEP), edge j's at 1 << j; the component that measures edge j is (j + 2) % 3,
    // so x measures edge 1, y edge 2 and z edge 0
    const open: N = baked.w.mul(FULL / OPEN_EDGE_STEP).round();
    const bit = (b: number): N =>
      open
        .div(2 ** b)
        .floor()
        .mod(2);
    const reach: N = px.div(vec3(bit(1), bit(2), bit(0)).add(1));
    const nearest: N = reach.x.min(reach.y).min(reach.z);
    return float(1)
      .sub(smoothstep(edgeHalfPx.sub(0.5), edgeHalfPx.add(0.5), nearest))
      .mul(inkedFlag);
  })();
  const targets = mrt({ output, ink: vec4(inkedFlag, smallFlag, edgeCover, covers) });
  // the mask blends as the material does, so a transparent one (which blends) keeps what's under it
  targets.setBlendMode('ink', new BlendMode(THREE.MaterialBlending));
  scenePass.setMRT(targets);
  // 8 bits a channel is plenty for a mask: the pass's own type, half floats, would make it twice the memory
  scenePass.getTexture('ink').type = THREE.UnsignedByteType;
  // the overlays' stand-ins, on black, so their screen blend (one minus the colour under them, plus their own) leaves
  // their own colour, which the pipeline then screen-blends over the frame the same way
  const overlayScene = new THREE.Scene();
  overlayScene.background = srgb(0x000000);
  const standIns = overlays.flatMap(o =>
    o instanceof THREE.Mesh ? [{ source: o, mesh: new THREE.Mesh(o.geometry, o.material) }] : [],
  );
  for (const { source, mesh } of standIns) {
    mesh.frustumCulled = source.frustumCulled;
    overlayScene.add(mesh);
  }
  const overlayPass = standIns.length ? pass(overlayScene, camera, { samples: 0 }) : null;

  const colour: N = scenePass.getTextureNode('output');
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
  // the lines' colour as the lines' material draws it: tone-mapped and encoded by the material, as every colour in
  // the frame already is (outputAsWebGLDoes)
  const inkRgb: N = sRGBTransferOETF(toneMapping(mapping, toneMappingExposure, color(col(INK_COLOR))));

  const distanceAt = (uv: N): N => perspectiveDepthToViewZ(depth.sample(uv).x, near, far).negate();
  const inked = Fn(() => {
    const uv: N = screenUV;
    const here = colour.sample(uv);
    const result = vec4(here).toVar();
    const inkHere: N = mask.sample(uv);
    If(inkHere.x.greaterThan(INKED_COVERAGE), () => {
      const d: N = distanceAt(uv);
      const right: N = uv.add(vec2(texel.x, 0));
      const down: N = uv.add(vec2(0, texel.y));
      const left: N = uv.sub(vec2(texel.x, 0));
      const up: N = uv.sub(vec2(0, texel.y));
      // a silhouette where the depth bends across the pixel, on the nearer side only (a neighbour is farther), so it is
      // one pixel wide and on the thing in front
      const step: N = d.mul(SILHOUETTE_STEP);
      const dl: N = distanceAt(left);
      const dr: N = distanceAt(right);
      const du: N = distanceAt(up);
      const dd: N = distanceAt(down);
      const acrossX: N = dl.add(dr).sub(d.mul(2)).abs().greaterThan(step).and(dl.max(dr).sub(d).greaterThan(step));
      const acrossY: N = du.add(dd).sub(d.mul(2)).abs().greaterThan(step).and(du.max(dd).sub(d).greaterThan(step));
      const farther: N = acrossX.or(acrossY);
      // the baked edges' cover, and a whole pixel where there's a silhouette: the larger, so the two don't add up where
      // an edge is also a silhouette
      const line: N = farther.select(float(1), float(0)).max(inkHere.z);
      // a small thing's ink fades out with distance; a piece of the houses' keeps it
      const small: N = inkHere.y.greaterThan(inkHere.x.mul(0.5));
      const distanceFade: N = small.select(float(1).sub(smoothstep(fade.near, fade.far, d)), float(1));
      // into the fog, as the lines are fogged: three's FogExp2, 1 − exp(−(density · distance)²)
      const fogged: N = fogDensity.mul(d).pow2().negate().exp();
      const alpha: N = line.mul(INK_OPACITY).mul(distanceFade).mul(fogged);
      result.rgb.assign(mix(here.rgb, inkRgb, alpha));
    });
    if (overlayPass) {
      const over: N = overlayPass.getTextureNode().sample(uv).rgb;
      result.rgb.assign(over.add(result.rgb.mul(over.oneMinus())));
    }
    if (grade) result.rgb.assign(grade(result.rgb));
    return result;
  });

  const pipeline = writtenPipeline(renderer, inked());
  const held = new RendererStateHold(renderer);
  return {
    render: () => {
      // a stand-in shows when its overlay does, which the overlay's owner decides each frame (SunStreaks.update)
      for (const { source, mesh } of standIns) mesh.visible = source.visible;
      // the overlays leave the scene pass's layer only while it draws, so whatever else draws the scene (the renderer
      // while Outlines is off) still sees them; freeing and remaking the pass instead would leave three's per-mesh
      // state for the old pass behind, as three r187 keeps it per render context and frees it only with the mesh
      for (const o of overlays) o.layers.set(OVERLAY_LAYER);
      held.hold();
      try {
        pipeline.render();
      } catch (err) {
        held.restore();
        throw err;
      } finally {
        for (const o of overlays) o.layers.set(0);
      }
    },
    dispose: () => {
      pipeline.dispose();
      scenePass.dispose();
      overlayPass?.dispose();
      for (const o of overlays) o.layers.set(0);
    },
  };
}
