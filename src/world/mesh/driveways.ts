import '#world/three-legacy';
import * as THREE from 'three';
import { Surface } from '#world/data';
import { DrivewaySource, type Plot } from '#world/plots';
import { hash01, hashInts } from '#world/random';
import { STREETSCAPE_COLOURS } from './sidewalk-mesh';

/** a driveway's surface floats this far above the ground (m), with a polygon offset as well, so the ground can't show through */
const LIFT_M = 0.03;
/** its surface follows the ground with a cross-section every this many metres */
const STEP_M = 1;
/**
 * where it crosses another road or path, whose raised ribbon a strip that coarse would cut through, it follows the ground
 * with a cross-section every FINE_STEP_M, each in FINE_COLUMNS pieces across
 */
const FINE_STEP_M = 0.25;
const FINE_COLUMNS = 8;
/**
 * a gravel track is one narrow lane, nearly solid down its middle and worn away towards its edges into the grass: a
 * cross-section every TRACK_STEP_M (FINE_STEP_M where it crosses another road), in TRACK_COLUMNS pieces across, nearly
 * solid within TRACK_SOLID share of its half width
 */
const TRACK_STEP_M = 0.5;
const TRACK_COLUMNS = 8;
const TRACK_SOLID = 0.4;
/** each vertex of a track is up to this share more or less solid, so its edges wear unevenly */
const TRACK_WEAR = 0.35;
/**
 * the tracks draw first among what is see-through, after the sky (-1, sky.ts), so the skid marks and tyre smoke that
 * lie on one draw over it rather than under it
 */
const TRACK_RENDER_ORDER = -0.5;
/** each driveway's shade varies by up to this share either way */
const SHADE_JITTER = 0.05;
/** side of a batching chunk (m), as the boundaries' */
const CHUNK_M = 250;
/** a bend widens the strip by at most 1 / this (cos of half the turn), so a hairpin doesn't throw its corners far out */
const MIN_BEND_COS = 0.5;

export interface DrivewaySurfacesOptions {
  /** the ground under (x, z), the same people stand on */
  groundAt(x: number, z: number): number;
  /** what each plot's driveway is laid with (drivewaySurface in plot-boundaries.ts) */
  surfaceOf(plot: Plot): typeof Surface.ASPHALT | typeof Surface.GRAVEL;
  /**
   * how far along each plot's driveway its paving starts (m): where its street's own strips end, which run on across
   * it (streetsideBackM in streetscape.ts, or sooner where the page finds they stop short)
   */
  pavingStartM(plot: Plot): number;
  /** whether each plot's driveway crosses another road or path than its street, as a back house's may (fine there) */
  crossesRoad?(plot: Plot): boolean;
}

/**
 * The plots' driveways laid on the ground, asphalt or gravel, from where their street's own strips end (past the
 * sidewalk, which runs on across it, or the curb and verge without one) to its end: one vertex-coloured mesh per
 * CHUNK_M chunk, which takes shadows, and one see-through mesh for the chunk's gravel tracks. Adds nothing to a scene;
 * dispose() frees their geometries and both materials.
 */
export class DrivewaySurfaces {
  readonly meshes: THREE.Mesh[] = [];
  readonly material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  /** the tracks', which wear away to see-through at their edges */
  readonly trackMaterial = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  readonly triangles: number;

  constructor(
    plots: readonly Plot[],
    { groundAt, surfaceOf, pavingStartM, crossesRoad = () => false }: DrivewaySurfacesOptions,
  ) {
    const chunks = new Map<string, { position: number[]; color: number[] }>();
    // the tracks', their colours with alpha
    const trackChunks = new Map<string, { position: number[]; color: number[] }>();
    const c = new THREE.Color();
    let triangles = 0;
    for (const plot of plots) {
      const d = plot.driveway;
      if (!d || d.source === DrivewaySource.MAPPED) continue; // a mapped one is drawn by its road's ribbon, with its own surface
      c.set(
        surfaceOf(plot) === Surface.ASPHALT ? STREETSCAPE_COLOURS.asphalt : STREETSCAPE_COLOURS.gravel,
      ).convertSRGBToLinear();
      c.multiplyScalar(1 + (hash01(plot.key, 'driveway-shade') * 2 - 1) * SHADE_JITTER);
      // the centre line from where it leaves the street's own strips, a point every STEP_M, with its direction at each
      const line: number[] = []; // x, z
      // a piece's start is the piece before's end: once is enough, or the strip gets a flat triangle
      const add = (x: number, z: number) => {
        if (line.length && line[line.length - 2] === x && line[line.length - 1] === z) return;
        line.push(x, z);
      };
      const startM = pavingStartM(plot);
      const fine = crossesRoad(plot);
      const stepM = fine ? FINE_STEP_M : d.isTrack ? TRACK_STEP_M : STEP_M;
      const columns = d.isTrack ? TRACK_COLUMNS : fine ? FINE_COLUMNS : 1;
      let along = 0; // along the driveway to the start of this piece (m)
      for (let i = 2; i < d.p.length; i += 2) {
        const [ax, az, bx, bz] = [d.p[i - 2], d.p[i - 1], d.p[i], d.p[i + 1]];
        const length = Math.hypot(bx - ax, bz - az) || 1;
        for (let m = Math.max(0, startM - along); m < length; m += stepM)
          // none within half a step of the piece's end, which comes next: a sliver beside a bend tilts its cross-section
          if (!line.length || length - m >= stepM / 2)
            add(ax + ((bx - ax) * m) / length, az + ((bz - az) * m) / length);
        if (along + length > startM) add(bx, bz);
        along += length;
      }
      if (line.length < 4) continue;
      const key = `${Math.floor(line[0] / CHUNK_M)},${Math.floor(line[1] / CHUNK_M)}`;
      const into = d.isTrack ? trackChunks : chunks;
      const chunk = into.get(key) ?? { position: [], color: [] };
      into.set(key, chunk);
      // how solid a track is at column `col` of cross-section k: nearly solid down its middle, fading unevenly to its
      // edges
      const seed = Math.floor(hash01(plot.key, 'track') * 2 ** 31);
      const alphaAt = (k: number, col: number) => {
        const out = Math.abs(col / columns - 0.5) * 2; // 0 at its centre, 1 at its edges
        const solid = Math.min(1, Math.max(0, (1 - out) / (1 - TRACK_SOLID)));
        const wear = 1 + (hashInts(seed + k, col) * 2 - 1) * TRACK_WEAR;
        return out >= 1 ? 0 : Math.min(1, solid * wear);
      };
      // a strip its width wide: a cross-section at each point, `columns` pieces across its direction there, from the
      // points either side, so a bend's cross-section lies on its bisector and the strip doesn't fold over itself inside
      const count = line.length / 2;
      const corners = (k: number) => {
        const [x, z] = [line[k * 2], line[k * 2 + 1]];
        const [i, j] = [Math.max(0, k - 1), Math.min(count - 1, k + 1)];
        const length = Math.hypot(line[j * 2] - line[i * 2], line[j * 2 + 1] - line[i * 2 + 1]) || 1;
        const [tx, tz] = [(line[j * 2] - line[i * 2]) / length, (line[j * 2 + 1] - line[i * 2 + 1]) / length];
        // at a bend the cross-section lies on the bisector: widen it by 1 / cos(half the turn) to keep the width even
        const [px, pz] = [
          line[(k > 0 ? k : j) * 2] - line[(k > 0 ? k - 1 : k) * 2],
          line[(k > 0 ? k : j) * 2 + 1] - line[(k > 0 ? k - 1 : k) * 2 + 1],
        ];
        const half = d.widthM / 2 / Math.max((tx * px + tz * pz) / (Math.hypot(px, pz) || 1), MIN_BEND_COS);
        const [nx, nz] = [-tz * half, tx * half];
        // from its left edge to its right
        const across: number[][] = [];
        for (let col = 0; col <= columns; col++) {
          const [vx, vz] = [x - nx + (2 * nx * col) / columns, z - nz + (2 * nz * col) / columns];
          across.push([vx, groundAt(vx, vz) + LIFT_M, vz]);
        }
        return across;
      };
      let before = corners(0);
      for (let k = 1; k < count; k++) {
        const here = corners(k);
        for (let col = 0; col < columns; col++) {
          const [a, b, cc, dd] = [before[col], before[col + 1], here[col + 1], here[col]];
          // each corner's cross-section and column, for a track's alpha
          const at = [
            [k - 1, col],
            [k - 1, col + 1],
            [k, col + 1],
            [k - 1, col],
            [k, col + 1],
            [k, col],
          ];
          // left, right, then on: wound counter-clockwise seen from above, so its face is up
          for (const [i, v] of [a, b, cc, a, cc, dd].entries()) {
            chunk.position.push(...v);
            if (d.isTrack) chunk.color.push(c.r, c.g, c.b, alphaAt(at[i][0], at[i][1]));
            else chunk.color.push(c.r, c.g, c.b);
          }
          triangles += 2;
        }
        before = here;
      }
    }
    for (const [into, material, channels] of [
      [chunks, this.material, 3],
      [trackChunks, this.trackMaterial, 4],
    ] as const)
      for (const { position, color } of into.values()) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, channels));
        geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(geometry, material);
        mesh.receiveShadow = true;
        if (material === this.trackMaterial) mesh.renderOrder = TRACK_RENDER_ORDER;
        this.meshes.push(mesh);
      }
    this.triangles = triangles;
  }

  dispose() {
    for (const mesh of this.meshes) mesh.geometry.dispose();
    this.material.dispose();
    this.trackMaterial.dispose();
  }
}
