import * as THREE from 'three';
import type { Heightfield } from '#world/heightfield';
import { COVER_COLOUR, type GroundStrip } from '#world/tallasen-markings';
import { col } from '#world/three-legacy';

/** pieces no longer or wider than this follow the terrain's slopes (m) */
const PIECE_M = 2.5;

/**
 * Tallåsen's ground or its markings as one vertex-coloured mesh, each strip draped `liftM` over the ground and its
 * corners mitred. It takes the terrain's own normals, not its triangles', so under the cel-shaded bands its edges shade
 * like the grass around them. Adds nothing to a scene. `order` is what lies on what: a higher one is drawn over a
 * lower one.
 */
export function groundStripMesh(
  strips: readonly GroundStrip[],
  ground: Pick<Heightfield, 'heightAt' | 'normalAt'>,
  { liftM, order }: { liftM: number; order: number },
) {
  const up = { x: 0, y: 1, z: 0 },
    positions: number[] = [],
    colors: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  for (const strip of strips) {
    const { r, g, b } = col(COVER_COLOUR[strip.cover]),
      line = inPieces(strip),
      n = line.length,
      cols = Math.ceil(strip.widthM / PIECE_M) + 1,
      base = positions.length / 3;
    line.forEach(([x, z], k) => {
      const before = strip.closed ? line[(k - 1 + n) % n] : line[k - 1],
        after = strip.closed ? line[(k + 1) % n] : line[k + 1],
        a = before ? across(before, [x, z]) : across([x, z], after),
        c = after ? across([x, z], after) : a,
        mitre = 1 + a[0] * c[0] + a[1] * c[1];
      for (let j = 0; j < cols; j++) {
        const o = strip.widthM * (j / (cols - 1) - 0.5),
          px = x + (o * (a[0] + c[0])) / mitre,
          pz = z + (o * (a[1] + c[1])) / mitre;
        positions.push(px, ground.heightAt(px, pz) + liftM, pz);
        ground.normalAt(px, pz, up);
        normals.push(up.x, up.y, up.z);
        colors.push(r, g, b);
      }
    });
    for (let k = 0; k < (strip.closed ? n : n - 1); k++)
      for (let j = 0; j < cols - 1; j++) {
        const p = base + cols * k + j,
          q = base + cols * ((k + 1) % n) + j;
        indices.push(p, q, p + 1, p + 1, q, q + 1);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -order,
      polygonOffsetUnits: -2 * order,
    }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

/** the unit vector across the way from one point to the next, to its left seen from above */
function across([ax, az]: readonly number[], [bx, bz]: readonly number[]) {
  const len = Math.hypot(bx - ax, bz - az);
  return [(bz - az) / len, (ax - bx) / len];
}

/** A strip's points, with more between them where they are further apart than PIECE_M. */
function inPieces({ p, closed }: GroundStrip) {
  const points: number[][] = [];
  for (let i = 0; i < p.length; i += 2) {
    points.push([p[i], p[i + 1]]);
    if (!closed && i + 2 >= p.length) break;
    const j = (i + 2) % p.length,
      dx = p[j] - p[i],
      dz = p[j + 1] - p[i + 1],
      n = Math.ceil(Math.hypot(dx, dz) / PIECE_M);
    for (let k = 1; k < n; k++) points.push([p[i] + (dx * k) / n, p[i + 1] + (dz * k) / n]);
  }
  return points;
}
