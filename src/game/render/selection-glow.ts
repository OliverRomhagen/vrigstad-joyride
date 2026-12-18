// What build mode has picked, shown as a soft band of light round its walls that fades upward, and a short glow on the
// ground beside them (#779). One mesh and one material for the whole time the game runs: a pick, or a drag step, writes
// the new outline into the same buffers, so the GPU buffers aren't made or freed per step. The houses are merged into chunk meshes,
// so the picked house's own material can't light up; this stands just outside its walls instead.
import * as THREE from 'three';
import { signedPolygonArea } from '#world/polygon';
import { col } from '#world/three-legacy';

const GLOW_COLOUR = 0xffd34d; // the builder's gold
const BAND_OPACITY = 0.5; // at the band's foot; it fades to nothing at its top. 0.3 was lost against a red house
const SKIRT_ALPHA = 0.35 / BAND_OPACITY; // the ground glow starts a little fainter than the band, at 0.35 opacity
const OUT_M = 0.35; // how far out from the walls the band stands, so it never fights the walls for the same pixels
const SKIRT_M = 1.5; // how far the ground glow reaches out from the band
const LIFT_M = 0.05; // above the ground, so the ground doesn't cover the glow
const BAND_SHARE = 0.8; // of the wall height, up to BAND_WALL_MAX_M: the band fades out below the eaves
const BAND_WALL_MAX_M = 6; // a tall house's band stops growing here, so it stays a glow and not a second wall
const MITRE_MIN = 0.5; // a sharp corner pushes its point out at most twice OUT_M
const VERTS_PER_EDGE = 12; // two quads, the band and the skirt, of two triangles each
const START_EDGES = 64; // grows when a footprint has more

export class SelectionGlow {
  private readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private edges = START_EDGES;

  constructor(scene: THREE.Scene) {
    const material = new THREE.MeshBasicMaterial({
      color: col(GLOW_COLOUR),
      opacity: BAND_OPACITY,
      transparent: true,
      vertexColors: true, // rgb white; the fourth number is the fade
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -4,
    });
    material.toneMapped = false; // the gold as written, not dulled towards mustard
    material.forceSinglePass = true; // one pass for both faces, not back faces then front
    this.mesh = new THREE.Mesh(this.buffers(START_EDGES), material);
    this.mesh.renderOrder = 10;
    this.mesh.frustumCulled = false; // the buffers change under it, and it's one small mesh
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /**
   * Glows round the footprint `p` (x, z pairs, either way round) of something `heightM` tall, standing on the ground
   * that `groundAt` gives.
   */
  show(p: readonly number[], heightM: number, groundAt: (x: number, z: number) => number) {
    const n = p.length / 2;
    if (n < 3) return this.hide();
    if (n > this.edges) {
      this.mesh.geometry.dispose();
      this.edges = n * 2;
      this.mesh.geometry = this.buffers(this.edges);
    }
    const geometry = this.mesh.geometry;
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    const fade = geometry.getAttribute('color') as THREE.BufferAttribute;
    const out = Math.sign(signedPolygonArea(p as number[])) || 1; // turns an edge's left normal outward
    const band = Math.min(heightM, BAND_WALL_MAX_M) * BAND_SHARE;
    // each corner's outward direction: the mean of its two edges' normals, longer at a corner so both walls keep OUT_M
    const corner = (i: number) => {
      const [ax, az, bx, bz, cx, cz] = [
        p[((i + n - 1) % n) * 2],
        p[((i + n - 1) % n) * 2 + 1],
        p[i * 2],
        p[i * 2 + 1],
        p[((i + 1) % n) * 2],
        p[((i + 1) % n) * 2 + 1],
      ];
      const l1 = Math.hypot(bx - ax, bz - az) || 1;
      const l2 = Math.hypot(cx - bx, cz - bz) || 1;
      const n1x = (out * (bz - az)) / l1;
      const n1z = (-out * (bx - ax)) / l1;
      const mx = n1x + (out * (cz - bz)) / l2;
      const mz = n1z + (-out * (cx - bx)) / l2;
      const ml = Math.hypot(mx, mz) || 1;
      const s = 1 / Math.max(MITRE_MIN, (mx * n1x + mz * n1z) / ml);
      return { x: bx, z: bz, nx: (mx / ml) * s, nz: (mz / ml) * s };
    };
    let v = 0;
    const put = (x: number, y: number, z: number, alpha: number) => {
      pos.setXYZ(v, x, y, z);
      fade.setXYZW(v, 1, 1, 1, alpha);
      v++;
    };
    const quad = (a: number[], b: number[], c: number[], d: number[]) => {
      for (const q of [a, b, c, a, c, d]) put(q[0], q[1], q[2], q[3]);
    };
    let from = corner(0);
    for (let i = 0; i < n; i++) {
      const to = corner((i + 1) % n);
      const foot = (k: typeof from) => {
        const x = k.x + k.nx * OUT_M;
        const z = k.z + k.nz * OUT_M;
        return [x, groundAt(x, z) + LIFT_M, z];
      };
      const rim = (k: typeof from) => {
        const x = k.x + k.nx * (OUT_M + SKIRT_M);
        const z = k.z + k.nz * (OUT_M + SKIRT_M);
        return [x, groundAt(x, z) + LIFT_M, z, 0];
      };
      const [f1, f2] = [foot(from), foot(to)];
      quad([...f1, 1], [...f2, 1], [f2[0], f2[1] + band, f2[2], 0], [f1[0], f1[1] + band, f1[2], 0]);
      quad([...f1, SKIRT_ALPHA], [...f2, SKIRT_ALPHA], rim(to), rim(from));
      from = to;
    }
    pos.needsUpdate = true;
    fade.needsUpdate = true;
    geometry.setDrawRange(0, n * VERTS_PER_EDGE);
    this.mesh.visible = true;
  }

  hide() {
    this.mesh.visible = false;
  }

  private buffers(edges: number) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges * VERTS_PER_EDGE * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(edges * VERTS_PER_EDGE * 4), 4));
    geometry.setDrawRange(0, 0);
    return geometry;
  }
}
