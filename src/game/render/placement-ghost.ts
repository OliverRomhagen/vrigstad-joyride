// Where build mode's Add would put a new house, bench, lamp or bin: an outline of it under the cursor, and a faint grid of
// the half-metre steps it snaps to round it, fading out with distance (#779). One set of lines for the whole time the game
// runs: moving the cursor writes the new outline into the same buffers, so the GPU buffers aren't made or freed per move.
import * as THREE from 'three';
import { col } from '#world/three-legacy';

const GHOST_COLOUR = 0xffd34d; // the builder's gold, as the selection glow
const OUTLINE_OPACITY = 0.7; // the outline: plain enough to read where the walls will stand
const GRID_OPACITY = 0.35; // the grid's lines at the middle; they fade to nothing at GRID_REACH_M
const GRID_STEP_M = 0.5; // the snap step (build-mode.ts STEP_M), so a line is a spot the house can stand on
const GRID_REACH_M = 6; // the grid reaches this far from the middle each way
const GRID_PIECE_M = 1; // each grid line follows the ground in pieces this long
const LIFT_M = 0.1; // above the ground, so the ground doesn't cover the lines, nor a 1 m piece where it bends over a bank
const MAX_CORNERS = 16; // the footprints build mode adds are rectangles; room for more
const GRID_LINES = Math.round((2 * GRID_REACH_M) / GRID_STEP_M) + 1; // each way
const GRID_PIECES = Math.round((2 * GRID_REACH_M) / GRID_PIECE_M);
const GRID_VERTS = 2 * GRID_LINES * GRID_PIECES * 2; // both ways, two ends to a piece
const OUTLINE_VERTS = MAX_CORNERS * 3 * 2; // per corner: its foot edge, its top edge and its upright

export class PlacementGhost {
  private readonly lines: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;

  constructor(scene: THREE.Scene) {
    const geometry = new THREE.BufferGeometry();
    const verts = GRID_VERTS + OUTLINE_VERTS;
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(verts * 4), 4));
    const material = new THREE.LineBasicMaterial({
      color: col(GHOST_COLOUR),
      transparent: true,
      vertexColors: true, // rgb white; the fourth number is each line's opacity
      depthWrite: false,
      fog: false,
    });
    material.toneMapped = false; // the gold as written, as the selection glow's
    this.lines = new THREE.LineSegments(geometry, material);
    this.lines.renderOrder = 10;
    this.lines.frustumCulled = false; // the buffers change under it
    this.lines.visible = false;
    scene.add(this.lines);
  }

  /**
   * Shows the outline of footprint `p` (x, z pairs, a rectangle as build mode adds) `heightM` tall, with the grid round
   * the point (cx, cz), on the ground that `groundAt` gives.
   */
  show(p: readonly number[], heightM: number, cx: number, cz: number, groundAt: (x: number, z: number) => number) {
    const n = Math.min(p.length / 2, MAX_CORNERS);
    const geometry = this.lines.geometry;
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    const alpha = geometry.getAttribute('color') as THREE.BufferAttribute;
    let v = 0;
    const put = (x: number, y: number, z: number, a: number) => {
      pos.setXYZ(v, x, y, z);
      alpha.setXYZW(v, 1, 1, 1, a);
      v++;
    };
    // the grid: lines along x, then along z, each in pieces that follow the ground, fainter further out
    const fade = (x: number, z: number) => GRID_OPACITY * Math.max(0, 1 - Math.hypot(x - cx, z - cz) / GRID_REACH_M);
    for (let way = 0; way < 2; way++) {
      for (let i = 0; i < GRID_LINES; i++) {
        const across = -GRID_REACH_M + i * GRID_STEP_M;
        const end = (along: number) => {
          const x = cx + (way === 0 ? along : across);
          const z = cz + (way === 0 ? across : along);
          put(x, groundAt(x, z) + LIFT_M, z, fade(x, z));
        };
        for (let j = 0; j < GRID_PIECES; j++) {
          end(-GRID_REACH_M + j * GRID_PIECE_M);
          end(-GRID_REACH_M + (j + 1) * GRID_PIECE_M);
        }
      }
    }
    // the outline: the foot and the top of each wall, and an upright at each corner
    for (let i = 0; i < n; i++) {
      const [ax, az] = [p[i * 2], p[i * 2 + 1]];
      const [bx, bz] = [p[((i + 1) % n) * 2], p[((i + 1) % n) * 2 + 1]];
      const [ay, by] = [groundAt(ax, az) + LIFT_M, groundAt(bx, bz) + LIFT_M];
      put(ax, ay, az, OUTLINE_OPACITY);
      put(bx, by, bz, OUTLINE_OPACITY);
      put(ax, ay + heightM, az, OUTLINE_OPACITY);
      put(bx, by + heightM, bz, OUTLINE_OPACITY);
      put(ax, ay, az, OUTLINE_OPACITY);
      put(ax, ay + heightM, az, OUTLINE_OPACITY);
    }
    pos.needsUpdate = true;
    alpha.needsUpdate = true;
    geometry.setDrawRange(0, v);
    this.lines.visible = true;
  }

  hide() {
    this.lines.visible = false;
  }
}
