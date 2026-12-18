// What is around a point (#131): how much lake, forest and building there is near it, as the village's ambient sound
// needs it, so the birds sing where the trees are and the lake laps where it is near. A coarse grid: the trees and the
// houses are counted into it once, and the lakes are asked for a cell the first time someone stands near it, so a
// question reads a few hundred cells and asks nothing of the world's own queries after the first. Rivers and streams
// aren't counted: they don't lap, and a stream's own sound would be a bed of its own.
import { clamp } from './math';
import { polygonArea, vertexCentre } from './polygon';

/** the grid's cells (m) */
const SURROUNDINGS_CELL_M = 20;
/** a lake within this distance is all around you; it fades out to WATER_REACH_M (m) */
export const WATER_NEAR_M = 25;
export const WATER_REACH_M = 140;
/** the trees and the houses are counted within this distance, the nearest counting most (m) */
const AROUND_M = 60;
/**
 * a cell with this many trees is forest through and through: the woods are drawn with a try at a tree every 110 m², and
 * a little over two of the 3.6 tries a 20 m cell gets are kept, the rest falling on a road or outside the wood's outline
 */
const FOREST_TREES_PER_CELL = 2.2;
/** this share of the ground under roofs is a built-up street: Torget's blocks are about a quarter */
const BUILT_COVER = 0.25;
/**
 * a lake this big or bigger laps all the way (m²); a smaller one, a share of that: a pond in town is still, where
 * Slättsjön's 14 ha has a wind's fetch to make waves
 */
const LAKE_FULL_M2 = 60000;
/** the lakes are asked at this many points along each side of a cell */
const WATER_SAMPLES = 2;

/** How much of each is around a point, each 0 to 1. */
export interface Around {
  /** 1 at a big lake's edge or on it, falling to 0 at WATER_REACH_M from it; a pond, a share of that */
  water: number;
  /** 1 inside a forest, a share of that among scattered trees */
  trees: number;
  /** 1 among a built-up street's houses, 0 in a field */
  built: number;
}

export interface SurroundingsInput {
  /** the index in `lakes` of the lake (x, z) is in, or -1 */
  lakeAt(x: number, z: number): number;
  /** the lakes, each as its shore and its islands' outlines, flat [x, z, …] */
  lakes: readonly { readonly rings: readonly number[][] }[];
  /** every tree, as flat [x, z, scale, …] triples */
  trees: readonly number[];
  /** the buildings' outlines, each flat [x, z, …] */
  buildings: readonly { readonly p: number[] }[];
}

// a cell's key: its column and row, offset so a negative one keeps its own key
const OFFSET = 1 << 15;
const keyOf = (cx: number, cz: number) => (cx + OFFSET) * (OFFSET * 2) + cz + OFFSET;
const cellOf = (v: number) => Math.floor(v / SURROUNDINGS_CELL_M);
const share = (v: number) => clamp(v, 0, 1);

export class Surroundings {
  private readonly treesByCell = new Map<number, number>();
  /** m² under roofs in each cell, each building counted in the cell its middle is in */
  private readonly roofByCell = new Map<number, number>();
  /** how much each lake counts, 0 to 1, by its size */
  private readonly lakeWeights: number[];
  /** the share of each cell that is lake, worked out the first time it is asked for */
  private readonly waterByCell = new Map<number, number>();

  constructor(private readonly input: SurroundingsInput) {
    const { trees, buildings, lakes } = input;
    this.lakeWeights = lakes.map(({ rings }) => {
      const [shore, ...islands] = rings;
      const area = polygonArea(shore) - islands.reduce((sum, island) => sum + polygonArea(island), 0);
      return share(area / LAKE_FULL_M2);
    });
    for (let i = 0; i + 1 < trees.length; i += 3)
      add(this.treesByCell, keyOf(cellOf(trees[i]), cellOf(trees[i + 1])), 1);
    for (const { p } of buildings) {
      const { x, z } = vertexCentre(p);
      add(this.roofByCell, keyOf(cellOf(x), cellOf(z)), polygonArea(p));
    }
  }

  /** What is around (x, z), written into `out`. */
  around(x: number, z: number, out: Around): Around {
    const cell = SURROUNDINGS_CELL_M;
    const reach = Math.ceil(WATER_REACH_M / cell);
    const cx0 = cellOf(x);
    const cz0 = cellOf(z);
    let water = 0;
    let trees = 0;
    let roof = 0;
    let weights = 0;
    for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
      for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
        const d = Math.hypot((cx + 0.5) * cell - x, (cz + 0.5) * cell - z);
        if (d > WATER_REACH_M) continue;
        const key = keyOf(cx, cz);
        // the nearest lake decides: one 30 m off is heard however much dry land is around you
        const near = 1 - share((d - WATER_NEAR_M) / (WATER_REACH_M - WATER_NEAR_M));
        if (near > water) water = Math.max(water, near * this.waterIn(cx, cz, key));
        // the trees and the roofs are an average over the cells near you, the nearest weighing most
        const w = 1 - d / (AROUND_M + cell);
        if (w <= 0) continue;
        weights += w;
        trees += w * (this.treesByCell.get(key) ?? 0);
        roof += w * (this.roofByCell.get(key) ?? 0);
      }
    }
    out.water = water;
    out.trees = weights > 0 ? share(trees / weights / FOREST_TREES_PER_CELL) : 0;
    out.built = weights > 0 ? share(roof / weights / (cell * cell) / BUILT_COVER) : 0;
    return out;
  }

  // the share of a cell's sample points in a lake, each by its lake's size, asked once per cell
  private waterIn(cx: number, cz: number, key: number): number {
    let wet = this.waterByCell.get(key);
    if (wet === undefined) {
      let n = 0;
      for (let i = 0; i < WATER_SAMPLES; i++)
        for (let j = 0; j < WATER_SAMPLES; j++) {
          const x = (cx + (i + 0.5) / WATER_SAMPLES) * SURROUNDINGS_CELL_M;
          const z = (cz + (j + 0.5) / WATER_SAMPLES) * SURROUNDINGS_CELL_M;
          const lake = this.input.lakeAt(x, z);
          if (lake >= 0) n += this.lakeWeights[lake] ?? 0;
        }
      wet = n / (WATER_SAMPLES * WATER_SAMPLES);
      this.waterByCell.set(key, wet);
    }
    return wet;
  }
}

function add(map: Map<number, number>, key: number, by: number) {
  map.set(key, (map.get(key) ?? 0) + by);
}
