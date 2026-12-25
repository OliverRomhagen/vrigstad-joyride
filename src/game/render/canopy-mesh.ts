// Draws the canopy over a house's front door (world/building-doors.ts) into the houses' shell mesh: a porch roof on two
// posts, a small gabled roof or a flat slab on brackets (#1640, #1651).
import type * as THREE from 'three';
import {
  CANOPY_BASE_M,
  CANOPY_DEPTH_M,
  CANOPY_W_M,
  CanopyKind,
  type DoorCanopy,
  type FrontDoor,
} from '#world/building-doors';
import type { EmitVertex } from '#world/mesh/building-shells';
import { type Corner, face } from './shell-face';

/** a porch's posts are this thick, their middle this far out from the wall, and sink this far into the ground (m) */
const POST_W_M = 0.12,
  POST_OUT_M = 0.9,
  POST_SINK_M = 0.05;
/** a bracket runs this far down the wall and out under the canopy, and is this thick (m) */
const BRACKET_M = 0.5,
  BRACKET_W_M = 0.08;
/** a bracket starts this far out from the wall, so its wall end doesn't flicker in the wall's own plane (m) */
const BRACKET_WALL_GAP_M = 0.002;

export interface CanopyColours {
  roof: THREE.Color;
  /** its edges, its posts and a slab's brackets */
  trim: THREE.Color;
  wall: THREE.Color;
}

/** `sill` is the door's foot, the plinth's top (m), `wallOut` how far out the canopy starts, and `groundAt` the ground's height (m). */
export function drawCanopy(
  emit: EmitVertex,
  { kind, riseM }: DoorCanopy,
  { x, z, nx, nz }: FrontDoor,
  sill: number,
  wallOut: number,
  { roof, trim, wall }: CanopyColours,
  groundAt: (x: number, z: number) => number,
) {
  const ux = -nz, // along the wall
    uz = nx,
    at = (s: number, k: number, y: number): Corner => [x + ux * s + nx * k, y, z + uz * s + nz * k],
    // a direction from its share along the wall, up and out
    dir = (s: number, y: number, k: number): Corner => [ux * s + nx * k, y, uz * s + nz * k],
    half = CANOPY_W_M / 2,
    y0 = sill + CANOPY_BASE_M,
    y1 = y0 + riseM,
    k0 = wallOut,
    k1 = CANOPY_DEPTH_M,
    // a face between two points, from one height to another
    side = (c: THREE.Color, out: Corner, s0: number, a0: number, s1: number, a1: number, lo: number, hi: number) =>
      face(emit, c, out, at(s0, a0, lo), at(s1, a1, lo), at(s1, a1, hi), at(s0, a0, hi));

  face(emit, trim, [0, -1, 0], at(-half, k0, y0), at(half, k0, y0), at(half, k1, y0), at(-half, k1, y0));
  if (kind === CanopyKind.SLAB) {
    face(emit, roof, [0, 1, 0], at(-half, k0, y1), at(half, k0, y1), at(half, k1, y1), at(-half, k1, y1));
    side(trim, dir(0, 0, 1), -half, k1, half, k1, y0, y1);
    for (const s of [-1, 1]) side(trim, dir(s, 0, 0), s * half, k0, s * half, k1, y0, y1);
  } else {
    // the roof's two slopes meet at a ridge out from the wall, and a white gable closes its front
    for (const s of [-1, 1])
      face(
        emit,
        roof,
        dir(s * riseM, half, 0),
        at(s * half, k0, y0),
        at(0, k0, y1),
        at(0, k1, y1),
        at(s * half, k1, y0),
      );
    face(emit, trim, dir(0, 0, 1), at(-half, k1, y0), at(half, k1, y0), at(0, k1, y1), at(0, k1, y1));
  }

  if (kind === CanopyKind.PORCH) {
    // on the ground in front of the stoop. shortcut: nothing stops at them or at the stoop, make both solid together
    const r = POST_W_M / 2;
    for (const s of [-(half - r), half - r]) {
      const [px, , pz] = at(s, POST_OUT_M, 0),
        foot = groundAt(px, pz) - POST_SINK_M;
      for (const e of [-1, 1]) {
        side(trim, dir(0, 0, e), s - r, POST_OUT_M + e * r, s + r, POST_OUT_M + e * r, foot, y0);
        side(trim, dir(e, 0, 0), s + e * r, POST_OUT_M - r, s + e * r, POST_OUT_M + r, foot, y0);
      }
    }
    return;
  }
  // a strut at 45 degrees near each end, cut upright against the wall and flat under the canopy: its two sides, its
  // top, its underside and its wall end
  const c = kind === CanopyKind.SLAB ? trim : wall,
    r = BRACKET_W_M / 2,
    t = BRACKET_W_M * Math.SQRT2; // its thickness, measured straight up, and so straight out too
  for (const s of [-(half - r), half - r]) {
    const lowY = y0 - BRACKET_M,
      // `up` 0 is its underside, t its top, which reaches the canopy one thickness nearer the wall
      strut = (e: number, up: number): [Corner, Corner] => [
        at(s + e * r, BRACKET_WALL_GAP_M, lowY + up),
        at(s + e * r, BRACKET_M - up, y0),
      ];
    for (const e of [-1, 1]) {
      const [a, b] = strut(e, 0),
        [d, f] = strut(e, t);
      face(emit, c, dir(e, 0, 0), a, b, f, d);
    }
    for (const [up, out] of [
      [0, dir(0, -1, 1)],
      [t, dir(0, 1, -1)],
    ] as const) {
      const [a, b] = strut(-1, up),
        [d, f] = strut(1, up);
      face(emit, c, out, a, b, f, d);
    }
    // the wall end, against the wall: closed, its edges are creases and get ink, where open ones would read as feet
    // (ink-edges.ts). The flat end under the canopy needs none: its open edges are along its top
    face(emit, c, dir(0, 0, -1), strut(-1, 0)[0], strut(1, 0)[0], strut(1, t)[0], strut(-1, t)[0]);
  }
}
