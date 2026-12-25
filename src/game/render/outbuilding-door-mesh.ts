// Draws the doors of garages, sheds, barns and industrial buildings (world/outbuilding-doors.ts) into the houses' shell
// mesh (#1341). The toon style inks every quad's open edges, which is all that marks a door's panels and leaves.
import type * as THREE from 'three';
import type { EmitVertex } from '#world/mesh/building-shells';
import { OUTBUILDING_FRAME_M, type OutbuildingDoor, OutbuildingDoorKind } from '#world/outbuilding-doors';
import { col } from '#world/three-legacy';
import { type Corner, face } from './shell-face';

/**
 * how far the frame and the leaves stand out from the wall (m): past the plinth, since these doors open from the ground,
 * and far enough that the plain WebGLRenderer's ink lines, pulled towards the camera, show the wall's foot through the
 * frame and a barn's middle gap only from some 60 m away
 */
const FRAME_OUT_M = 0.14,
  LEAF_OUT_M = 0.16,
  /** a plank or a pane on a leaf stands this much further out (m) */
  ON_LEAF_M = 0.02;
/** a door's foot sinks this far under the lowest ground along it (m) */
const FOOT_SINK_M = 0.05;
const GARAGE_PANELS = 4,
  LOADING_PANELS = 5,
  PANEL_GAP_M = 0.04;
/** a barn door's diagonal plank: how wide it is, and how far it keeps from the leaf's edges (m) */
const BRACE_W_M = 0.16,
  BRACE_IN_M = 0.12;
/** the foot of a loading door's frame is painted yellow this far up (m) */
const YELLOW_FOOT_M = 0.9;
/** one shed in ten is the old utedass, with a heart cut out of its door this wide (m), its middle this far up the door */
const HEART_SHARE = 0.1,
  HEART_W_M = 0.25,
  HEART_UP = 0.76;
/** a shed's door is its wall's colour, this much darker */
const SHED_SHADE = 0.8;

const FRAME = col('#f1efe8'),
  GLASS = col('#304d61'),
  GARAGE = ['#e4e1d8', '#5e5148', '#4f5e4e'].map(h => col(h)),
  FALU = col('#8e3424'),
  TAR = col('#3a322b'),
  LOADING = ['#7f8c7c', '#8b8f91'].map(h => col(h)),
  PERSONNEL = col('#3c4a5a'),
  YELLOW = col('#d9b628'),
  HOLE = col('#1c1a18');

/** Whether a wall's colour is a falu red, on which a red door wouldn't show. */
const isRed = (c: THREE.Color) => c.r > 3 * c.g;

/**
 * Draws one door. `wall` is its building's wall colour, `roll` (0 to 1) the building's doorRoll, which picks the colour
 * all its doors of a kind share, and `groundAt` the ground's height (m).
 */
export function drawOutbuildingDoor(
  emit: EmitVertex,
  door: OutbuildingDoor,
  wall: THREE.Color,
  roll: number,
  groundAt: (x: number, z: number) => number,
) {
  const { kind, x, z, ux, uz, nx, nz, widthM, heightM } = door,
    half = widthM / 2,
    edge = half + OUTBUILDING_FRAME_M,
    ends = [-edge, edge].map(s => groundAt(x + ux * s + nx * LEAF_OUT_M, z + uz * s + nz * LEAF_OUT_M)),
    foot = Math.min(...ends) - FOOT_SINK_M,
    ground = Math.max(...ends),
    top = ground + heightM,
    // stirred, as the front doors' is: the roll itself sets a loading door's width, which the colour shouldn't give away
    pick = (choices: readonly THREE.Color[]) => choices[Math.floor(roll * 997) % choices.length],
    OUT: Corner = [nx, 0, nz],
    at = (s: number, k: number, y: number): Corner => [x + ux * s + nx * k, y, z + uz * s + nz * k],
    // an upright rectangle from s0 to s1 along the wall and y0 to y1 up, k out from it
    panel = (c: THREE.Color, s0: number, s1: number, y0: number, y1: number, k = LEAF_OUT_M) =>
      face(emit, c, OUT, at(s0, k, y0), at(s1, k, y0), at(s1, k, y1), at(s0, k, y1)),
    // the side of something on a leaf along its edge from (s0, y0) to (s1, y1), k out, back to the leaf; facing down
    // (`up` -1) under a lower edge, which the ink would otherwise take for a foot in the ground and leave out
    // (ink-edges.ts), or up over an upper edge, so that edge is a crease too and its line as wide in the ink pass
    rim = (c: THREE.Color, s0: number, y0: number, s1: number, y1: number, k: number, up: 1 | -1) => {
      const along = -up * Math.sign(s1 - s0) * (y1 - y0); // along the wall, of the normal that points off the edge
      face(
        emit,
        c,
        [ux * along, up * Math.abs(s1 - s0), uz * along],
        at(s0, k, y0),
        at(s1, k, y1),
        at(s1, LEAF_OUT_M, y1),
        at(s0, LEAF_OUT_M, y0),
      );
    };

  // the frame, with its sides and top back to the wall
  const headY = top + OUTBUILDING_FRAME_M;
  panel(FRAME, -edge, edge, foot, headY, FRAME_OUT_M);
  for (const s of [-edge, edge])
    face(
      emit,
      FRAME,
      [ux * s, 0, uz * s],
      at(s, 0, foot),
      at(s, FRAME_OUT_M, foot),
      at(s, FRAME_OUT_M, headY),
      at(s, 0, headY),
    );
  face(
    emit,
    FRAME,
    [0, 1, 0],
    at(-edge, 0, headY),
    at(edge, 0, headY),
    at(edge, FRAME_OUT_M, headY),
    at(-edge, FRAME_OUT_M, headY),
  );

  // `n` equal panels, one over the other, the lowest down to the foot; the top one in its own colour
  const panels = (n: number, c: THREE.Color, topColour = c) => {
    for (let i = 0; i < n; i++)
      panel(
        i === n - 1 ? topColour : c,
        -half,
        half,
        i ? ground + (heightM * i) / n + PANEL_GAP_M / 2 : foot,
        ground + (heightM * (i + 1)) / n - (i < n - 1 ? PANEL_GAP_M / 2 : 0),
      );
  };
  if (kind === OutbuildingDoorKind.GARAGE) panels(GARAGE_PANELS, pick(GARAGE), GLASS);
  else if (kind === OutbuildingDoorKind.LOADING) {
    panels(LOADING_PANELS, pick(LOADING));
    for (const s of [-1, 1]) panel(YELLOW, s * half, s * edge, foot, ground + YELLOW_FOOT_M);
  } else if (kind === OutbuildingDoorKind.PERSONNEL) panel(PERSONNEL, -half, half, foot, top);
  else if (kind === OutbuildingDoorKind.BARN) {
    const leaf = isRed(wall) ? TAR : FALU,
      gap = PANEL_GAP_M / 2;
    for (const s of [-1, 1]) {
      panel(leaf, s * gap, s * half, foot, top);
      // a white plank across each leaf, from low by the middle to high at the hinges: a V over the two
      const s0 = s * (gap + BRACE_IN_M),
        s1 = s * (half - BRACE_IN_M),
        y0 = ground + BRACE_IN_M,
        y1 = top - BRACE_IN_M,
        lift = BRACE_W_M / Math.cos(Math.atan2(y1 - y0, Math.abs(s1 - s0))), // its width, measured straight up
        k = LEAF_OUT_M + ON_LEAF_M;
      face(emit, FRAME, OUT, at(s0, k, y0), at(s1, k, y1 - lift), at(s1, k, y1), at(s0, k, y0 + lift));
      rim(FRAME, s0, y0, s1, y1 - lift, k, -1);
      rim(FRAME, s0, y0 + lift, s1, y1, k, 1);
    }
  } else {
    panel(wall.clone().multiplyScalar(SHED_SHADE), -half, half, foot, top);
    // from the building's roll, not its place, so a shed keeps its heart when the builder moves it; stirred, as `pick` is,
    // since the roll itself also sets where the door goes along the wall
    if ((roll * 7919) % 1 < HEART_SHARE) {
      const y = ground + heightM * HEART_UP,
        r = HEART_W_M / 2,
        k = LEAF_OUT_M + ON_LEAF_M;
      for (const s of [-1, 1]) {
        face(
          emit,
          HOLE,
          OUT,
          at(0, k, y - r),
          at(s * r, k, y + r * 0.3),
          at(s * r * 0.55, k, y + r),
          at(0, k, y + r * 0.5),
        );
        rim(HOLE, 0, y - r, s * r, y + r * 0.3, k, -1);
      }
    }
  }
}
