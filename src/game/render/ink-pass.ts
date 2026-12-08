// The ink drawn in one pass over the screen (#1027; the plan is docs/plans/ink-pass.md), in place
// of the toon style's lines on every mesh (toon-style.ts). The scene is drawn once into three targets at once: its
// colour, its view-space normals and an ink mask that says which pixels belong to something that gets ink. A pass over
// the screen then draws a line where the depth jumps (a silhouette), the normal turns sharply (a crease) or one inked
// piece meets another (a seam), on the pixels of inked things only, and mixes it over the colour. No mesh needs lines
// of its own, so a crowd can be one instanced mesh (#859). The first pass of its kind: a later one (#502's bold ink,
// #503's retro style) chains onto this pipeline's output rather than making its own.
import * as THREE from 'three';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import {
  color,
  Fn,
  float,
  If,
  mix,
  mrt,
  negateOnBackSide,
  normalViewGeometry,
  output,
  packNormalToRGB,
  pass,
  perspectiveDepthToViewZ,
  rtt,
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
import { BlendMode, type NodeBuilder, RenderPipeline, type WebGPURenderer } from 'three/webgpu';
import { AS_WRITTEN, type TslNode as N } from '#world/mesh/tsl';
import { col, srgb } from '#world/three-legacy';
import { INK_COLOR, INK_COVERS_KEY, INK_ID_KEY, INK_KIND_KEY } from './ink-flag';
import { wantsMsaa } from './stage';

// as today's lines (toon-style.ts): a line where faces meet at more than this, at this opacity
const CREASE_DEG = 34;
const INK_OPACITY = 0.67;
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
// a seam is drawn only between two pixels wholly covered by inked pieces: at an inked piece's edge against something
// uninked, multisampling averages its id with the 0 there, which would read as another piece (a wall's foot on the
// ground). At or above this, as an 8-bit target stores 1
const WHOLLY_INKED = 0.99;
// two pieces' ids differ by at least one step of the 8-bit mask (inkPieceId); half of one is the same piece
const PIECE_ID_STEP = 1 / 255;
// a crease isn't drawn on a surface about as dark as the ink, where a line shows nothing but noise: dark cloth, a
// window pane. Its colour's strongest channel as drawn (encoded sRGB, so about 8% in linear light), not its luminance,
// which ranks a deep red (the Volvo's paint, about 0.1) as dark as navy cloth; and of the brightest of the pixels
// across the crease, so a dark lens or a tyre against a lit body still gets its line. A silhouette and a seam are
// drawn on any surface
const DARK_SURFACE = 0.3;
/**
 * The layer the drawn-on-top objects (`overlays`) are moved to, out of the scene pass: a full-screen effect with its
 * own fragment shader (the sun's streaks) writes no normals or mask, which WebGPU refuses to draw into these targets,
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

/**
 * The pass for one scene seen by one camera. `toneMapping` is the tone mapping the materials apply themselves
 * (webgpu-renderer.ts, outputAsWebGLDoes), which the ink goes through too, so it matches the lines' colour.
 */
export function screenInk(
  renderer: WebGPURenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  {
    coarse = false,
    mapping,
    overlays = [],
  }: { coarse?: boolean; mapping: THREE.ToneMapping; overlays?: readonly THREE.Object3D[] },
): ScreenInk {
  // multisampled as the renderer's canvas is (wantsMsaa): below 2x, without it thin parts such as the window frames break up
  // into dots; at 2x and up it isn't needed, and at 1280x720 by 2 it made the pass about 3 ms a frame. three resolves
  // the targets before the pass over the screen reads them (WebGPU, checked on an M3)
  const multisampled = wantsMsaa(renderer.getPixelRatio());
  const scenePass = pass(scene, camera, { samples: multisampled ? 4 : 0 });
  const covers: N = userData(INK_COVERS_KEY, 'float');
  const kind: N = userData(INK_KIND_KEY, 'float');
  const pieceId: N = userData(INK_ID_KEY, 'float');
  // the mask: red, whether it gets ink; green, whether it's a small thing; blue, which piece it is (inkPieceId). Apart,
  // so a pixel half covered by a house's edge, averaged by the multisampling, still reads as a house's and not as a
  // small thing's
  const inkedFlag: N = kind.greaterThan(0.25).select(float(1), float(0));
  const smallFlag: N = kind.greaterThan(0.25).and(kind.lessThan(0.75)).select(float(1), float(0));
  // the surface's own normal, without its normal map: a creased line follows the shape, and a normal map's relief on an
  // inked surface (bricks, roof tiles: #1040, #1041) would otherwise draw crease noise across it. Turned to the camera
  // on a back face as normalView turns it, so a mesh without a normal map writes what it did
  // isFlatShading is three's own check (NodeBuilder.js), missing from @types/three
  const surfaceNormal: N = Fn((builder: NodeBuilder) =>
    (builder as NodeBuilder & { isFlatShading(): boolean }).isFlatShading()
      ? normalViewGeometry
      : negateOnBackSide(normalViewGeometry),
  )();
  const targets = mrt({
    output,
    normal: vec4(packNormalToRGB(surfaceNormal), covers),
    ink: vec4(inkedFlag, smallFlag, pieceId, covers),
  });
  // the two targets blend as the material does, so a transparent one (which blends) keeps what's under it
  const blend = new BlendMode(THREE.MaterialBlending);
  targets.setBlendMode('normal', blend).setBlendMode('ink', blend);
  scenePass.setMRT(targets);
  // 8 bits a channel is plenty for a normal (half a degree a step, against a 34 degree crease) and a mask: the pass's
  // own type, half floats, would make each target twice the memory
  scenePass.getTexture('normal').type = THREE.UnsignedByteType;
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
  const normalAt = (uv: N): N => unpackRGBToNormal(normals.sample(uv).xyz).normalize();
  const brightAt = (uv: N): N => {
    const c: N = colour.sample(uv);
    return c.r.max(c.g).max(c.b);
  };

  const inked = Fn(() => {
    const uv: N = screenUV;
    const here = colour.sample(uv);
    const result = vec4(here).toVar();
    const inkHere: N = mask.sample(uv);
    If(inkHere.x.greaterThan(INKED_COVERAGE), () => {
      const d: N = distanceAt(uv);
      const n: N = normalAt(uv);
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
      // a crease where the faces on either side of the pixel turn from each other, and only where both get ink: a
      // wall's foot on the ground or a tyre on the road is no crease. Across the pixel, not against its neighbour:
      // multisampling averages the normals of the pixel the crease runs through, so neither of its own two steps turns
      // far enough, and a crease drawn against the neighbour can break into dashes. Of the two pixels a crease between them
      // would light, only the one before the larger turn draws it, so it stays one pixel wide
      const inkRight: N = mask.sample(right);
      const inkDown: N = mask.sample(down);
      const brightHere: N = brightAt(uv);
      const creaseAcross = (before: N, after: N): N => {
        const nb: N = normalAt(before);
        const na: N = normalAt(after);
        return nb
          .dot(na)
          .lessThan(cosCrease)
          .and(n.dot(na).lessThanEqual(nb.dot(n)))
          .and(mask.sample(before).x.min(mask.sample(after).x).greaterThan(INKED_COVERAGE))
          .and(brightHere.max(brightAt(before)).max(brightAt(after)).greaterThan(DARK_SURFACE));
      };
      // a seam where one inked piece meets another flush, with no crease between them (a lamp's lens in the body),
      // against the pixel to the right and the one below only, so it isn't drawn twice, two pixels wide
      const seamAcross = (inkAcross: N): N =>
        inkHere.x
          .min(inkAcross.x)
          .greaterThan(WHOLLY_INKED)
          .and(
            inkHere.z
              .sub(inkAcross.z)
              .abs()
              .greaterThan(PIECE_ID_STEP / 2),
          );
      const creased: N = creaseAcross(left, right).or(creaseAcross(up, down));
      const seam: N = seamAcross(inkRight).or(seamAcross(inkDown));
      const line: N = farther.or(seam).or(creased).select(float(1), float(0));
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
    return result;
  });

  // the ink is decided per pixel, all or nothing, after the multisampling is resolved, so where the scene pass is
  // multisampled the lines' steps would show against its smooth edges: FXAA smooths them, on the finished frame in
  // sRGB, as it expects. It reads the inked frame from a target of its own (rtt), drawn by a quad of its own
  const frame: N | null = multisampled ? rtt(inked()) : null;
  const pipeline = new RenderPipeline(renderer, frame ? fxaa(frame) : inked());
  // the materials already tone-map and encode their colours (outputAsWebGLDoes), so the pipeline converts nothing, and
  // its own quad, and FXAA's, are marked as written: that patch would otherwise tone-map and encode the finished frame
  // a second time. three r187 keeps each quad as _quadMesh, which it doesn't document: check it when three is upgraded
  pipeline.outputColorTransform = false;
  for (const owner of frame ? [pipeline, frame] : [pipeline])
    (owner as unknown as { _quadMesh: { material: THREE.Material } })._quadMesh.material.userData[AS_WRITTEN] = true;
  return {
    render: () => {
      // a stand-in shows when its overlay does, which the overlay's owner decides each frame (SunStreaks.update)
      for (const { source, mesh } of standIns) mesh.visible = source.visible;
      // the overlays leave the scene pass's layer only while it draws, so whatever else draws the scene (the renderer
      // while Outlines is off) still sees them; freeing and remaking the pass instead would leave three's per-mesh
      // state for the old pass behind, as three r187 keeps it per render context and frees it only with the mesh
      for (const o of overlays) o.layers.set(OVERLAY_LAYER);
      try {
        pipeline.render();
      } finally {
        for (const o of overlays) o.layers.set(0);
      }
    },
    dispose: () => {
      pipeline.dispose();
      scenePass.dispose();
      overlayPass?.dispose();
      frame?.dispose();
      for (const o of overlays) o.layers.set(0);
    },
  };
}
