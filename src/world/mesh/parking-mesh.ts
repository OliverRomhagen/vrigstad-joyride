import '#world/three-legacy';
import * as THREE from 'three';
import { type ParkingArea, RoadClass, Surface, type WorldData } from '#world/data';
import type { Heightfield } from '#world/heightfield';
import { pointInPolygon } from '#world/polygon';
import { roadLiftM } from '#world/roads';
import {
  clip,
  cutToTerrain,
  type GridLike,
  Part,
  SKIRT_BELOW_M,
  SOURCES,
  type Soup,
  type StreetscapeLayout,
} from '#world/streetscape';
import { worldUv } from './road-ribbons';
import { batchByChunk, partColour, SOURCE_TINTS, STREETSCAPE_COLOURS, type StreetscapeColours } from './sidewalk-mesh';

export interface ParkingMeshOptions {
  /** a vertex-coloured material, FrontSide; it stays the caller's */
  surface: THREE.Material;
  /** the material for setts, vertex-coloured with a tile TILE_M wide; without one they wear `surface` */
  setts?: THREE.Material;
  /** the stall lines' paint; it stays the caller's */
  markings: THREE.Material;
  colours?: StreetscapeColours;
  debugSources?: boolean;
}

/**
 * Parking-area surfaces cut to the terrain, so they lie on the ground whatever their size, at the height of a service
 * road so aisles and driveways meet them flush; their holes kept; a skirt round every ring; and stall lines. One
 * surface and one markings mesh per populated chunk. Adds nothing to a scene; `dispose()` frees its geometries.
 */
export class ParkingMesh {
  readonly meshes: THREE.Mesh[] = [];
  /** the surface triangles, for tests and the map */
  readonly soup: Soup;

  constructor(
    layout: Pick<StreetscapeLayout, 'lots' | 'lotMarkings'>,
    data: Pick<WorldData, 'pa'>,
    heightfield: Pick<Heightfield, 'heightAt'> & GridLike,
    { surface, setts, markings, colours = STREETSCAPE_COLOURS, debugSources = false }: ParkingMeshOptions,
  ) {
    this.soup = parkingSurfaces(layout, data, heightfield);
    const s = this.soup;
    const linear = (srgb: number) => new THREE.Color(srgb).convertSRGBToLinear();
    const cache = new Map<string, THREE.Color>();
    const drawn = (s: Soup, material: THREE.Material) =>
      batchByChunk(s, material, (t, out) => {
        const key = s.part[t] + ':' + s.surface[t] + ':' + s.src[t];
        let c = cache.get(key);
        if (!c) {
          c = linear(debugSources ? SOURCE_TINTS[s.src[t]] : partColour(colours, Part.PARKING, s.surface[t]));
          if (s.part[t] === Part.SKIRT) c.multiplyScalar(0.8);
          cache.set(key, c);
        }
        out.copy(c);
      });
    const isSett = (t: number) => !!setts && !debugSources && s.surface[t] === Surface.SETTS;
    this.meshes.push(
      ...drawn(
        trianglesWhere(s, t => !isSett(t)),
        surface,
      ),
    );
    if (setts)
      for (const m of drawn(trianglesWhere(s, isSett), setts)) {
        const uv = worldUv(m.geometry.getAttribute('position').array, m.position.x, m.position.z);
        m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        this.meshes.push(m);
      }
    for (const m of batchByChunk(layout.lotMarkings, markings, null)) {
      m.renderOrder = 9;
      this.meshes.push(m);
    }
  }

  dispose() {
    for (const mesh of this.meshes) mesh.geometry.dispose();
  }
}

function trianglesWhere(s: Soup, keep: (t: number) => boolean): Soup {
  const of = <T>(list: readonly T[]) => list.filter((_, t) => keep(t));
  return {
    pos: s.pos.filter((_, i) => keep(Math.floor(i / 9))),
    part: of(s.part),
    src: of(s.src),
    surface: of(s.surface),
    tone: of(s.tone),
  };
}

/** An area's surface as flat triangles [x, z × 3, ...], its holes left out. */
function trianglesOf({ p, h = [] }: Pick<ParkingArea, 'p' | 'h'>) {
  const v2 = (ring: number[]) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < ring.length; i += 2) pts.push(new THREE.Vector2(ring[i], ring[i + 1]));
    return pts;
  };
  const contour = v2(p);
  const holes = h.map(v2);
  const all = [...contour, ...holes.flat()];
  return THREE.ShapeUtils.triangulateShape(contour, holes).flatMap(t => t.flatMap(i => [all[i].x, all[i].y]));
}

const triangle = (tris: readonly number[], t: number) => [0, 2, 4].map(k => [tris[t + k], tris[t + k + 1]]);

/** What is left of flat triangles once the ones of `cover` are taken out of them. */
function without(tris: readonly number[], cover: readonly number[]): number[] {
  let left: number[][][] = [];
  for (let t = 0; t < tris.length; t += 6) left.push(triangle(tris, t));
  for (let t = 0; t < cover.length; t += 6) {
    const c = triangle(cover, t);
    const turn = Math.sign((c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]));
    left = left.flatMap(poly => {
      const outside: number[][][] = [];
      let rest = poly;
      for (let i = 0; i < 3; i++) {
        const [p, q] = [c[i], c[(i + 1) % 3]];
        const [a, b] = [(p[1] - q[1]) * turn, (q[0] - p[0]) * turn]; // positive on the triangle's side
        const d = -a * p[0] - b * p[1];
        outside.push(clip(rest, -a, -b, -d));
        rest = clip(rest, a, b, d);
        if (rest.length < 3) return [poly]; // they don't meet: left whole
      }
      return outside.filter(o => o.length >= 3);
    });
  }
  return left.flatMap(o => o.slice(2).flatMap((r, k) => [o[0], o[k + 1], r].flat()));
}

/** The parking areas' surface and skirt triangles, wound outward. */
export function parkingSurfaces(
  layout: Pick<StreetscapeLayout, 'lots'>,
  data: Pick<WorldData, 'pa'>,
  heightfield: Pick<Heightfield, 'heightAt'> & GridLike,
): Soup {
  const out: Soup = { pos: [], part: [], src: [], surface: [], tone: [] };
  const lift = roadLiftM(RoadClass.SERVICE);
  for (const lot of layout.lots) {
    const a = data.pa![lot.ai];
    const sf = a.sf ?? Surface.UNKNOWN;
    const src = SOURCES.indexOf(lot.source);
    // what is laid on top of it, such as the paving at a shop's door, lies at the same height: they would flicker through each other
    let flat = trianglesOf(a);
    for (const over of layout.lots)
      if (over.ai > lot.ai && data.pa![over.ai].forecourt) flat = without(flat, trianglesOf(data.pa![over.ai]));
    const cut = cutToTerrain(flat, heightfield);
    for (let t = 0; t < cut.length; t += 6) {
      const v = [0, 2, 4].map(o => [
        cut[t + o],
        heightfield.heightAt(cut[t + o], cut[t + o + 1]) + lift,
        cut[t + o + 1],
      ]);
      // wind up: (b - a) × (c - a) has +y when the triangle runs counter-clockwise seen from above
      const cross = (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) - (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]);
      const [p, q, r] = cross < 0 ? [v[0], v[1], v[2]] : [v[0], v[2], v[1]];
      out.pos.push(...p, ...q, ...r);
      out.part.push(Part.PARKING);
      out.src.push(src);
      out.surface.push(sf);
      out.tone.push(0);
    }
    const onSurface = (x: number, z: number) =>
      pointInPolygon(a.p, x, z) && !(a.h ?? []).some(h => pointInPolygon(h, x, z));
    for (const ring of [a.p, ...(a.h ?? [])]) {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const pts = splitAtTerrain(ring[j], ring[j + 1], ring[i], ring[i + 1], heightfield);
        for (let k = 1; k < pts.length; k++) {
          const [ax, az] = pts[k - 1];
          const [bx, bz] = pts[k];
          const len = Math.hypot(bx - ax, bz - az);
          if (len < 1e-6) continue;
          let nx = (bz - az) / len;
          let nz = -(bx - ax) / len;
          // outward is away from the parking surface
          if (onSurface((ax + bx) / 2 + nx * 0.05, (az + bz) / 2 + nz * 0.05)) {
            nx = -nx;
            nz = -nz;
          }
          const top = (x: number, z: number) => [x, heightfield.heightAt(x, z) + lift, z];
          const bottom = (x: number, z: number) => [x, heightfield.heightAt(x, z) - SKIRT_BELOW_M, z];
          const quad = [top(ax, az), bottom(ax, az), bottom(bx, bz), top(bx, bz)];
          for (const [p, q, r] of [
            [quad[0], quad[1], quad[2]],
            [quad[0], quad[2], quad[3]],
          ]) {
            const ux = q[0] - p[0],
              uy = q[1] - p[1],
              uz = q[2] - p[2],
              wx = r[0] - p[0],
              wy = r[1] - p[1],
              wz = r[2] - p[2];
            const cx = uy * wz - uz * wy;
            const cz = ux * wy - uy * wx;
            const flip = cx * nx + cz * nz < 0;
            out.pos.push(...p, ...(flip ? r : q), ...(flip ? q : r));
            out.part.push(Part.SKIRT);
            out.src.push(src);
            out.surface.push(sf);
            out.tone.push(0);
          }
        }
      }
    }
  }
  return out;
}

/** The segment split wherever it crosses a terrain triangle's edge, so a skirt's top follows the cut surface exactly. */
export function splitAtTerrain(ax: number, az: number, bx: number, bz: number, grid: GridLike): [number, number][] {
  const x0 = grid.sampleCoordX(0);
  const z0 = grid.sampleCoordZ(0);
  const cell = grid.sampleCoordX(1) - x0;
  const ua = (ax - x0) / cell,
    va = (az - z0) / cell,
    ub = (bx - x0) / cell,
    vb = (bz - z0) / cell;
  const ts = new Set<number>([0, 1]);
  const cross = (fa: number, fb: number) => {
    for (let k = Math.ceil(Math.min(fa, fb)); k <= Math.floor(Math.max(fa, fb)); k++)
      if (fa !== fb) ts.add((k - fa) / (fb - fa));
  };
  cross(ua, ub);
  cross(va, vb);
  cross(ua + va, ub + vb);
  // and at the finer triangles of the cells a lake's cut refined
  const cells = [...ts].sort((p, q) => p - q);
  for (let k = 1; k < cells.length; k++) {
    const mid = (cells[k - 1] + cells[k]) / 2,
      // the nearest cell for a stretch on the grid's edge or past it, as cutToTerrain has it
      m =
        grid.cellDetail?.(
          Math.min(grid.nx - 2, Math.max(0, Math.floor(ua + (ub - ua) * mid))),
          Math.min(grid.nz - 2, Math.max(0, Math.floor(va + (vb - va) * mid))),
        ) ?? 0;
    if (m > 1)
      for (const [a, b] of [
        [ua, ub],
        [va, vb],
        [ua + va, ub + vb],
      ])
        cross(a * m, b * m);
  }
  return [...ts]
    .filter(t => t >= 0 && t <= 1)
    .sort((p, q) => p - q)
    .map(t => [ax + (bx - ax) * t, az + (bz - az) * t]);
}
