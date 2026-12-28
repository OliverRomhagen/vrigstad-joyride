import * as THREE from 'three';
import { PerfSection } from '#game/sim/perf';
import { col } from '#world/three-legacy';
import { GROUND_RELIEF_MATERIAL } from './ground-materials';
import { HOUSE_SHELLS_MATERIAL } from './house-materials';
import { bakeInkEdges, inkEdges } from './ink-edges';
import {
  INK_ANY_DISTANCE_FLAG,
  INK_COLOR,
  INK_COVERS_KEY,
  INK_EDGE_ATTRIBUTE,
  INK_FLAG,
  INK_KIND_KEY,
  INK_NO_FEET_FLAG,
  INK_SHARE_KEY,
  InkKind,
} from './ink-flag';
import type { ScreenInk } from './ink-pass';
import { hasFlakes, setFlakes } from './paint-flakes';
import { MATT_PAINT_NAME } from './paint-looks';
import { hasPearl, setPearl } from './paint-pearl';

// The look follows the "Kraftig" (bold) cel shading of the art direction lab (v20).
// Light per quarter of MeshToonMaterial's ramp, which it samples at `dot * 0.5 + 0.5` (dot of normal and light
// direction): facing away, turning away, turning towards and facing the light. 0-255.
export const TOON_LEVELS = [9, 45, 132, 255] as const;
// Flat ground faces the sun at a dot of about 0.1 to 0.8 by day, mostly inside one band of the paint ramp, so a relief
// that tilts it a few degrees changes nothing; and wherever the sun puts flat ground near a band's edge, as at dusk, the
// relief flips between two hard bands in patches like camouflage. So the ground's ramp has no edges: read with a linear
// filter, it runs through the paint's levels at the middle of each quarter and reaches full light only facing the sun
// squarely, so at any hour a tilt towards the sun brightens and one away darkens.
const GROUND_RAMP_TEXELS = 32;
const GROUND_KNOTS = [
  [0.125, TOON_LEVELS[0]],
  [0.375, TOON_LEVELS[1]],
  [0.625, TOON_LEVELS[2]],
  [1 - 0.5 / GROUND_RAMP_TEXELS, TOON_LEVELS[3]], // the last texel's centre, so facing the sun is full light
] as const; // [ramp position, level]
const GROUND_LEVELS = Array.from({ length: GROUND_RAMP_TEXELS }, (_, i) => {
  const u = (i + 0.5) / GROUND_RAMP_TEXELS;
  if (u <= GROUND_KNOTS[0][0]) return GROUND_KNOTS[0][1];
  const k = GROUND_KNOTS.findIndex(([at]) => at >= u);
  const [u0, v0] = GROUND_KNOTS[k - 1],
    [u1, v1] = GROUND_KNOTS[k];
  return Math.round(v0 + ((u - u0) / (u1 - u0)) * (v1 - v0));
});
// Without roughness and metalness, a car's materials only differ by colour. Each finish gets its own ramp instead,
// picked from the material's name (the GLB exports name them) or its metalness. The lab has one ramp for everything.
export const FINISH_LEVELS = {
  paint: TOON_LEVELS,
  matt: [60, 95, 135, 185], // Plåt-Pelle's matt paint (#461): bands close together, and no bright one, as a dull surface has no highlight
  rubber: [9, 26, 52, 82], // matte: little between lit and unlit
  metal: [30, 200, 70, 255], // chrome's stripes: a bright band before a dark one, as a reflection gives
  glass: [12, 28, 50, 165], // dark, with one hard highlight facing the sun
  lamp: [110, 130, 150, 180], // lenses barely shade, so they read as lamps from any side
  // the houses' shells (walls, roofs and trim): under a high sun every wall's dot is below 0.5, so the paint ramp gives
  // most walls one band and their corners vanish; six levels split them by how far each turns from the sun (#413). The
  // windows on the walls stay on the paint ramp: on this one, white frames are lit as the wall and sink into a pale one
  house: [9, 32, 72, 125, 185, 255],
  // the ground wearing generated relief (?lab=textures, #1039), read with a linear filter (gradientFor): see GROUND_LEVELS
  ground: GROUND_LEVELS,
} as const;
export type Finish = keyof typeof FINISH_LEVELS;
// Toon bands only shape direct light; the hemisphere fill is smooth and washes them out, so it gives way to the sun.
export const TOON_SUN_SCALE = 1.22;
export const TOON_FILL_SCALE = 0.4; // 0.52 in the lab; lower, so the walls turned from the sun fall a band darker (#413)
// Ink lines, as the lab draws them: along the edges where faces meet at more than this angle, so boxes and car
// panels get lines and smooth curves don't. Only under objects flagged with INK_FLAG: rigid things, not terrain,
// roads or trees.
export const INK_CREASE_DEG = 34;
const INK_OPACITY = 0.67;
// Lines are drawn this fraction of their distance closer to the camera, along the line of sight: the same place on
// screen, but in front of the surface they sit on, so they don't flicker into it. It has to beat more than the depth
// buffer's step: a 1 px line covers pixel centres up to half a pixel off its edge, where the face beside it can be
// nearer than the line, and half a pixel is about 0.08% of the distance at 720p. At 0.0002 the lines lost a fifth to a
// third of their pixels, as dots along the corner boards and eaves. Every line within the pull of a surface shows
// through it, which is why the houses' buried feet get no line at all (INK_NO_FEET_FLAG), not a smaller pull.
// Scaling the lines about the mesh's origin instead moved them off meshes whose origin is far away, such as the
// village's shells (their origin is at Torget).
export const INK_PULL = 0.001;
// What the lines cost is drawing them: they were nearly all of what the style adds to a frame (#413). So the lines of
// a small thing (a car, a person, a sign: a mesh whose bounding sphere, scaled as it's drawn, is under INK_SMALL_M) are
// drawn only while its nearest side is this near the camera (m), where they are more than a pixel or two. The rest
// are left to the camera's culling, which is why the village's house shells are built in chunks (world/chunks.ts):
// the lines of the chunks behind the camera or off screen aren't drawn. A chunk that holds one house is a piece of
// the village, not a small thing, and says so (INK_ANY_DISTANCE_FLAG) to keep its lines at any distance.
/** How near the camera a small thing's ink is drawn (m): on desktop, and on a touch screen. */
export const INK_NEAR_M = 60,
  INK_NEAR_COARSE_M = 40;
const INK_SMALL_M = 20;
// how much farther than INK_NEAR_M a small thing's shown ink stays (m): one cut-off would switch it on and off each
// frame for a car that keeps that distance, as the chase camera bobs. About a car's length, under a tenth of the cut-off
export const INK_NEAR_MARGIN_M = 5;
const INK_SMALL_FLAG = 'inkSmall'; // on a line object's userData: its distance from the camera decides whether it's drawn

const _v = new THREE.Vector3();

type LitMaterial = THREE.MeshLambertMaterial | THREE.MeshPhongMaterial | THREE.MeshStandardMaterial;
type MeshMaterial = THREE.Material | THREE.Material[];
type Renderer = Pick<THREE.WebGLRenderer, 'render'>;
/** Makes the ink pass over the screen for a scene and its camera (ink-pass.ts). */
export type MakeScreenInk = (scene: THREE.Scene, camera: THREE.PerspectiveCamera) => ScreenInk;

// a material with its own shader patch (the water) keeps it: a toon copy would draw it in its plain, often white, colour. A
// metallic paint's flakes only add glints to its own colour, so it goes toon like any paint, and its toon copy gets them too
const isLit = (material: THREE.Material): material is LitMaterial =>
  (material instanceof THREE.MeshLambertMaterial ||
    material instanceof THREE.MeshPhongMaterial ||
    material instanceof THREE.MeshStandardMaterial) &&
  (material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile || hasFlakes(material) || hasPearl(material));
// a cut-out (alphaTest), such as a splat on a car, is a quad: ink round it would draw its square, not its shape
const isSolid = (m: THREE.Material) => !m.transparent && !m.alphaTest;
const isOpaque = (material: MeshMaterial) => (Array.isArray(material) ? material.every(isSolid) : isSolid(material));
const isSeenThrough = (m: THREE.Material) => m.transparent;

export function finishOf(material: THREE.Material): Finish {
  const name = material.name.toLowerCase();
  if (name === GROUND_RELIEF_MATERIAL) return 'ground';
  if (name === HOUSE_SHELLS_MATERIAL) return 'house'; // the window frames stay on the paint ramp, as the painted windows do (#413)
  if (/glass|glazing|window/.test(name)) return 'glass';
  if (/lamp|lens|beam|indicator|reflector/.test(name)) return 'lamp';
  if (/rubber|tire|tyre|weatherstrip/.test(name)) return 'rubber';
  if (name === MATT_PAINT_NAME) return 'matt';
  if (/chrome|alloy/.test(name) || (material instanceof THREE.MeshStandardMaterial && material.metalness >= 0.5))
    return 'metal';
  return 'paint';
}

/** A light ramp for MeshToonMaterial, one texel per level. It samples the red channel at `dot * 0.5 + 0.5`. */
export function toonGradient(levels: readonly number[] = TOON_LEVELS): THREE.DataTexture {
  const texture = new THREE.DataTexture(Uint8Array.from(levels), levels.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Draws the scene cel-shaded (#206). For the length of a frame it swaps every lit material for a MeshToonMaterial
 * copy and shifts light from the fill to the sun, then puts everything back, so game code keeps owning, animating
 * and disposing its own materials and lights. What a material is made of (maps, vertex colours, sides) is copied
 * once; what the game animates (colour, emissive, opacity) is copied every frame.
 * Ink lines are the one lasting change: meshes under an object flagged with INK_FLAG get a line child, once.
 * Unlit and custom materials (sky, blob shadows, sparks, markers) are drawn as they are. A lit material with its own
 * shader patch (the water) keeps its material too, but is lit by the shifted lights like everything else.
 */
export class ToonStyle {
  private readonly gradients = new Map<Finish, THREE.DataTexture>();
  private readonly toons = new WeakMap<THREE.Material, THREE.MeshToonMaterial>();
  private readonly toonArrays = new WeakMap<THREE.Material[], THREE.Material[]>();
  private readonly inkGeometries = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
  // apart, so a geometry two meshes share gets each its own lines, whichever is inked first
  private readonly footlessInkGeometries = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
  // the lines of meshes that share a shape under INK_SHARE_KEY, by its name: kept for the page's life, as there are only a few car types
  private readonly sharedInk = new Map<string, THREE.BufferGeometry>();
  // every mesh the style has inked, or found under INK_FLAG and not to be inked (glass): a mesh added later (a car's
  // model, once it loads) is inked when it first turns up. A mesh with no flag above it isn't added, so it gets its
  // lines once it's moved under a flagged group, or a group above it is flagged; the walk (visit) carries whether one
  // above is flagged, so no mesh looks up its parents
  private readonly inkChecked = new WeakSet<THREE.Mesh>();
  private readonly inkNearM: number;
  private inkOn = true;
  private readonly eye = new THREE.Vector3(); // the camera, this frame
  // every line's material, for a style made without the ink pass (the unit tests): with the pass no mesh gets lines (screenInk)
  private readonly inkMaterial: THREE.LineBasicMaterial;
  private readonly pullInk = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>\nmvPosition.xyz *= ${(1 - INK_PULL).toFixed(6)};\ngl_Position = projectionMatrix * mvPosition;`,
    );
  };
  private readonly swapped: THREE.Mesh[] = [];
  private readonly originals: MeshMaterial[] = [];
  private readonly lights: THREE.Light[] = [];
  private readonly intensities: number[] = [];
  // with the WebGPU renderer: the pass that draws the ink over the screen instead of lines on every mesh, made on the first frame
  // for the scene and camera drawn then, and again if the camera changes. Each mesh's kind of ink is worked out once
  private readonly makeScreenInk: MakeScreenInk | null;
  private readonly lap: ((section: PerfSection) => void) | null; // see the constructor
  private screenInk: ScreenInk | null = null;
  // what dispose undoes: each listener this style put on a material or geometry that outlives it, with its target
  private readonly hooks: { target: THREE.EventDispatcher<{ dispose: object }>; listener: () => void }[] = [];
  private screenInkCamera: THREE.Camera | null = null;
  // set when the pass threw while it was built, drawn or freed: the world is then drawn plainly, without ink, rather than
  // failing every frame. The meshes have no lines to fall back on, as they were left out for the pass. A shader that
  // fails on the GPU doesn't throw (three logs it and skips the draw), so this doesn't catch that
  private screenInkFailed = false;
  // whether this frame is drawn through the pass, set before the walk: only then are the meshes marked and the inked ones' edges baked
  private drawsScreenInk = false;
  private readonly inkKinds = new WeakMap<THREE.Mesh, InkKind>();
  // geometries bakeInkEdges turned down (morph targets, per-instance attributes), so each is judged once, not every frame
  private readonly unbakeableInk = new WeakSet<THREE.BufferGeometry>();
  // meshes the pass drew while their geometry had no ink edges: their shaders were built without them
  private readonly drawnWithoutEdges = new WeakSet<THREE.Mesh>();
  /**
   * Writes what the ink pass reads off a drawn object: whether it covers what's behind it and its kind of ink; and bakes
   * an inked mesh's ink edges into its geometry (bakeInkEdges), before the geometry is first drawn with ink. Checked
   * every frame, as a car's body is given a new geometry when it's resprayed. Nothing is marked or baked on a frame the
   * pass doesn't draw (the Outlines setting off, the pass given up, or a camera it isn't made for): the edges cost memory
   * and a shader build, and the kind a mesh keeps is then the one the pass last drew it with, which tells whether its
   * shader was built before its geometry had edges. A mesh that shows then is marked and baked on the first frame the
   * pass draws again. A geometry shared by a mesh with no floor and one with gets the edges of whichever is drawn first.
   */
  private markForScreenInk(object: THREE.Object3D, flagged: boolean) {
    if (!this.drawsScreenInk) return;
    const material = (object as THREE.Object3D & { material?: MeshMaterial }).material;
    if (!material) return;
    const seenThrough = Array.isArray(material) ? material.some(isSeenThrough) : isSeenThrough(material);
    object.userData[INK_COVERS_KEY] = seenThrough ? 0 : 1;
    let kind: InkKind = InkKind.NONE;
    if (flagged && object instanceof THREE.Mesh && isOpaque(object.material)) {
      const known = this.inkKinds.get(object);
      if (known !== undefined) kind = known;
      else {
        kind = this.isSmall(object) ? InkKind.SMALL : InkKind.ANY_DISTANCE;
        this.inkKinds.set(object, kind);
      }
    }
    // a mesh the pass drew with no ink until now, whose geometry another mesh baked since: its shader was built without
    // the edges, before they were there. One whose geometry had them from the start, as a cat's coat has (#1959), has
    // them in its shader already, and its material is left alone (undefined, never drawn by the pass, has no shader yet)
    const hasEdges = object instanceof THREE.Mesh && object.geometry.hasAttribute(INK_EDGE_ATTRIBUTE);
    const inkedOntoBaked =
      object.userData[INK_KIND_KEY] === InkKind.NONE &&
      kind !== InkKind.NONE &&
      hasEdges &&
      this.drawnWithoutEdges.has(object);
    // only one drawn with no ink: an inked one without edges is baked a few lines below
    if (kind === InkKind.NONE && object instanceof THREE.Mesh && !hasEdges) this.drawnWithoutEdges.add(object);
    object.userData[INK_KIND_KEY] = kind;
    if (inkedOntoBaked) {
      this.rebuildShaders((object as THREE.Mesh).material);
      this.drawnWithoutEdges.delete(object);
    } else if (kind !== InkKind.NONE) {
      const { geometry, material } = object as THREE.Mesh;
      if (hasEdges || this.unbakeableInk.has(geometry)) return;
      if (!bakeInkEdges(geometry, INK_CREASE_DEG, { noFeet: !!object.userData[INK_NO_FEET_FLAG] })) {
        this.unbakeableInk.add(geometry);
        return;
      }
      this.rebuildShaders(material);
      this.drawnWithoutEdges.delete(object as THREE.Mesh);
    }
  }
  /**
   * Has three build the shaders of a mesh's materials and their toon copies again, to read the ink edges now baked into
   * its geometry: a geometry that was already non-indexed keeps the attributes its shader reads, so three wouldn't build
   * it again by itself; a new version makes it compare the cache key, which now holds the edges.
   */
  private rebuildShaders(material: MeshMaterial) {
    for (const m of Array.isArray(material) ? material : [material]) {
      m.needsUpdate = true;
      const toon = this.toons.get(m);
      if (toon) toon.needsUpdate = true;
    }
  }
  /** A small thing, whose ink is drawn only near the camera: under INK_SMALL_M across as drawn, and not marked as a piece of something bigger */
  private isSmall(object: THREE.Mesh) {
    if (!object.geometry.boundingSphere) object.geometry.computeBoundingSphere();
    object.updateWorldMatrix(true, false); // placed and scaled now, though it may not have been drawn yet
    return (
      !object.userData[INK_ANY_DISTANCE_FLAG] &&
      (object.geometry.boundingSphere?.radius ?? 0) * object.matrixWorld.getMaxScaleOnAxis() < INK_SMALL_M
    );
  }
  private addInk(object: THREE.Mesh) {
    if (!isOpaque(object.material)) return; // no lines across glass
    if (object.geometry.attributes.position?.count === 0) return; // nothing to outline: no draw of zero lines each frame (an empty cast limb)
    // read on the mesh itself, not inherited as INK_FLAG is: it says how this mesh is built
    const footless = !!object.userData[INK_NO_FEET_FLAG],
      cache = footless ? this.footlessInkGeometries : this.inkGeometries;
    const small = this.isSmall(object),
      share: unknown = object.userData[INK_SHARE_KEY];
    let edges = typeof share === 'string' ? this.sharedInk.get(share) : cache.get(object.geometry);
    if (!edges) {
      edges = inkEdges(object.geometry, INK_CREASE_DEG, { noFeet: footless });
      edges.computeBoundingSphere(); // the lines' distance from the camera is judged by it
      if (typeof share === 'string') this.sharedInk.set(share, edges);
      else {
        cache.set(object.geometry, edges);
        this.disposeWith(cache, object.geometry, edges);
      }
    }
    const lines = new THREE.LineSegments(edges, this.inkMaterial);
    lines.renderOrder = 10;
    lines.raycast = () => {};
    if (small) lines.userData[INK_SMALL_FLAG] = true;
    object.add(lines);
    lines.updateWorldMatrix(false, false); // placed now, so its first distance isn't from the origin
  }
  // the scene top down, with whether this object or one above it carries INK_FLAG. Children are read as the walk
  // reaches them, so the lines addInk gives a mesh are visited, and placed or hidden, in the same frame.
  // Something hidden isn't drawn, nor is anything under it, so it's skipped: the trees' chunks hold thousands of hidden
  // meshes (#724). It's swapped on the first frame it shows. A small thing's ink hides itself by distance, so it's
  // always visited, or it would never show again
  private visit(object: THREE.Object3D, flaggedAbove: boolean) {
    if (!object.visible && !object.userData[INK_SMALL_FLAG]) return;
    const flagged = flaggedAbove || !!object.userData[INK_FLAG];
    this.swapIn(object, flagged);
    const { children } = object;
    for (let i = 0; i < children.length; i++) this.visit(children[i], flagged);
  }
  private swapIn(object: THREE.Object3D, flagged: boolean) {
    if (object.userData[INK_SMALL_FLAG]) {
      if (!this.inkOn) return; // not drawn anyway; judged again on the first frame back on, before it's drawn
      // from where its lines are, not its origin, and to their nearest side, as drawn: a thing scaled up is that big
      const sphere = (object as THREE.LineSegments).geometry.boundingSphere;
      let radius = 0;
      if (sphere) {
        _v.copy(sphere.center).applyMatrix4(object.matrixWorld);
        radius = sphere.radius * object.matrixWorld.getMaxScaleOnAxis();
      } else _v.setFromMatrixPosition(object.matrixWorld);
      const near = _v.distanceTo(this.eye) - radius;
      object.visible = near < this.inkNearM + (object.visible ? INK_NEAR_MARGIN_M : 0);
      return;
    }
    if (this.makeScreenInk) this.markForScreenInk(object, flagged);
    else if (
      this.inkOn &&
      flagged &&
      object instanceof THREE.Mesh &&
      // not an instanced mesh: its lines would be drawn once, where the mesh itself is, not where its instances are; nor a
      // skinned one (the cats): its lines would stand still in its bind pose as its legs and tail move
      !(object instanceof THREE.InstancedMesh) &&
      !(object instanceof THREE.SkinnedMesh) &&
      !this.inkChecked.has(object)
    ) {
      this.inkChecked.add(object);
      this.addInk(object);
    }
    if (object instanceof THREE.HemisphereLight) this.scaleLight(object, TOON_FILL_SCALE);
    else if (object instanceof THREE.DirectionalLight) this.scaleLight(object, TOON_SUN_SCALE);
    if (!(object instanceof THREE.Mesh)) return;
    const material: MeshMaterial = object.material;
    const toon = this.toonFor(material);
    if (toon === material) return;
    this.swapped.push(object);
    this.originals.push(material);
    object.material = toon;
  }

  /**
   * `coarse`: a touch screen, where a small thing's ink is drawn less far (INK_NEAR_COARSE_M).
   * `screenInk`: draws the ink in one pass over the screen instead (with the WebGPU renderer), and no mesh gets lines.
   * `lap`: books the frame's time so far to a section (#359), so the walk before three draws, and putting its swap back
   * after, is timed apart from three.
   */
  constructor(
    private readonly renderer: Renderer,
    {
      coarse = false,
      screenInk,
      lap,
    }: {
      coarse?: boolean;
      screenInk?: MakeScreenInk;
      lap?: (section: PerfSection) => void;
    } = {},
  ) {
    this.makeScreenInk = screenInk ?? null;
    this.lap = lap ?? null;
    this.inkMaterial = new THREE.LineBasicMaterial({
      color: col(INK_COLOR), // the frames' rims and the board seams draw this colour in sRGB too; colour management is off
      transparent: true,
      opacity: INK_OPACITY,
      depthWrite: false,
    });
    this.inkMaterial.onBeforeCompile = this.pullInk;
    this.inkNearM = coarse ? INK_NEAR_COARSE_M : INK_NEAR_M;
  }

  /**
   * Whether the ink lines are drawn (the Outlines setting). While they're off, no mesh gets new lines and no small
   * thing's ink is judged by distance; the meshes that turned up meanwhile get theirs on the first frame back on.
   */
  set ink(on: boolean) {
    this.inkOn = on;
    this.inkMaterial.visible = on; // every line shares the material, and three skips what a hidden material draws
  }

  render(scene: THREE.Scene, camera: THREE.Camera) {
    // where everything is this frame: three only updates the scene's and the camera's matrices inside render, after
    // the ink is judged by them, so a respawn or a switch to the cockpit would hide the ink near the new place for a
    // frame. Updated here instead, and three is told not to do it again for this draw
    const autoUpdate = scene.matrixWorldAutoUpdate;
    if (autoUpdate) scene.updateMatrixWorld();
    camera.updateWorldMatrix(true, false);
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    try {
      scene.matrixWorldAutoUpdate = false;
      // the pass first, so a pass that fails to build is given up before the walk would bake for it
      const screenInk = this.inkOn ? this.screenInkFor(scene, camera) : null;
      this.drawsScreenInk = screenInk !== null;
      this.visit(scene, false); // inside the try: a throw halfway through the swap is put back too
      this.lap?.(PerfSection.SCENE_WALK);
      if (!screenInk || !this.drewScreenInk(screenInk)) this.renderer.render(scene, camera);
      this.lap?.(PerfSection.RENDER);
    } finally {
      scene.matrixWorldAutoUpdate = autoUpdate;
      for (let i = 0; i < this.swapped.length; i++) this.swapped[i].material = this.originals[i];
      for (let i = 0; i < this.lights.length; i++) this.lights[i].intensity = this.intensities[i];
      this.swapped.length = 0;
      this.originals.length = 0;
      this.lights.length = 0;
      this.intensities.length = 0;
      this.lap?.(PerfSection.SCENE_WALK); // putting the swap back is the walk's too, so `render` is three's alone, style on or off
    }
  }

  /** The ink pass for this scene and camera, made on the first frame they're drawn; null for a style made without the pass, once it has been given up, or for a camera other than a perspective one. */
  private screenInkFor(scene: THREE.Scene, camera: THREE.Camera): ScreenInk | null {
    if (!this.makeScreenInk || this.screenInkFailed || !(camera instanceof THREE.PerspectiveCamera)) return null;
    if (this.screenInk && this.screenInkCamera !== camera) {
      try {
        this.screenInk.dispose();
      } catch (err) {
        this.giveUpScreenInk(err);
        return null;
      }
      this.screenInk = null;
    }
    if (!this.screenInk) {
      try {
        this.screenInk = this.makeScreenInk(scene, camera);
      } catch (err) {
        this.giveUpScreenInk(err);
        return null;
      }
      this.screenInkCamera = camera;
    }
    return this.screenInk;
  }

  /** Draws the frame through the ink pass; false, once and for good, when the pass throws. */
  private drewScreenInk(screenInk: ScreenInk): boolean {
    try {
      screenInk.render();
      return true;
    } catch (err) {
      this.giveUpScreenInk(err);
      return false;
    }
  }

  private giveUpScreenInk(err: unknown) {
    console.warn('Ink pass failed: the world is drawn without ink', err);
    this.screenInkFailed = true;
    try {
      this.screenInk?.dispose();
    } catch {
      // what it holds goes with the page; the plain draw doesn't need it
    }
    this.screenInk = null;
    this.screenInkCamera = null;
  }

  /** Frees a geometry's ink lines with it, so line buffers don't build up as meshes come and go. */
  private disposeWith(
    cache: WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>,
    source: THREE.BufferGeometry,
    edges: THREE.BufferGeometry,
  ) {
    const dispose = () => {
      source.removeEventListener('dispose', dispose);
      cache.delete(source);
      edges.dispose();
    };
    source.addEventListener('dispose', dispose);
    this.hooks.push({ target: source, listener: dispose });
  }

  /**
   * Lets go of what it made, for a style that goes before the meshes it drew (a preview's, render/gun-preview.ts): its
   * listeners on their shared materials and geometry, which would keep its toon copies and lines alive, and those copies,
   * lines, gradients and the ink's material. The game's own style lives as long as the page and never calls it.
   */
  dispose() {
    for (const { target, listener } of this.hooks.splice(0)) {
      target.removeEventListener('dispose', listener);
      listener();
    }
    for (const g of this.gradients.values()) g.dispose();
    this.gradients.clear();
    for (const g of this.sharedInk.values()) g.dispose();
    this.sharedInk.clear();
    this.inkMaterial.dispose();
  }

  private scaleLight(light: THREE.Light, scale: number) {
    this.lights.push(light);
    this.intensities.push(light.intensity);
    light.intensity *= scale;
  }

  private toonFor(material: MeshMaterial): MeshMaterial {
    if (!Array.isArray(material)) return this.toonForOne(material);
    let toons = this.toonArrays.get(material);
    if (!toons) {
      toons = material.map(m => this.toonForOne(m));
      this.toonArrays.set(material, toons);
    } else for (let i = 0; i < material.length; i++) toons[i] = this.toonForOne(material[i]); // keeps them in sync
    return toons;
  }

  private toonForOne(material: THREE.Material): THREE.Material {
    if (!isLit(material)) return material;
    let toon = this.toons.get(material);
    if (!toon) {
      toon = this.createToon(material);
      this.toons.set(material, toon);
    }
    toon.color.copy(material.color);
    toon.emissive.copy(material.emissive);
    toon.emissiveIntensity = material.emissiveIntensity;
    toon.opacity = material.opacity;
    toon.visible = material.visible;
    setFlakes(toon, hasFlakes(material)); // a metallic paint sparkles in the toon style too, and stops when resprayed
    setPearl(toon, hasPearl(material));
    return toon;
  }

  private gradientFor(finish: Finish): THREE.DataTexture {
    let gradient = this.gradients.get(finish);
    if (!gradient) {
      gradient = toonGradient(FINISH_LEVELS[finish]);
      if (finish === 'ground') gradient.minFilter = gradient.magFilter = THREE.LinearFilter;
      this.gradients.set(finish, gradient);
    }
    return gradient;
  }

  private createToon(source: LitMaterial): THREE.MeshToonMaterial {
    const finish = finishOf(source);
    const toon = new THREE.MeshToonMaterial({
      name: source.name,
      gradientMap: this.gradientFor(finish),
      map: source.map,
      alphaMap: source.alphaMap,
      normalMap: source.normalMap,
      emissiveMap: source.emissiveMap,
      vertexColors: source.vertexColors,
      side: source.side,
      forceSinglePass: source.forceSinglePass,
      transparent: source.transparent,
      alphaTest: source.alphaTest,
      depthWrite: source.depthWrite,
      depthTest: source.depthTest,
      polygonOffset: source.polygonOffset,
      polygonOffsetFactor: source.polygonOffsetFactor,
      polygonOffsetUnits: source.polygonOffsetUnits,
      fog: source.fog,
      clippingPlanes: source.clippingPlanes,
      clipIntersection: source.clipIntersection,
      clipShadows: source.clipShadows,
    });
    // not a MeshToonMaterial property in three's types, but the renderer reads it off any material and the toon shader
    // has the define: faceted meshes (the shore stones) stay faceted
    (toon as THREE.MeshToonMaterial & { flatShading: boolean }).flatShading = source.flatShading;
    // the relief's strength. Only the ground's, so every other toon copy keeps the default as before; copied, since
    // setValues would hand the toon copy the source's own Vector2
    if (finish === 'ground') toon.normalScale.copy(source.normalScale);
    const dispose = () => toon.dispose();
    source.addEventListener('dispose', dispose);
    this.hooks.push({ target: source, listener: dispose });
    return toon;
  }
}
