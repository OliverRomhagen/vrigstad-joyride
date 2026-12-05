// Generated normal maps (#1038): a tileable height field turned into a tangent-space normal map once at start, for relief
// the painted colours can't show. The ground's fine detail (#1039) is the first; the SURFACES table (#1040) will name a
// pattern, size, relief and seed per surface and call normalTile with them. Each tile rolls its own stream from its seed,
// so it never shifts the game's rnd().
import * as THREE from 'three';
import type { WorldBounds } from '#world/data';
import { makeRnd } from '#world/random';
import { GROUND_RELIEF_MATERIAL } from './ground-materials';

/** The patterns a height field can be generated from; brick, boards and roof tiles join with #1040 and #1041. */
export const NormalPattern = { FBM: 'fbm' } as const;
export type NormalPattern = (typeof NormalPattern)[keyof typeof NormalPattern];

/** What a normal tile is made from: the same spec always gives the same bytes. */
export interface NormalTileSpec {
  pattern: NormalPattern;
  /** texels along each edge, a power of two of at least 64 */
  size: number;
  /** how tall the pattern's full range of heights is, as a share of the tile's width */
  relief: number;
  seed: number;
}

const FBM_CELLS = 4, // lattice cells across the tile in the coarsest octave
  FBM_OCTAVES = 5; // each halves the cell and the amplitude: the finest has 64 cells, so the size must be at least 64

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Fractal value noise over a size² tile, row by row, in [0, 1]. Every octave's lattice has a power of two of cells
 * across, which divides the size, and wraps at the edges, so the tile repeats without a seam.
 */
export function fbmHeights(size: number, seed: number): Float32Array {
  // any other size leaves the lattice off the edge: a seam at every tile, with no other sign
  const finest = FBM_CELLS << (FBM_OCTAVES - 1);
  if (size < finest || (size & (size - 1)) !== 0)
    throw new RangeError(`fbm tile size ${size}: a power of two ≥ ${finest}`);
  const rnd = makeRnd(seed);
  const heights = new Float32Array(size * size);
  let amp = 1,
    total = 0;
  for (let o = 0; o < FBM_OCTAVES; o++) {
    const n = FBM_CELLS << o;
    const lattice = Float32Array.from({ length: n * n }, () => rnd());
    for (let j = 0; j < size; j++) {
      const fy = (j * n) / size,
        y0 = Math.floor(fy),
        ty = smooth(fy - y0),
        r0 = y0 * n,
        r1 = ((y0 + 1) % n) * n;
      for (let i = 0; i < size; i++) {
        const fx = (i * n) / size,
          x0 = Math.floor(fx),
          tx = smooth(fx - x0),
          x1 = (x0 + 1) % n;
        const top = lattice[r0 + x0] + (lattice[r0 + x1] - lattice[r0 + x0]) * tx,
          bottom = lattice[r1 + x0] + (lattice[r1 + x1] - lattice[r1 + x0]) * tx;
        heights[j * size + i] += amp * (top + (bottom - top) * ty);
      }
    }
    total += amp;
    amp /= 2;
  }
  for (let k = 0; k < heights.length; k++) heights[k] /= total;
  return heights;
}

/**
 * A height tile as tangent-space normals, RGBA bytes row by row (+x along a row, +y down the rows, which a DataTexture
 * puts along +v). Slopes are central differences that wrap, so the normals tile as the heights do.
 */
export function heightsToNormals(heights: Float32Array, size: number, relief: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const k = 0.5 * size * relief; // height difference over two texels -> slope across the tile, in tile widths
  for (let j = 0; j < size; j++) {
    const up = ((j + size - 1) % size) * size,
      down = ((j + 1) % size) * size,
      row = j * size;
    for (let i = 0; i < size; i++) {
      const dx = (heights[row + ((i + 1) % size)] - heights[row + ((i + size - 1) % size)]) * k,
        dy = (heights[down + i] - heights[up + i]) * k;
      const len = Math.hypot(dx, dy, 1),
        p = (row + i) * 4;
      // zero lands on 128, which three reads back as +0.004: a lean of 0.2°, the same on every tile and too small to see
      out[p] = Math.round((-dx / len) * 127.5 + 127.5);
      out[p + 1] = Math.round((-dy / len) * 127.5 + 127.5);
      out[p + 2] = Math.round((1 / len) * 127.5 + 127.5);
      out[p + 3] = 255;
    }
  }
  return out;
}

/** A spec's normals as a repeating, mipmapped texture: the mipmaps average it towards flat, so it fades with distance. */
export function normalTile(spec: NormalTileSpec, maxAnisotropy: number): THREE.DataTexture {
  const heights = fbmHeights(spec.size, spec.seed); // the only pattern yet: switch on spec.pattern when #1040 adds more
  const texture = new THREE.DataTexture(heightsToNormals(heights, spec.size, spec.relief), spec.size, spec.size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

// ---------- the ground's relief (#1039) ----------
const GROUND_TILE_M = 6; // one tile's width on the ground
const GROUND_NORMAL_SCALE = 0.8;
const GROUND_SPEC: NormalTileSpec = { pattern: NormalPattern.FBM, size: 512, relief: 0.16, seed: 1039 };

/**
 * The ground's fine relief, as material parameters for the terrain: a normal tile repeated every GROUND_TILE_M metres.
 * The terrain's UVs run 0..1 over the world's bounds, so the texture's repeat alone tiles it in metres. A touch screen
 * gets a quarter of the texels.
 */
export function groundRelief(bounds: WorldBounds, look: { coarse: boolean; maxAnisotropy: number }) {
  const [x0, z0, x1, z1] = bounds;
  const normalMap = normalTile({ ...GROUND_SPEC, size: look.coarse ? 256 : 512 }, look.maxAnisotropy);
  normalMap.repeat.set(Math.abs(x1 - x0) / GROUND_TILE_M, Math.abs(z1 - z0) / GROUND_TILE_M);
  return {
    name: GROUND_RELIEF_MATERIAL,
    normalMap,
    normalScale: new THREE.Vector2(GROUND_NORMAL_SCALE, GROUND_NORMAL_SCALE),
  };
}
