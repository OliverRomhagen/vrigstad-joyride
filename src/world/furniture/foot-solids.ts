// What stops a person on foot at street furniture: the solid boxes of each kind with `solids` (a bus shelter's back and
// ends, a stop sign's pole, a planter, the pitch's rail), turned with their placement, as the physics world places them
// for the cars (scaledSolids). A box above their head or below their ankles stops no one: a goal's crossbar is walked
// under, and a jump clears a pitch rail.
// One knocked loose (`isLoose`) stops no one where it stood. Pure: no three.js, no DOM.
import { placementFeet } from './bales';
import { scaledSolids } from './definitions';
import type { FurniturePlacement } from './placer';

/** a box stops someone on foot only if part of it is between these heights over their feet (m): ankles to head */
const FOOT_LOW_M = 0.3;
const FOOT_HIGH_M = 1.8;
/** boxes are found by a grid of cells this size (m), by their middles: a query reaches out by the widest box's reach */
const CELL_M = 8;
const CELL_OFFSET = 1024,
  CELL_STRIDE = 2048;
const cellKey = (col: number, row: number) => (col + CELL_OFFSET) * CELL_STRIDE + row + CELL_OFFSET;
/** each box's numbers in `boxes`: its middle x, z, its turn's cos and sin, its half length along x and z, its bottom and
 * top over the foot of its placement (m) */
const STRIDE = 8;

export class FootSolids {
  /** the boxes, STRIDE numbers each */
  private readonly boxes: Float64Array;
  /** which placement each box is of, by its index in `placements` */
  private readonly placementByBox: Int32Array;
  private readonly grid = new Map<number, number[]>();
  /** the furthest a box reaches from its middle (m) */
  private readonly reachM: number;

  constructor(
    private readonly placements: readonly FurniturePlacement[],
    groundAt: (x: number, z: number) => number,
    /** whether the placement with this id is knocked loose, off its stand */
    private readonly isLoose: (placementId: string) => boolean = () => false,
  ) {
    const feet = placementFeet(placements, groundAt),
      found: number[] = [],
      owners: number[] = [];
    let reachM = 0;
    placements.forEach((p, i) => {
      const solids = scaledSolids(p.kind, p.scale);
      if (!solids) return;
      const { x, z } = feet[i],
        cos = Math.cos(p.rotationY),
        sin = Math.sin(p.rotationY);
      for (const b of solids) {
        // turned as three.js turns the placement: x' = x cos + z sin, z' = −x sin + z cos
        const cx = x + b.x * cos + b.z * sin,
          cz = z - b.x * sin + b.z * cos,
          k = owners.length;
        found.push(cx, cz, cos, sin, b.hx, b.hz, b.y - b.hy, b.y + b.hy);
        owners.push(i);
        reachM = Math.max(reachM, Math.hypot(b.hx, b.hz));
        const key = cellKey(Math.floor(cx / CELL_M), Math.floor(cz / CELL_M)),
          list = this.grid.get(key);
        if (list) list.push(k);
        else this.grid.set(key, [k]);
      }
    });
    this.boxes = Float64Array.from(found);
    this.placementByBox = Int32Array.from(owners);
    this.reachM = reachM;
  }

  /**
   * Pushes the circle `o` (radius r, m) out of every box near it of furniture that stands, as BuildingIndex.collide
   * does from walls, the shortest way out. `feetY` is how high their feet are over the ground (m), in a jump. True on
   * contact.
   */
  collide(o: { x: number; z: number }, r: number, feetY = 0) {
    const R = r + this.reachM,
      c0 = Math.floor((o.x - R) / CELL_M),
      c1 = Math.floor((o.x + R) / CELL_M),
      r0 = Math.floor((o.z - R) / CELL_M),
      r1 = Math.floor((o.z + R) / CELL_M),
      { boxes } = this;
    let hit = false;
    for (let c = c0; c <= c1; c++)
      for (let row = r0; row <= r1; row++) {
        const list = this.grid.get(cellKey(c, row));
        if (!list) continue;
        for (const k of list) {
          const j = k * STRIDE,
            dx = o.x - boxes[j],
            dz = o.z - boxes[j + 1],
            hx = boxes[j + 4],
            hz = boxes[j + 5],
            far = r + hx + hz;
          if (dx * dx + dz * dz >= far * far) continue; // most are out of reach
          if (boxes[j + 7] < feetY + FOOT_LOW_M || boxes[j + 6] > feetY + FOOT_HIGH_M) continue; // under or over them
          if (this.isLoose(this.placements[this.placementByBox[k]].id)) continue;
          const cos = boxes[j + 2],
            sin = boxes[j + 3],
            // into the box's own frame, the turn undone
            lx = dx * cos - dz * sin,
            lz = dx * sin + dz * cos;
          let px: number, pz: number;
          if (Math.abs(lx) <= hx && Math.abs(lz) <= hz) {
            // the middle inside: out through the nearest side
            const outX = hx - Math.abs(lx) + r,
              outZ = hz - Math.abs(lz) + r;
            if (outX < outZ) {
              px = (lx < 0 ? -1 : 1) * outX;
              pz = 0;
            } else {
              px = 0;
              pz = (lz < 0 ? -1 : 1) * outZ;
            }
          } else {
            const nx = lx - Math.max(-hx, Math.min(hx, lx)),
              nz = lz - Math.max(-hz, Math.min(hz, lz)),
              d = Math.hypot(nx, nz);
            if (d >= r) continue;
            px = (nx / d) * (r - d);
            pz = (nz / d) * (r - d);
          }
          // back into the world's frame
          o.x += px * cos + pz * sin;
          o.z += -px * sin + pz * cos;
          hit = true;
        }
      }
    return hit;
  }
}
