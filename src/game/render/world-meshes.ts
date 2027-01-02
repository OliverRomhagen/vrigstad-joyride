// The world's meshes in the game's scene: the terrain, the road ribbons, the painted houses with their windows and trim,
// the streetscape's pavements and parking, and the trees. The world's data and queries come from src/world/.
// Moved from src/game/main.ts (#177); main.ts calls these in the same order as before, since the house colours roll rnd().
import * as THREE from 'three';
import type { BridgeIndex } from '#world/bridges';
import { doorStreets } from '#world/building-doors';
import { Surface, type WorldBounds, type WorldData } from '#world/data';
import type { Heightfield } from '#world/heightfield';
import { BridgeMesh } from '#world/mesh/bridge-mesh';
import { ParkingMesh } from '#world/mesh/parking-mesh';
import { RoadRibbons } from '#world/mesh/road-ribbons';
import { ShoreProps } from '#world/mesh/shore-props';
import { ASPHALT_SRGB, SETTS_SRGB, SidewalkMesh } from '#world/mesh/sidewalk-mesh';
import { TerrainMesh } from '#world/mesh/terrain';
import { WaterMaterial } from '#world/mesh/water-material';
import { WaterSurface } from '#world/mesh/water-surface';
import { makeRnd } from '#world/random';
import type { RoadNetwork } from '#world/roads';
import type { ShoreLayout } from '#world/shore';
import type { StreetscapeLayout } from '#world/streetscape';
import { col } from '#world/three-legacy';
import type { CrownSpan } from '#world/tree-trunks';
import { GAME_WATER } from '#world/water-palette';
import type { WaterBodies } from '#world/water-shapes';
import { type DrawnTree, TREE_SUNK_M } from './drawn-trees';
import { type BuildingMeshOptions, HouseMeshes } from './house-meshes';
import { mergeGeo } from './models';

// ---------- terrain ----------
const SKIRT_DEPTH_M = 1.5; // the skirt round the edge, and the far ground plane, sit this far below height 0
/**
 * The terrain wearing the ground texture, its skirt, and a far ground plane out to the fog. `relief` adds a normal map
 * on top (?lab=textures, #1039); the refined meshes share the material, so they get it too.
 */
export function addTerrain(
  scene: THREE.Scene,
  heightfield: Heightfield,
  texture: THREE.Texture,
  relief?: { name: string; normalMap: THREE.Texture; normalScale: THREE.Vector2 },
) {
  const terrain = new TerrainMesh(heightfield, {
    skirtDepthM: SKIRT_DEPTH_M,
    material: new THREE.MeshLambertMaterial({ map: texture, ...relief }),
    skirtMaterial: new THREE.MeshLambertMaterial({ color: col(0x6f8a58), side: THREE.DoubleSide }),
  });
  const far = new THREE.Mesh(
    new THREE.PlaneGeometry(14000, 14000),
    new THREE.MeshLambertMaterial({ color: col(0x6f9a5e) }),
  );
  far.rotation.x = -Math.PI / 2;
  far.position.y = -SKIRT_DEPTH_M;
  scene.add(terrain.surface, ...terrain.refined, far, terrain.skirt);
  return terrain;
}

// ---------- water: lake and river surfaces, and the shore's reeds and stones ----------
const REED_COLOURS = ['#7f9150', '#93964f', '#a69a62', '#6f8748'],
  STONE_COLOURS = ['#8c877c', '#77736b', '#9d988b', '#837a6c'];
/** The water's surfaces and the shore's props; `tick` moves the ripples on once a frame. */
export function addWater(
  scene: THREE.Scene,
  bodies: WaterBodies,
  shore: ShoreLayout,
  heightfield: Heightfield,
  look: { sunDir: THREE.Vector3; horizon: THREE.Color; coarse: boolean },
) {
  const detail = look.coarse ? 'lite' : 'full';
  const lake = new WaterMaterial({
    colours: GAME_WATER,
    sunDir: look.sunDir,
    horizon: look.horizon,
    flowing: false,
    detail,
  });
  const river = new WaterMaterial({
    colours: GAME_WATER,
    sunDir: look.sunDir,
    horizon: look.horizon,
    flowing: true,
    detail,
  });
  // a river's end tucks under the lake it meets: the same level, so it wins the depth test by a nudge
  Object.assign(river.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const surface = new WaterSurface(bodies, { lakeMaterial: lake.material, riverMaterial: river.material });
  const props = new ShoreProps(shore, {
    heightAt: (x, z) => heightfield.heightAt(x, z),
    reedColours: REED_COLOURS.map(c => col(c)),
    stoneColours: STONE_COLOURS.map(c => col(c)),
  });
  scene.add(...surface.meshes, ...props.meshes);
  return {
    surface,
    props,
    materials: [lake, river],
    tick(dt: number, sunLight: number) {
      lake.tick(dt, sunLight);
      river.tick(dt, sunLight);
    },
  };
}

// ---------- roads: crisp ribbons on the terrain ----------
// sRGB, by surface (surfaceOf, #399): every car road one asphalt, whatever its class, so a junction shows no step
const ROAD_COLOURS: Record<Surface, number> = {
    [Surface.UNKNOWN]: ASPHALT_SRGB,
    [Surface.ASPHALT]: ASPHALT_SRGB, // today's street grey: the sidewalks, driveways and parking lots wear it too
    [Surface.SETTS]: SETTS_SRGB,
    [Surface.PAVING]: 0x7a746b, // setts and paving stones: a lighter, warmer grey
    [Surface.CONCRETE]: 0x8c8c88,
    [Surface.GRAVEL]: 0xa08c6c,
    [Surface.UNPAVED]: 0xbcae92,
    [Surface.GRASS]: 0x8f9e6a,
  },
  CENTRE_LINE_COLOUR = 0xe9e7da;
/** The road ribbons, on a speckled asphalt tile; the streetscape's curbs reuse their materials. */
export function addRoadRibbons(
  scene: THREE.Scene,
  roads: RoadNetwork,
  heightfield: Heightfield,
  maxAnisotropy: number,
  bridges: BridgeIndex,
) {
  const asphalt = (() => {
    // a light, speckled tile that the road colours tint, so asphalt and gravel aren't flat
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const x = cv.getContext('2d') as CanvasRenderingContext2D;
    let seed = 11;
    // its own generator, so the look doesn't shift the seeded rnd() sequence
    const next = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    x.fillStyle = '#f7f7f7';
    x.fillRect(0, 0, 256, 256);
    x.globalAlpha = 0.7;
    for (const c of ['#ffffff', '#cdcdcd', '#dedede']) {
      x.fillStyle = c;
      for (let i = 0; i < 1600; i++) x.fillRect(next() * 256, next() * 256, 1, 1);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    return t;
  })();
  const roadRibbons = new RoadRibbons(roads, heightfield, {
    asphalt,
    surfaceColours: ROAD_COLOURS,
    centreLineColour: CENTRE_LINE_COLOUR,
    heightOf: bridges.ribbonHeight.bind(bridges),
    skip: ri => (bridges.bridgeOf(ri)?.archetype ?? 'road-slab') !== 'road-slab',
  });
  scene.add(...roadRibbons.meshes);
  return roadRibbons;
}

// ---------- bridges: decks, edge beams, walkways and railings over the ribbons (#238) ----------
/** The bridges' structure, timed for the test hook; the ribbons draw their driving surface. */
export function addBridges(scene: THREE.Scene, bridges: BridgeIndex, heightfield: Heightfield) {
  const t0 = performance.now();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const draw = new BridgeMesh(bridges, {
    materials: { body: material, railing: material },
    top: false,
    groundAt: (x, z) => heightfield.heightAt(x, z),
  });
  scene.add(...draw.meshes);
  return { meshes: draw.meshes, triangles: draw.triangles, ms: performance.now() - t0 };
}

// ---------- buildings (painted in Swedish house colours) ----------
// the houses are drawn by HouseMeshes (render/house-meshes.ts), which also redraws a chunk when a house changes (#779)
export { PLINTH_OUT_M } from './house-meshes';

/**
 * The house shells in their colours with their trim, their windows and their board seams, each as one mesh per chunk
 * of the world (world/chunks.ts), so the houses out of view are culled. Rolls rnd() once or twice per house, in data
 * order. Returns the HouseMeshes, whose `update` redraws the houses that change and whose `frames` are the 3D window
 * frames, for the frame loop to `update` with the camera's position (null without them; read it again after an update).
 */
export function addBuildings(
  scene: THREE.Scene,
  D: WorldData,
  heightfield: Heightfield,
  { addedKeys = [], roads, ...options }: BuildingMeshOptions,
) {
  const baseCount = D.b.length - addedKeys.length;
  const keys = [...new Array<string>(baseCount).fill(''), ...addedKeys];
  const streetAt = roads && doorStreets(D, roads);
  return new HouseMeshes(scene, D.b, keys, heightfield, { ...options, baseCount, streetAt });
}

/** Setts in a running bond, each its own shade: a light tile that their colour tints, TILE_M wide. */
function settsTexture(maxAnisotropy: number) {
  const SIZE = 512,
    ROWS = 16, // 25 cm stones: larger than life, so they still read from the camera behind you
    s = SIZE / ROWS,
    rnd = makeRnd(1735), // its own stream, so the look doesn't shift the world's rolls
    cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const x = cv.getContext('2d') as CanvasRenderingContext2D;
  x.fillStyle = '#a9a49c'; // the joints
  x.fillRect(0, 0, SIZE, SIZE);
  for (let row = 0; row < ROWS; row++)
    for (let i = 0; i < ROWS; i++) {
      const v = Math.round(218 + rnd() * 37),
        left = (i + (row % 2) / 2) * s;
      x.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
      for (const at of left + s > SIZE ? [left, left - SIZE] : [left]) {
        x.beginPath();
        x.roundRect(at + 2, row * s + 2, s - 4, s - 4, 6);
        x.fill();
      }
    }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

// ---------- streetscape: curbs, pavements, verges, crossings and parking (#187) ----------
/** The streetscape's meshes; `debug` tints them by evidence (?debug=streetscape). Returns them and their triangle count. */
export function addStreetscapeMeshes(
  scene: THREE.Scene,
  layout: StreetscapeLayout,
  D: WorldData,
  heightfield: Heightfield,
  ribbons: Pick<RoadRibbons, 'materials' | 'surfaceColour'>,
  debug: boolean,
  maxAnisotropy: number,
) {
  const surface = new THREE.MeshLambertMaterial({ vertexColors: true }),
    paint = new THREE.MeshLambertMaterial({
      color: col(0xe9e7da),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -40,
    });
  const sidewalks = new SidewalkMesh(layout, {
    surface,
    markings: paint,
    debugSources: debug,
    roadMaterials: ribbons.materials,
    roadColour: (s, out) => ribbons.surfaceColour(s, out),
  });
  const setts = new THREE.MeshLambertMaterial({ vertexColors: true, map: settsTexture(maxAnisotropy) });
  const parking = new ParkingMesh(layout, D, heightfield, { surface, setts, markings: paint, debugSources: debug });
  const meshes = [...sidewalks.meshes, ...parking.meshes];
  scene.add(...meshes);
  const tris = meshes.reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0);
  return { meshes, tris };
}

// ---------- trees: spruces and birches, each with its own shade, size and lean ----------
const STREET_TREE_SCALE = 0.75;
/**
 * The forests' trees (x, z, scale per tree) and the street trees, as instanced meshes. Returns every tree's spot, so
 * main.ts can bake their shadows into the ground texture, and each tree in the same order as drawn, which the
 * tree trunks collide with and TreeFalls tips over.
 */
export function addTrees(
  scene: THREE.Scene,
  forestSpots: readonly number[],
  streetTrees: StreetscapeLayout['trees'],
  heightfield: Heightfield,
  bounds: WorldBounds,
) {
  const hAt = (x: number, z: number) => heightfield.heightAt(x, z);
  // street trees (mapped and inferred) join the forest's instanced meshes as birches, the deciduous kind
  const FOREST_N = forestSpots.length / 3,
    spots = forestSpots.slice();
  for (const t of streetTrees) spots.push(t.x, t.z, STREET_TREE_SCALE);
  // variety comes from a hash of the position, so the trees don't consume rnd() and shift the rest of the world
  const hash = (x: number, z: number, k: number) => {
    const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  const cone = (r: number, h: number, y: number) => new THREE.ConeGeometry(r, h, 7, 1, true).translate(0, y + h / 2, 0);
  const KINDS = [
    {
      crown: mergeGeo([[cone(3.2, 6.5, 1.4)], [cone(2.5, 5.6, 4.6)], [cone(1.7, 4.6, 7.9)]]),
      trunk: new THREE.CylinderGeometry(0.22, 0.3, 2.2, 7, 1, true).translate(0, 1.1, 0),
      trunkR: 0.3, // at the foot, as the cylinder above (m)
      span: { fromM: 1.4, toM: 12.5, r: 2.2 }, // the crown's cones as one cylinder, about as wide as their middle (m)
      bark: '#5a4632',
      leaf: ['#2f5a36', '#4d7d48'],
    }, // spruce
    {
      crown: mergeGeo([
        [new THREE.SphereGeometry(2.7, 7, 5).scale(1, 1.25, 1).translate(0, 6.6, 0)],
        [new THREE.SphereGeometry(1.9, 6, 4).translate(0.9, 8.6, 0.4)],
        [new THREE.SphereGeometry(1.6, 6, 4).translate(-1, 7.8, -0.6)],
      ]),
      trunk: new THREE.CylinderGeometry(0.14, 0.2, 6, 6, 1, true).translate(0, 3, 0),
      trunkR: 0.2,
      span: { fromM: 3.2, toM: 10.5, r: 2.6 }, // the crown's spheres as one cylinder (m)
      bark: '#e9e6dc',
      leaf: ['#5f8f3e', '#93b55a'],
    }, // birch
  ];
  const BIRCH_SHARE = 0.3,
    m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new THREE.Vector3(),
    s = new THREE.Vector3(),
    c = new THREE.Color();
  const N = spots.length / 3,
    kind = (i: number) => (i >= FOREST_N || hash(spots[i * 3], spots[i * 3 + 1], 1) < BIRCH_SHARE ? 1 : 0);
  // one InstancedMesh per kind and cell, so the main and shadow passes cull whole cells (three bounds an InstancedMesh by its instances)
  const TREE_CELL_M = 400,
    [x0, z0] = bounds,
    cellOf = (v: number, origin: number) => Math.floor((v - origin) / TREE_CELL_M);
  const trees: DrawnTree[] = new Array(N),
    crownSpans: CrownSpan[] = new Array(N); // each tree's crown, for Entrahaken's hook (tree-trunks.ts crownOnSegment)
  KINDS.forEach((kd, ki) => {
    const cells = new Map<string, number[]>();
    for (let i = 0; i < N; i++)
      if (kind(i) === ki) {
        const k = cellOf(spots[i * 3], x0) + ',' + cellOf(spots[i * 3 + 1], z0);
        let l = cells.get(k);
        if (!l) {
          l = [];
          cells.set(k, l);
        }
        l.push(i);
      }
    const crownMat = new THREE.MeshLambertMaterial({ color: 0xffffff }),
      trunkMat = new THREE.MeshLambertMaterial({ color: col(kd.bark), side: THREE.DoubleSide });
    const lo = col(kd.leaf[0]),
      hiC = col(kd.leaf[1]);
    for (const idx of cells.values()) {
      const crown = new THREE.InstancedMesh(kd.crown, crownMat, idx.length),
        trunk = new THREE.InstancedMesh(kd.trunk, trunkMat, idx.length);
      idx.forEach((i, j) => {
        const x = spots[i * 3],
          z = spots[i * 3 + 1],
          sc = spots[i * 3 + 2];
        e.set((hash(x, z, 2) - 0.5) * 0.1, hash(x, z, 3) * 6.283, (hash(x, z, 4) - 0.5) * 0.1);
        q.setFromEuler(e);
        m4.compose(v.set(x, hAt(x, z) - TREE_SUNK_M, z), q, s.set(sc, sc * (0.85 + hash(x, z, 5) * 0.3), sc));
        crown.setMatrixAt(j, m4);
        trunk.setMatrixAt(j, m4);
        crown.setColorAt(j, c.copy(lo).lerp(hiC, hash(x, z, 6)));
        const sy = sc * (0.85 + hash(x, z, 5) * 0.3); // as the crown's matrix stretches it
        trees[i] = { crown, trunk, slot: j, trunkR: kd.trunkR * sc };
        crownSpans[i] = { fromM: kd.span.fromM * sy, toM: kd.span.toM * sy, r: kd.span.r * sc };
      });
      for (const m of [crown, trunk]) {
        m.castShadow = true;
        scene.add(m);
      }
    }
  });
  return { spots, trees, crownSpans };
}
