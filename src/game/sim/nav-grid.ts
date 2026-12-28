// Paths on foot round boxes on open ground: a grid of square cells over a rectangle of the world, each free or blocked,
// searched with A*. A box blocks every cell whose middle lies within `clearM` of it (a walker's radius and a margin), so a
// path through free cells keeps a walker's body off the box; a diagonal step needs both cells beside it free, so no path
// cuts a corner. The path found is pulled straight (each point to the furthest one still in a clear line), so a walker
// goes in a few straight legs, not in steps of a cell. Generic: it knows boxes, not the arena (arena.ts plans its
// fighters' ways back to their spots with it); other walkers can use it later. Plain data and rules: no three.js, no DOM.
// The search allocates nothing after the grid is built: its arrays are made once and marked by a stamp per search.

/** A box on the ground, turned any way: its own x axis runs towards (cos yaw, sin yaw) in world x and z. */
export interface NavBox {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly hx: number;
  readonly hz: number;
}

/** a step along a row or a column costs 1, a diagonal √2 */
const DIAGONAL = Math.SQRT2;
/** a step into a cell that is free but near a box costs this much more, so a path keeps off a box where there is room,
 * and pulls straight into longer legs */
const NEAR_COST = 0.5;
/** how far snapFree looks for a free cell, in cells out from the one asked about */
const SNAP_RINGS = 12;
/** the eight steps from a cell: column, row */
const STEPS = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, 1, -1, -1, 1, -1, -1];

/** A grid of free and blocked cells over [x0, x1] × [z0, z1], and paths through it. */
export class NavGrid {
  readonly x0: number;
  readonly z0: number;
  readonly cellM: number;
  readonly cols: number;
  readonly rows: number;
  private readonly clearM: number;
  /** 1 for a blocked cell, by row * cols + column */
  private readonly blocked: Uint8Array;
  /**
   * the same, with the boxes grown by half a cell's diagonal more, for the straight legs: a cell is free by its middle,
   * and a point of a leg can lie anywhere in it, that much nearer a box
   */
  private readonly lineBlocked: Uint8Array;
  /** the cost from the start, the cell it was reached from, and the search that last set them */
  private readonly cost: Float32Array;
  private readonly from: Int32Array;
  private readonly seen: Uint32Array;
  private readonly done: Uint32Array;
  /** the open cells, a binary heap on their estimate; a cell can be in it more than once, the dearer copies skipped */
  private readonly heap: Int32Array;
  private readonly heapF: Float32Array;
  private heapN = 0;
  private search = 0;
  /** the cells of the last path, goal first, before it is pulled straight */
  private readonly trail: number[] = [];

  constructor(bounds: { x0: number; z0: number; x1: number; z1: number }, cellM: number, clearM: number) {
    this.x0 = bounds.x0;
    this.z0 = bounds.z0;
    this.cellM = cellM;
    this.clearM = clearM;
    this.cols = Math.ceil((bounds.x1 - bounds.x0) / cellM);
    this.rows = Math.ceil((bounds.z1 - bounds.z0) / cellM);
    const n = this.cols * this.rows;
    this.blocked = new Uint8Array(n);
    this.lineBlocked = new Uint8Array(n);
    this.cost = new Float32Array(n);
    this.from = new Int32Array(n);
    this.seen = new Uint32Array(n);
    this.done = new Uint32Array(n);
    // each cell is pushed at most once per neighbour that improves it
    this.heap = new Int32Array(n * 8);
    this.heapF = new Float32Array(n * 8);
  }

  /** Blocks every cell the boxes (grown by clearM) cover, and frees the rest. */
  rebuild(boxes: readonly NavBox[]) {
    this.mark(this.blocked, boxes, this.clearM);
    this.mark(this.lineBlocked, boxes, this.clearM + this.cellM * Math.SQRT1_2);
  }

  private mark(cells: Uint8Array, boxes: readonly NavBox[], clearM: number) {
    cells.fill(0);
    const { cellM } = this;
    for (const b of boxes) {
      const c = Math.cos(b.yaw),
        s = Math.sin(b.yaw),
        ex = Math.abs(b.hx * c) + Math.abs(b.hz * s) + clearM,
        ez = Math.abs(b.hx * s) + Math.abs(b.hz * c) + clearM;
      const c0 = Math.max(0, this.colOf(b.x - ex)),
        c1 = Math.min(this.cols - 1, this.colOf(b.x + ex)),
        r0 = Math.max(0, this.rowOf(b.z - ez)),
        r1 = Math.min(this.rows - 1, this.rowOf(b.z + ez));
      for (let r = r0; r <= r1; r++)
        for (let col = c0; col <= c1; col++) {
          const dx = this.x0 + (col + 0.5) * cellM - b.x,
            dz = this.z0 + (r + 0.5) * cellM - b.z,
            u = Math.abs(dx * c + dz * s) - b.hx,
            v = Math.abs(-dx * s + dz * c) - b.hz;
          if (Math.hypot(Math.max(u, 0), Math.max(v, 0)) <= clearM) cells[r * this.cols + col] = 1;
        }
    }
  }

  /** Whether a walker can stand at (x, z): in the grid, and clear of every box. */
  isFree(x: number, z: number) {
    const col = this.colOf(x),
      r = this.rowOf(z);
    return this.inside(col, r) && !this.blocked[r * this.cols + col];
  }

  /** The middle of the free cell nearest (x, z) into `out`, or (x, z) itself when it is free. False when none is near. */
  snapFree(x: number, z: number, out: { x: number; z: number }): boolean {
    if (this.isFree(x, z)) {
      out.x = x;
      out.z = z;
      return true;
    }
    const c0 = this.colOf(x),
      r0 = this.rowOf(z);
    let best = -1,
      bestD = Infinity,
      lastRing = SNAP_RINGS;
    // a corner of one ring can be further than the middle of a side of the next: one ring more after the first found
    for (let ring = 1; ring <= lastRing; ring++)
      for (let r = r0 - ring; r <= r0 + ring; r++)
        for (let col = c0 - ring; col <= c0 + ring; col++) {
          if (Math.max(Math.abs(r - r0), Math.abs(col - c0)) !== ring || !this.inside(col, r)) continue;
          const i = r * this.cols + col;
          if (this.blocked[i]) continue;
          const d = Math.hypot(this.midX(col) - x, this.midZ(r) - z);
          if (d < bestD) {
            bestD = d;
            best = i;
            lastRing = Math.min(lastRing, ring + 1);
          }
        }
    if (best < 0) return false;
    out.x = this.midX(best % this.cols);
    out.z = this.midZ(Math.floor(best / this.cols));
    return true;
  }

  /**
   * Whether a walker can go in a straight line from (ax, az) to (bx, bz): every point of it, looked at every quarter
   * cell, clear of the boxes grown by clearM, as a free cell's middle is. In the cells it starts and ends in, which a
   * path's points are the middles of, a free cell is enough: a path round a box runs through the cells nearest it.
   */
  clearLine(ax: number, az: number, bx: number, bz: number) {
    const d = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.ceil(d / (this.cellM * 0.25))),
      first = this.rowOf(az) * this.cols + this.colOf(ax),
      last = this.rowOf(bz) * this.cols + this.colOf(bx);
    for (let k = 1; k <= n; k++) {
      const t = k / n,
        col = this.colOf(ax + (bx - ax) * t),
        r = this.rowOf(az + (bz - az) * t);
      if (!this.inside(col, r)) return false;
      const i = r * this.cols + col;
      if (this.blocked[i] || (this.lineBlocked[i] && i !== first && i !== last)) return false;
    }
    return true;
  }

  /**
   * A path from (fx, fz) to (tx, tz) through free cells, pulled straight, into `out` as x, z pairs: the points to walk to
   * in turn, the goal last. A start or a goal in a blocked cell moves to the nearest free one first. False, and `out`
   * empty, when there is no way.
   */
  findPath(fx: number, fz: number, tx: number, tz: number, out: number[]): boolean {
    out.length = 0;
    const start = _start,
      goal = _goal;
    if (!this.snapFree(fx, fz, start) || !this.snapFree(tx, tz, goal)) return false;
    const s = this.rowOf(start.z) * this.cols + this.colOf(start.x),
      gc = this.colOf(goal.x),
      gr = this.rowOf(goal.z),
      g = gr * this.cols + gc;
    const id = ++this.search;
    this.heapN = 0;
    this.seen[s] = id;
    this.cost[s] = 0;
    this.from[s] = -1;
    this.push(s, this.guess(s, gc, gr));
    let found = false;
    while (this.heapN) {
      const i = this.pop();
      if (this.done[i] === id) continue; // a dearer copy
      this.done[i] = id;
      if (i === g) {
        found = true;
        break;
      }
      const col = i % this.cols,
        r = (i - col) / this.cols;
      for (let k = 0; k < STEPS.length; k += 2) {
        const dc = STEPS[k],
          dr = STEPS[k + 1],
          nc = col + dc,
          nr = r + dr;
        if (!this.inside(nc, nr)) continue;
        const j = nr * this.cols + nc;
        if (this.blocked[j] || this.done[j] === id) continue;
        const isDiagonal = dc !== 0 && dr !== 0;
        if (isDiagonal && (this.blocked[r * this.cols + nc] || this.blocked[nr * this.cols + col])) continue; // no corner cut
        const c = this.cost[i] + (isDiagonal ? DIAGONAL : 1) + (this.lineBlocked[j] ? NEAR_COST : 0);
        if (this.seen[j] === id && c >= this.cost[j]) continue;
        this.seen[j] = id;
        this.cost[j] = c;
        this.from[j] = i;
        this.push(j, c + this.guess(j, gc, gr));
      }
    }
    if (!found) return false;
    const { trail } = this;
    trail.length = 0;
    for (let i = this.from[g]; i !== s && i >= 0; i = this.from[i]) trail.push(i);
    // pulled straight: from where it stands, to the furthest point of the path still in a clear line, and on from there.
    const n = trail.length;
    let ax = start.x,
      az = start.z;
    if (start.x !== fx || start.z !== fz) out.push(ax, az); // out of a blocked cell first
    for (let i = 0; ; ) {
      let j = i; // the next point is always in a clear line: a neighbouring cell, its corners free
      for (let m = n; m > i; m--)
        if (this.clearLine(ax, az, this.pointX(m), this.pointZ(m))) {
          j = m;
          break;
        }
      ax = this.pointX(j);
      az = this.pointZ(j);
      out.push(ax, az);
      if (j === n) break;
      i = j + 1;
    }
    return true;
  }

  // point m of the last path, from the start: the trail's cells, then the goal
  private pointX(m: number) {
    const { trail } = this;
    return m === trail.length ? _goal.x : this.midX(trail[trail.length - 1 - m] % this.cols);
  }

  private pointZ(m: number) {
    const { trail } = this;
    return m === trail.length ? _goal.z : this.midZ(Math.floor(trail[trail.length - 1 - m] / this.cols));
  }

  // the octile distance to the goal, in steps: never more than the way left, so A* finds the shortest
  private guess(i: number, gc: number, gr: number) {
    const dc = Math.abs((i % this.cols) - gc),
      dr = Math.abs(Math.floor(i / this.cols) - gr);
    return Math.max(dc, dr) + (DIAGONAL - 1) * Math.min(dc, dr);
  }

  private push(i: number, f: number) {
    const { heap, heapF } = this;
    let k = this.heapN++;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (heapF[up] <= f) break;
      heap[k] = heap[up];
      heapF[k] = heapF[up];
      k = up;
    }
    heap[k] = i;
    heapF[k] = f;
  }

  private pop() {
    const { heap, heapF } = this,
      top = heap[0],
      n = --this.heapN,
      last = heap[n],
      lastF = heapF[n];
    let k = 0;
    for (;;) {
      let child = 2 * k + 1;
      if (child >= n) break;
      if (child + 1 < n && heapF[child + 1] < heapF[child]) child++;
      if (heapF[child] >= lastF) break;
      heap[k] = heap[child];
      heapF[k] = heapF[child];
      k = child;
    }
    heap[k] = last;
    heapF[k] = lastF;
    return top;
  }

  private colOf(x: number) {
    return Math.floor((x - this.x0) / this.cellM);
  }

  private rowOf(z: number) {
    return Math.floor((z - this.z0) / this.cellM);
  }

  private midX(col: number) {
    return this.x0 + (col + 0.5) * this.cellM;
  }

  private midZ(r: number) {
    return this.z0 + (r + 0.5) * this.cellM;
  }

  private inside(col: number, r: number) {
    return col >= 0 && r >= 0 && col < this.cols && r < this.rows;
  }
}

const _start = { x: 0, z: 0 },
  _goal = { x: 0, z: 0 };
