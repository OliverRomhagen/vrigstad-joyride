// Tree trunks as obstacles (lab tree-trunks): each a circle at the tree's foot that BuildingIndex.collide pushes cars,
// people, cats and shot probes out of, as a barrier (addBarrier). A trunk that snaps stops colliding. Pure: no three.js,
// no DOM.

/** One trunk: its foot (m), its radius there (m), and whether a car can snap it (a thin one). */
export interface TrunkSpec {
  x: number;
  z: number;
  r: number;
  canSnap: boolean;
}

/** trunks are found by a grid of cells this size (m): a few trees a cell in the forest */
const CELL_M = 8;
/** cell keys are numbers: (column + offset) * stride + row + offset, for any column and row within ±offset */
const CELL_OFFSET = 1024,
  CELL_STRIDE = 2048;
const cellKey = (col: number, row: number) => (col + CELL_OFFSET) * CELL_STRIDE + row + CELL_OFFSET;

export class TreeTrunks {
  readonly trunks: readonly TrunkSpec[];
  /** whether each trunk still stands, by its index in `trunks` */
  private readonly standingByTrunk: boolean[];
  /** each cell lists the trunks whose foot is in it: a query reaches out by `maxR` more, for a trunk across a cell's edge */
  private readonly grid = new Map<number, number[]>();
  /** the widest trunk, so a query reaches every cell a trunk can touch it from (m) */
  private readonly maxR: number;

  constructor(trunks: readonly TrunkSpec[]) {
    this.trunks = trunks;
    this.standingByTrunk = trunks.map(() => true);
    let maxR = 0;
    trunks.forEach((t, i) => {
      maxR = Math.max(maxR, t.r);
      const key = cellKey(Math.floor(t.x / CELL_M), Math.floor(t.z / CELL_M));
      const list = this.grid.get(key);
      if (list) list.push(i);
      else this.grid.set(key, [i]);
    });
    this.maxR = maxR;
  }

  isStanding(i: number) {
    return this.standingByTrunk[i];
  }

  /** Snaps trunk i: it collides no more. */
  snap(i: number) {
    this.standingByTrunk[i] = false;
  }

  /** Fills `out` with the standing trunks whose circle comes within `reach` of (x, z) (m), by index, and returns it. */
  standingNear(x: number, z: number, reach: number, out: number[]) {
    out.length = 0;
    const R = reach + this.maxR,
      c0 = Math.floor((x - R) / CELL_M),
      c1 = Math.floor((x + R) / CELL_M),
      r0 = Math.floor((z - R) / CELL_M),
      r1 = Math.floor((z + R) / CELL_M);
    for (let c = c0; c <= c1; c++)
      for (let row = r0; row <= r1; row++) {
        const list = this.grid.get(cellKey(c, row));
        if (!list) continue;
        for (const i of list) {
          if (!this.standingByTrunk[i]) continue;
          const t = this.trunks[i],
            dx = t.x - x,
            dz = t.z - z,
            near = reach + t.r;
          if (dx * dx + dz * dz < near * near) out.push(i);
        }
      }
    return out;
  }

  /**
   * Pushes the circle `o` (radius r, m) out of every standing trunk it overlaps, as BuildingIndex.collide does from
   * walls. True on contact. Runs for every car, person and cat each step, so it loops here rather than through a callback.
   */
  collide(o: { x: number; z: number }, r: number) {
    const R = r + this.maxR,
      c0 = Math.floor((o.x - R) / CELL_M),
      c1 = Math.floor((o.x + R) / CELL_M),
      r0 = Math.floor((o.z - R) / CELL_M),
      r1 = Math.floor((o.z + R) / CELL_M);
    let hit = false;
    for (let c = c0; c <= c1; c++)
      for (let row = r0; row <= r1; row++) {
        const list = this.grid.get(cellKey(c, row));
        if (!list) continue;
        for (const i of list) {
          if (!this.standingByTrunk[i]) continue;
          const t = this.trunks[i],
            dx = o.x - t.x,
            dz = o.z - t.z,
            touch = r + t.r;
          if (dx * dx + dz * dz >= touch * touch) continue; // most are out of reach: no square root for them
          const d = Math.hypot(dx, dz),
            out = touch - d;
          hit = true;
          // dead centre: out along +x, so the push is never zero
          if (d < 1e-6) o.x += out;
          else {
            o.x += (dx / d) * out;
            o.z += (dz / d) * out;
          }
        }
      }
    return hit;
  }
}
