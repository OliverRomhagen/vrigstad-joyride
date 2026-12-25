import type * as THREE from 'three';
import type { EmitVertex } from '#world/mesh/building-shells';

export type Corner = [x: number, y: number, z: number];

/**
 * A flat four-cornered face, in order round its edge, into the houses' shell mesh; wound to face `out`, whichever way
 * the outline runs, so its normal points out of the trim (the sun's shadow normalBias goes along it).
 */
export function face(emit: EmitVertex, k: THREE.Color, out: Corner, ...q: [Corner, Corner, Corner, Corner]) {
  const [p, r, t] = q,
    ax = r[0] - p[0],
    ay = r[1] - p[1],
    az = r[2] - p[2],
    bx = t[0] - p[0],
    by = t[1] - p[1],
    bz = t[2] - p[2],
    facing = (ay * bz - az * by) * out[0] + (az * bx - ax * bz) * out[1] + (ax * by - ay * bx) * out[2];
  for (const i of facing >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) emit(q[i][0], q[i][1], q[i][2], k);
}
