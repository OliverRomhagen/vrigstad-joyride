import * as THREE from 'three';
import { INK_EDGE_ATTRIBUTE } from './ink-flag';

// Which edges of a mesh get ink in the toon style (#206): three's EdgesGeometry's, the creases sharper than an angle and
// the edges only one triangle has. Found once, and then drawn two ways: as lines on the mesh (inkEdges, for the plain
// WebGLRenderer) or baked into the mesh itself for the ink pass over the screen (bakeInkEdges, ink-pass.ts), so both
// draw the same lines.
// On a mesh built with no floor, less the open edges that lie under their face: EdgesGeometry draws every edge only one
// triangle has, and the house shells, plinths and corner boards have no floor, so it drew their feet: lines at the
// lowest ground under a house, buried on a slope, which the lines' pull towards the camera then showed through the grass
// (#413). An open edge with its face above it is a foot; the rest, like a roof's or a ledge's, stays.

const PRECISION = 1e4; // positions closer than 0.1 mm are one corner, as EdgesGeometry rounds them
const ABOVE_M = 1e-3; // a face's third corner this much higher than both ends of an open edge makes that edge a foot

const _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _c = new THREE.Vector3(),
  _n = new THREE.Vector3();
const key = (v: THREE.Vector3) =>
  `${Math.round(v.x * PRECISION)},${Math.round(v.y * PRECISION)},${Math.round(v.z * PRECISION)}`;

// an edge seen once so far: on which triangle (its first corner, in draw order) and which of its edges, its face's
// normal, and the heights a foot is judged by
type OpenEdge = { t: number; j: number; nx: number; ny: number; nz: number; topY: number; apexY: number };

export interface InkEdgeOptions {
  /**
   * The mesh stands in the ground with no floor (the house shells, INK_NO_FEET_FLAG): its open edges under their face
   * get no ink, and two triangles wound against each other (a DoubleSide mesh allows it) still share an edge. On any
   * other mesh, "above" is only the geometry's own y, and an open edge under its face may be in plain sight, as a car's
   * window seals are, so those get exactly EdgesGeometry's edges.
   */
  noFeet?: boolean;
}

/**
 * Calls `found` once for each edge that gets ink: the triangle it's on (the draw-order index of its first corner, a
 * multiple of 3) and which of its edges, `j` (from corner j to corner j + 1), and the same for the triangle on its other
 * side, or -1 for an open edge. A crease sharper than `creaseDeg` or an open edge, matched as EdgesGeometry matches
 * them: corners rounded to 0.1 mm, triangles with no area skipped.
 */
function forEachInkEdge(
  geometry: THREE.BufferGeometry,
  creaseDeg: number,
  { noFeet = false }: InkEdgeOptions,
  found: (t: number, j: number, otherT: number, otherJ: number) => void,
) {
  const pos = geometry.getAttribute('position'),
    index = geometry.getIndex(),
    count = index ? index.count : pos.count,
    cosCrease = Math.cos(THREE.MathUtils.DEG2RAD * creaseDeg),
    // null: an edge two triangles have shared, kept as EdgesGeometry keeps it, so a third the same way round is skipped
    open = new Map<string, OpenEdge | null>();
  const corner = (i: number) => (index ? index.getX(i) : i);
  const keys = ['', '', ''],
    ys = [0, 0, 0];
  for (let t = 0; t + 2 < count; t += 3) {
    _a.fromBufferAttribute(pos, corner(t));
    _b.fromBufferAttribute(pos, corner(t + 1));
    _c.fromBufferAttribute(pos, corner(t + 2));
    keys[0] = key(_a);
    keys[1] = key(_b);
    keys[2] = key(_c);
    if (keys[0] === keys[1] || keys[1] === keys[2] || keys[2] === keys[0]) continue; // no area, no normal
    ys[0] = _a.y;
    ys[1] = _b.y;
    ys[2] = _c.y;
    THREE.Triangle.getNormal(_a, _b, _c, _n);
    for (let j = 0; j < 3; j++) {
      const next = (j + 1) % 3,
        forward = `${keys[j]}_${keys[next]}`,
        backward = `${keys[next]}_${keys[j]}`;
      const reversed = open.get(backward);
      // with no floor, the same way round too, wound against each other: then one normal is flipped
      const other = reversed || (noFeet ? open.get(forward) : null),
        side = reversed ? 1 : -1;
      if (other) {
        if (side * (other.nx * _n.x + other.ny * _n.y + other.nz * _n.z) <= cosCrease) found(other.t, other.j, t, j);
        if (noFeet) {
          open.delete(backward);
          open.delete(forward);
        } else open.set(backward, null);
      } else if (!open.has(forward))
        open.set(forward, {
          t,
          j,
          nx: _n.x,
          ny: _n.y,
          nz: _n.z,
          topY: Math.max(ys[j], ys[next]),
          apexY: ys[(j + 2) % 3],
        });
    }
  }
  for (const e of open.values()) if (e && (!noFeet || e.apexY <= e.topY + ABOVE_M)) found(e.t, e.j, -1, -1);
}

/** The ink edges (forEachInkEdge) as line segments, for LineSegments: EdgesGeometry's lines, less the feet with `noFeet`. */
export function inkEdges(
  geometry: THREE.BufferGeometry,
  creaseDeg: number,
  options: InkEdgeOptions = {},
): THREE.BufferGeometry {
  const pos = geometry.getAttribute('position'),
    index = geometry.getIndex(),
    out: number[] = [];
  const corner = (i: number) => (index ? index.getX(i) : i);
  forEachInkEdge(geometry, creaseDeg, options, (t, j) => {
    _a.fromBufferAttribute(pos, corner(t + j));
    _b.fromBufferAttribute(pos, corner(t + ((j + 1) % 3)));
    out.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z);
  });
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return lines;
}

export const FULL = 255; // 1 in a normalized 8-bit attribute
// the fourth byte holds a bit for each of the triangle's open edges (edge j's bit is 1 << j), times this: a step of
// 32 out of 255, so the pass reads the mask back exactly after the corners blend, though the GPU interpolates the byte
// as a float (0 to 7 · 32 = 224, under FULL)
export const OPEN_EDGE_STEP = 32;

/**
 * Bakes the ink edges into the geometry itself, for the ink pass (ink-pass.ts): an attribute, INK_EDGE_ATTRIBUTE, that
 * gives each corner of a triangle one of the unit vectors (1, 0, 0), (0, 1, 0) and (0, 0, 1). Drawn, they blend into the
 * point's barycentric coordinates, and each one is the point's share of the way from the edge opposite its corner, so
 * the least of them is how near the nearest ink edge is. An edge without ink is moved out of reach: its component is 1
 * at all three corners. The fourth byte, the same at all three corners, marks the triangle's open edges
 * (OPEN_EDGE_STEP): at a crease each of the two faces draws half the line, but an open edge has only the one face, so
 * the pass draws its half twice as wide. Each triangle needs its own three corners, so an indexed geometry is turned
 * into a non-indexed one. In place, so the meshes that share it and the code that frees it keep the same geometry;
 * once, as it then has the attribute. Returns whether it baked now.
 */
export function bakeInkEdges(geometry: THREE.BufferGeometry, creaseDeg: number, options: InkEdgeOptions = {}) {
  if (geometry.hasAttribute(INK_EDGE_ATTRIBUTE) || !canBakeInkEdges(geometry)) return false;
  const index = geometry.getIndex(),
    count = index ? index.count : geometry.getAttribute('position').count,
    // per triangle, a bit for each of its edges with ink, and for each of those only it has
    inkedEdgesByTriangle = new Uint8Array(Math.floor(count / 3)),
    openEdgesByTriangle = new Uint8Array(inkedEdgesByTriangle.length);
  forEachInkEdge(geometry, creaseDeg, options, (t, j, otherT, otherJ) => {
    inkedEdgesByTriangle[t / 3] |= 1 << j;
    if (otherT >= 0) inkedEdgesByTriangle[otherT / 3] |= 1 << otherJ;
    else openEdgesByTriangle[t / 3] |= 1 << j;
  });
  if (index) {
    // toNonIndexed keeps the corners in draw order, so the triangles, the groups and the draw range stay where they were
    const flat = geometry.toNonIndexed();
    const replaced = [geometry.index, ...Object.values(geometry.attributes)];
    geometry.setIndex(null);
    for (const name of Object.keys(flat.attributes)) geometry.setAttribute(name, flat.getAttribute(name));
    geometry.morphAttributes = flat.morphAttributes;
    // frees the GPU buffers of the index and attributes it replaced, if it was drawn already, and builds the new ones on
    // its next draw. Each attribute on its own: disposing the geometry would tell everything that listens for that (a
    // helper freed with it, such as sized-points.ts's sprite) that it's gone, while it's still drawn.
    // An interleaved attribute can't be freed this way: three r187 gives it no dispose, and the geometry's own dispose
    // later frees only what it holds then. The XC70s' normals are one (packed 10-bit, tools/compress-vehicles.mjs), so
    // their old buffers stay until they're garbage collected, once a model, as its clones share the geometry
    for (const attribute of replaced) if (attribute instanceof THREE.BufferAttribute) attribute.dispose();
  }
  const edge = new Uint8Array(count * 4); // four a corner, not three: an 8-bit vertex attribute comes in twos and fours
  for (let t = 0; t + 2 < count; t += 3) {
    const bits = inkedEdgesByTriangle[t / 3],
      open = openEdgesByTriangle[t / 3] * OPEN_EDGE_STEP;
    for (let k = 0; k < 3; k++) {
      const at = (t + k) * 4;
      edge[at + k] = FULL;
      edge[at + 3] = open;
      // edge j runs from corner j to corner j + 1, so the component that measures it is the opposite corner's
      for (let j = 0; j < 3; j++) if (!(bits & (1 << j))) edge[at + ((j + 2) % 3)] = FULL;
    }
  }
  geometry.setAttribute(INK_EDGE_ATTRIBUTE, new THREE.BufferAttribute(edge, 4, true));
  return true;
}

/**
 * Whether bakeInkEdges can turn this geometry non-indexed: not with morph targets, whose texture three keeps per
 * geometry for the old corners (Morph.js), nor with per-instance attributes, which toNonIndexed would spread over the
 * corners. Neither is inked today; such a geometry keeps only the silhouette's ink.
 */
function canBakeInkEdges(geometry: THREE.BufferGeometry) {
  if (Object.values(geometry.morphAttributes).some(list => list.length > 0)) return false;
  // per instance either on its own or through the buffer it's interleaved in
  return !Object.values(geometry.attributes).some(
    a =>
      (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute ||
      ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute &&
        (a as THREE.InterleavedBufferAttribute).data instanceof THREE.InstancedInterleavedBuffer),
  );
}
