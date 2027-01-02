// Tree trunks as obstacles: each a circle at the tree's foot that BuildingIndex.collide pushes cars,
// people, cats and shot probes out of, as a barrier (addBarrier). A trunk that snaps stops colliding. Its crown, as an
// upright cylinder, is what Entrahaken's hook catches on (crownOnSegment). Pure: no three.js, no DOM.

/** A crown as an upright cylinder: from and to this high over the ground at the foot (m), and this wide (m). */
export interface CrownSpan {
  fromM: number;
  toM: number;
  r: number;
}

/** One trunk: its foot (m), its radius there (m), whether a car can snap it (a thin one), and its crown, if it has one. */
export interface TrunkSpec {
  x: number;
  z: number;
  r: number;
  canSnap: boolean;
  crown?: CrownSpan;
}

/** Where a line met a crown, and the way its surface faces there. */
export interface CrownHit {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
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
  /** the widest crown, as maxR for the crowns (m) */
  private readonly maxCrownR: number;

  constructor(trunks: readonly TrunkSpec[]) {
    this.trunks = trunks;
    this.standingByTrunk = trunks.map(() => true);
    let maxR = 0,
      maxCrownR = 0;
    trunks.forEach((t, i) => {
      maxR = Math.max(maxR, t.r);
      maxCrownR = Math.max(maxCrownR, t.crown?.r ?? 0);
      const key = cellKey(Math.floor(t.x / CELL_M), Math.floor(t.z / CELL_M));
      const list = this.grid.get(key);
      if (list) list.push(i);
      else this.grid.set(key, [i]);
    });
    this.maxR = maxR;
    this.maxCrownR = maxCrownR;
  }

  /**
   * The nearest point where the line from (x0, y0, z0) to (x1, y1, z1) enters a standing tree's crown, written to `out`
   * with the crown's outward face there; false when it meets none. A line that starts inside a crown doesn't meet that
   * one. `groundAt` gives the ground at a tree's foot, which its crown is measured from.
   */
  crownOnSegment(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    groundAt: (x: number, z: number) => number,
    out: CrownHit,
  ): boolean {
    const R = this.maxCrownR;
    if (R <= 0) return false;
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0,
      c0 = Math.floor((Math.min(x0, x1) - R) / CELL_M),
      c1 = Math.floor((Math.max(x0, x1) + R) / CELL_M),
      r0 = Math.floor((Math.min(z0, z1) - R) / CELL_M),
      r1 = Math.floor((Math.max(z0, z1) + R) / CELL_M);
    let best = Infinity;
    for (let c = c0; c <= c1; c++)
      for (let row = r0; row <= r1; row++) {
        const list = this.grid.get(cellKey(c, row));
        if (!list) continue;
        for (const i of list) {
          const t = this.trunks[i],
            crown = t.crown;
          if (!crown || !this.standingByTrunk[i]) continue;
          const foot = groundAt(t.x, t.z),
            lo = foot + crown.fromM,
            hi = foot + crown.toM,
            fx = x0 - t.x,
            fz = z0 - t.z,
            rr = crown.r * crown.r,
            startIn = fx * fx + fz * fz <= rr;
          if (startIn && y0 >= lo && y0 <= hi) continue; // from inside this crown
          // its side: where the line comes within r of the trunk's line, going in
          const a = dx * dx + dz * dz;
          if (!startIn && a > 1e-12) {
            const b = fx * dx + fz * dz,
              disc = b * b - a * (fx * fx + fz * fz - rr);
            if (disc >= 0) {
              const k = (-b - Math.sqrt(disc)) / a,
                y = y0 + dy * k;
              if (k >= 0 && k <= 1 && k < best && y >= lo && y <= hi) {
                best = k;
                out.nx = (fx + dx * k) / crown.r;
                out.ny = 0;
                out.nz = (fz + dz * k) / crown.r;
              }
            }
          }
          // its bottom, from below, and its top, from above
          if (Math.abs(dy) > 1e-9)
            for (const [capY, up] of [
              [lo, -1],
              [hi, 1],
            ] as const) {
              if ((y0 - capY) * up < 0) continue; // on the inner side of this face
              const k = (capY - y0) / dy;
              if (k < 0 || k > 1 || k >= best) continue;
              const px = fx + dx * k,
                pz = fz + dz * k;
              if (px * px + pz * pz > rr) continue;
              best = k;
              out.nx = out.nz = 0;
              out.ny = up;
            }
        }
      }
    if (best === Infinity) return false;
    out.x = x0 + dx * best;
    out.y = y0 + dy * best;
    out.z = z0 + dz * best;
    return true;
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
