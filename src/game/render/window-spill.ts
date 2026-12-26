// The light a lit ground-floor window throws on the ground outside it: a soft warm cone that starts at the wall and widens
// as it fades, lying on the ground like the street lamps' pools and the cars' beams (no scene lights, one draw call for the
// whole village, nothing drawn by day). Which windows are lit is render/lit-windows.ts's windowLook, so a cone is always
// under a pane that glows. Upper floors throw none: their light would land far away, and thinly.
import * as THREE from 'three';
import { LIT_SHARE } from '#game/window-lights';
import { BoundaryKind } from '#world/plot-boundaries';
import { coneTexture } from './cone-texture';
import { byBedtime, litAmount, onCount, windowLook } from './lit-windows';
import { fogToBlack } from './street-lights';

/** a cone's length from the wall (m), how much wider than its window it is at the wall (×), and how fast it spreads (m wider per m out) */
const SPILL_LENGTH_M = 3.5,
  SPILL_NEAR_WIDER = 1.2,
  SPILL_SPREAD = 1.4;
/** a cone is cut into this many rows out from the wall and columns across, each corner on the ground under it; each column stops at what blocks it, so more of them follow a hedge's end closer */
const ROWS = 3,
  COLS = 6;
/** a column's light is followed out from the wall in steps this long (m) to find what blocks it */
export const BLOCK_STEP_M = 0.2;
/** past a blocker that lets some light by, a column goes on dimmer from this much further out (a share of its length) */
const DIM_OVER = 0.01;
/**
 * how much of a window's light gets past each kind of boundary: all of it through chain-link, some between pickets and
 * rails and over a low stone wall, none through a hedge or close boards
 */
const LIGHT_PAST: Record<BoundaryKind, number> = {
  [BoundaryKind.HEDGE]: 0,
  [BoundaryKind.PICKET]: 0.5,
  [BoundaryKind.BOARD]: 0,
  [BoundaryKind.WALL]: 0.7,
  [BoundaryKind.MESH]: 1,
  [BoundaryKind.FIELD_WALL]: 0.35,
  [BoundaryKind.ROUNDPOLE]: 0.6,
};
/** a cone lies this far over the ground (m), stands this far out from the wall (m), and adds this much of its window's colour to the ground */
const SPILL_LIFT_M = 0.05,
  SPILL_OUT_M = 0.06,
  SPILL_STRENGTH = 0.5;

/** the cones' mesh name: the test finds it by it */
export const WINDOW_SPILL_NAME = 'window-spill';

const KINDS = Object.values(BoundaryKind); // built once: lightPast runs for every step of every cone
/** The share of the light that gets past the boundaries in `kinds`, bits as BoundaryIndex.touching gives them: the least that any of them lets by. */
export function lightPast(kinds: number) {
  let share = 1;
  for (const kind of KINDS) if (kinds & (1 << kind)) share = Math.min(share, LIGHT_PAST[kind]);
  return share;
}

export class WindowSpill {
  /** how many cones were made: the test hook's `lights.windowCones` */
  count = 0;
  private position: number[] = [];
  private colour: number[] = [];
  private uv: number[] = [];
  private indexEnds: number[] = [0]; // where the index ends with none, one, two … of the cones drawn, the latest to bed first
  private bedtimes: number[] = []; // each cone's as added, then sorted once the mesh is made
  private mesh: THREE.Mesh | null = null;
  private readonly texture: THREE.CanvasTexture;
  private material: THREE.Material & { color: THREE.Color };

  constructor(doc: Pick<Document, 'createElement'>) {
    this.texture = coneTexture(doc, 1.4, 0.9);
    // fades to black in the fog, as the ground under it fades to the fog's colour (fogToBlack); the WebGPU renderer's twin
    // takes it over in portMaterial
    this.material = fogToBlack(
      new THREE.MeshBasicMaterial({
        map: this.texture,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -44, // past the crossings and parking paint, as the cars' beams
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
  }

  /**
   * A cone out from the wall at (x, z), for the window `window` of `house`, if that window is lit: the wall's outward
   * normal is (nx, nz), it runs along (ux, uz), and the window's glass is `glassW` m wide; `share` of such windows are lit, and one that `isOnAllNight` has no bedtime. Each corner's height is set in `finish`, once the streetscape is built.
   */
  add(
    x: number,
    z: number,
    nx: number,
    nz: number,
    ux: number,
    uz: number,
    glassW: number,
    house: { x: number; z: number },
    window: number,
    share = LIT_SHARE,
    isOnAllNight = false,
  ) {
    const { lit, colour, k, bedtime } = windowLook(house.x, house.z, window, share);
    if (!lit) return;
    const x0 = x + nx * SPILL_OUT_M,
      z0 = z + nz * SPILL_OUT_M,
      near = glassW * SPILL_NEAR_WIDER;
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS,
        width = near + SPILL_SPREAD * SPILL_LENGTH_M * t;
      for (let c = 0; c <= COLS; c++) {
        const across = (c / COLS - 0.5) * width,
          px = x0 + nx * SPILL_LENGTH_M * t + ux * across,
          pz = z0 + nz * SPILL_LENGTH_M * t + uz * across;
        this.position.push(px, 0, pz); // y comes in finish()
        this.colour.push(colour.r * k * SPILL_STRENGTH, colour.g * k * SPILL_STRENGTH, colour.b * k * SPILL_STRENGTH);
        this.uv.push(c / COLS, t);
      }
    }
    this.bedtimes.push(isOnAllNight ? 0 : bedtime);
    this.count++;
  }

  /**
   * Makes the mesh from the cones added so far, in `scene`, with each corner on the ground under it, and frees what collected them.
   * Called once, after the streetscape and the plots are built: `groundAt` counts the roads and pavements, which sit above the
   * bare terrain, and `lightPastAt` says how much of the light gets past what stands within `r` (m): 1 in the open, less
   * at a picket fence or a low wall (#2277), 0 at a hedge or a house, which it stops at (#1392).
   */
  finish(
    scene: THREE.Scene,
    groundAt: (x: number, z: number) => number,
    lightPastAt: (x: number, z: number, r: number) => number,
  ) {
    if (this.mesh || !this.count) return;
    const rowsByCone = this.cutAtBlocks(lightPastAt),
      firstCorners = [0];
    for (const rows of rowsByCone) firstCorners.push(firstCorners.at(-1)! + (rows + 1) * (COLS + 1));
    for (let i = 0; i < this.position.length; i += 3)
      this.position[i + 1] = groundAt(this.position[i], this.position[i + 2]) + SPILL_LIFT_M;
    const { order, sorted } = byBedtime(this.bedtimes),
      index: number[] = [];
    this.bedtimes = sorted;
    for (const i of order) {
      for (let r = 0; r < rowsByCone[i]; r++)
        for (let c = 0; c < COLS; c++) {
          const a = firstCorners[i] + r * (COLS + 1) + c,
            d = a + COLS + 1;
          index.push(a, d, a + 1, a + 1, d, d + 1);
        }
      this.indexEnds.push(index.length);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.name = WINDOW_SPILL_NAME;
    this.mesh.visible = false;
    this.mesh.renderOrder = 1; // after the opaque ground it lies on
    scene.add(this.mesh);
    this.position.length = this.colour.length = this.uv.length = 0;
  }

  /**
   * Ends each column of each cone at the first thing that stops its light, cut off there rather than squeezed: what is
   * left keeps its brightness. Something that lets part of it by dims the column from there on, at once: a pair of rows
   * stands on either side of it, besides the ones that follow the ground. Returns how many rows each cone has now.
   * Few cones are dimmed: the rest are cut where they lie, since copying every corner costs more than the cuts (#2325).
   */
  private cutAtBlocks(lightPastAt: (x: number, z: number, r: number) => number) {
    const { position: p, colour, uv } = this,
      across = COLS + 1,
      corners = (ROWS + 1) * across,
      pieces = { position: [] as number[][], colour: [] as number[][], uv: [] as number[][] },
      rowsByCone: number[] = [],
      // the cone's columns, the same objects for every cone: from (x, z) along (dx, dz) to `end`, 0 to 1 of the way
      columns = Array.from({ length: across }, () => ({
        ...{ x: 0, z: 0, dx: 0, dz: 0, end: 1 },
        dims: [] as { t: number; share: number }[], // where the light dims, and what is left of it from there on
      }));
    let kept = 0; // the first corner that isn't in `pieces` yet
    for (let cone = 0; cone < p.length / 3; cone += corners) {
      columns.forEach((column, c) => {
        const near = (cone + c) * 3,
          far = (cone + ROWS * across + c) * 3,
          x = p[near],
          z = p[near + 2],
          dx = p[far] - x,
          dz = p[far + 2] - z,
          steps = Math.ceil(Math.hypot(dx, dz) / BLOCK_STEP_M),
          { dims } = column;
        dims.length = 0;
        let step = 1, // the first is on the window's own wall
          last = 1;
        for (; step < steps; step++) {
          const share = lightPastAt(x + (dx * step) / steps, z + (dz * step) / steps, BLOCK_STEP_M / 2);
          if (share === 0) break;
          // one fence is met by several steps: it dims the light once
          if (share < 1 && share !== last) dims.push({ t: step / steps, share: share * (dims.at(-1)?.share ?? 1) });
          last = share;
        }
        column.x = x;
        column.z = z;
        column.dx = dx;
        column.dz = dz;
        column.end = step / steps;
      });
      if (columns.every(({ dims }) => !dims.length)) {
        columns.forEach(({ x, z, dx, dz, end }, c) => {
          if (end === 1) return;
          for (let r = 1; r <= ROWS; r++) {
            const t = Math.min(r / ROWS, end),
              i = cone + r * across + c;
            p[i * 3] = x + dx * t;
            p[i * 3 + 2] = z + dz * t;
            uv[i * 2 + 1] = t;
          }
        });
        rowsByCone.push(ROWS);
        continue;
      }
      const cut = { position: [] as number[], colour: [] as number[], uv: [] as number[] };
      // the same rows for every column, or the triangles between a column with a fence and one without would stretch
      const rowsAt = new Set(Array.from({ length: ROWS + 1 }, (_, r) => r / ROWS));
      for (const { dims } of columns) for (const { t } of dims) rowsAt.add(t).add(t + DIM_OVER);
      rowsByCone.push(rowsAt.size - 1);
      for (const row of [...rowsAt].sort((a, b) => a - b))
        columns.forEach(({ x, z, dx, dz, dims, end }, c) => {
          const t = Math.min(row, end);
          let left = 1;
          for (const dim of dims) if (t > dim.t) left = dim.share;
          cut.position.push(x + dx * t, 0, z + dz * t);
          for (let k = 0; k < 3; k++) cut.colour.push(colour[cone * 3 + k] * left);
          cut.uv.push(c / COLS, t);
        });
      pieces.position.push(p.slice(kept * 3, cone * 3), cut.position);
      pieces.colour.push(colour.slice(kept * 3, cone * 3), cut.colour);
      pieces.uv.push(uv.slice(kept * 2, cone * 2), cut.uv);
      kept = cone + corners;
    }
    if (kept) {
      this.position = ([] as number[]).concat(...pieces.position, p.slice(kept * 3));
      this.colour = ([] as number[]).concat(...pieces.colour, colour.slice(kept * 3));
      this.uv = ([] as number[]).concat(...pieces.uv, uv.slice(kept * 2));
    }
    return rowsByCone;
  }

  /** Once a frame, with lightLevel's dark and the clock's hour: the cones fade in and go out with their panes, and nothing is drawn by day. */
  update(dark: number, hour: number) {
    const k = litAmount(dark);
    this.material.color.setScalar(k);
    if (!this.mesh) return;
    this.mesh.visible = k > 0;
    this.mesh.geometry.setDrawRange(0, this.indexEnds[onCount(this.bedtimes, hour)]);
  }

  /** As LitWindows.portMaterial: the WebGPU renderer's material, which fades to black in the fog, in place of the cones'. */
  portMaterial(port: (source: THREE.MeshBasicMaterial) => THREE.Material & { color: THREE.Color }) {
    const old = this.material as THREE.MeshBasicMaterial;
    this.material = port(old);
    if (this.mesh) this.mesh.material = this.material;
    old.dispose();
  }

  /** Frees the mesh, its material and its texture. */
  dispose() {
    this.mesh?.removeFromParent();
    this.mesh?.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
    this.mesh = null;
  }
}
