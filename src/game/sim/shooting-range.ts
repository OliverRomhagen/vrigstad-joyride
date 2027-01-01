// The shooting range by Stockarydsvägen (#545): a firing line, a timbered pavilion at its end, seven
// lanes with a target each, from 20 to 150 m, and the backstop at the far end of the strip. Vrigstads skytteförening shot
// opposite Hoåsen, south of Stockarydsvägen, from 1949, and put up a timbered pavilion on its 300 m bank in 1960. The
// economic map of 1953 (sheet 6E Nässjö 1e, Svinseryd) draws it: a strip about 300 m long and 15 m wide cut through the
// forest from south-west to north-east, with a cart track from the road down to its south-west end. The firing line is
// there, where the track ends, shooting north-east up the rising ground, which crests before the road. A first step: the
// targets fall when a shot hits them and stand up again, and three of them move; the timed programs come later. Pure:
// no three.js, no DOM.
//
// Everything on the range is laid out in its own frame: metres across the lanes (+ to the left as you face them, the
// north-west) and down them from the firing line, turned into the world by rangeAt.
import type { Road, WorldData } from '#world/data';
import { hashInts } from '#world/random';
import type { PropSpec } from './physics-world';

/** the strip's two ends as the economic map of 1953 draws them, in world metres */
export const STRIP_SW = { x: 955, z: 475 },
  STRIP_NE = { x: 1178, z: 269 };
/** the strip's length from end to end (m): about 300, the club's range */
export const STRIP_M = Math.hypot(STRIP_NE.x - STRIP_SW.x, STRIP_NE.z - STRIP_SW.z);
/** down the lanes, from the firing line towards the backstop: north-east (a unit vector) */
export const DOWN = { x: (STRIP_NE.x - STRIP_SW.x) / STRIP_M, z: (STRIP_NE.z - STRIP_SW.z) / STRIP_M };
/** across the lanes, to the left as you face them: north-west (a unit vector). The old layout's east, where the lanes ran south */
export const ACROSS = { x: DOWN.z, z: -DOWN.x };
/** how far up the strip from its south-west end the firing line is: room for the pavilion and a camera behind you (m) */
const FIRING_LINE_IN_M = 12;
/** the middle of the firing line, in world metres */
export const RANGE_X = STRIP_SW.x + DOWN.x * FIRING_LINE_IN_M,
  RANGE_Z = STRIP_SW.z + DOWN.z * FIRING_LINE_IN_M;
/** the range's turn about the vertical, as three turns a model: its +z down the lanes, its +x across them (rad) */
export const RANGE_YAW = Math.atan2(DOWN.x, DOWN.z);
/** the heading that faces down the lanes, as the game measures one: 0 north, π/2 east (rad) */
export const RANGE_HEADING = Math.atan2(DOWN.x, -DOWN.z);
/** the heading that faces along the firing line, across the lanes (+ACROSS) (rad) */
export const ACROSS_HEADING = Math.atan2(ACROSS.x, -ACROSS.z);

/** The world point `acrossM` across the lanes and `downM` down them from the firing line's middle (m). */
export function rangeAt(acrossM: number, downM: number) {
  return { x: RANGE_X + ACROSS.x * acrossM + DOWN.x * downM, z: RANGE_Z + ACROSS.z * acrossM + DOWN.z * downM };
}
/** The world point (x, z) in the range's frame: how far across the lanes and down them from the firing line's middle (m). */
export function rangeLocal(x: number, z: number) {
  const dx = x - RANGE_X,
    dz = z - RANGE_Z;
  return { acrossM: dx * ACROSS.x + dz * ACROSS.z, downM: dx * DOWN.x + dz * DOWN.z };
}
/** `ground` in the range's frame: the ground's height `acrossM` across and `downM` down the lanes (m). */
export const groundOnRange = (ground: (x: number, z: number) => number) => (acrossM: number, downM: number) => {
  const p = rangeAt(acrossM, downM);
  return ground(p.x, p.z);
};
/** how far apart the lanes are (m) */
export const LANE_M = 4;
/** the painted firing line reaches this far each side of its middle: a metre past the outer lanes (m) */
export const FIRING_LINE_HALF_M = 13;
/**
 * each lane's target, right to left as you face the lanes (m from the firing line): a step further at each lane but the
 * last, from the near board by the pavilion out to the 150 m one in the second lane from the left, which stands in line
 * with the backstop's flagpole, so the red flag shows over the crest behind it. Out past the strip's crest, about
 * 165 m, a board would sink behind the rise, and past SIGHT_M (pickadoll.ts) a gun without a scope has nothing under its
 * crosshair to aim at, so 150 m is as far as every gun on the table can still be aimed. Of every order of these, at 4 m
 * apart, this one leaves the most room between a board and the boards in front of it, seen from any lane's spot on the
 * firing line, and keeps every board past the moose clear of it and its screens (MOVERS, MOOSE_SCREENS)
 */
export const TARGET_DISTANCES_M = [20, 70, 95, 115, 135, 150, 45] as const;

/**
 * A target: a board on a thin post. The post is its main box, the board a second box at the top, so a shot past the
 * board's edge flies on rather than meeting a box as wide as the board down to the ground.
 */
export const TARGET = {
  postM: 0.1, // square
  heightM: 2.1, // to the top of a 1 m board: its bottom edge 1.1 m up, below a grown-up's muzzle, and its middle about at eye height
  boardM: 1, // square, out to BOARD_GROWS_FROM_M
  boardThickM: 0.05,
  postKg: 6,
  boardKg: 4, // plywood
};
/**
 * Only a hit that pushes this hard knocks a target over: the Älgstudsare's, a grenade's (N·s). A lighter
 * one leaves its mark on the board, so you can see where you hit, and the target stays up for the next shot.
 */
export const TARGET_FALL_NS = 100;
/** Whether a hit that pushes `pushNs` (N·s) knocks a standing target over. */
export const fellsTarget = (pushNs: number) => pushNs >= TARGET_FALL_NS;

/**
 * The timbered pavilion at the right-hand end of the firing line, open down the lanes: its middle in the range's frame
 * and the world, and its size (m). Not over the firing line, as the real one stood: the camera behind you would be inside it.
 */
const PAVILION_AT = { acrossM: -20, downM: -1 };
export const PAVILION = {
  ...PAVILION_AT,
  ...rangeAt(PAVILION_AT.acrossM, PAVILION_AT.downM),
  widthM: 8,
  depthM: 3.5,
  heightM: 2.6,
  wallM: 0.15,
  floorM: 0.15, // its board floor, under the walls too, above the ground at its middle
  roofOverhangM: 0.4, // past the walls at the sides and the back,
  roofFrontM: 1, // and further out over the open front, the shooters' shade
  benchTopM: 0.89, // the shooting bench along the open side: its top above the ground, where the weapon table's guns lie,
  benchInM: 0.4, // its middle line this far in from the open side,
  benchDepthM: 0.6, // and its depth
  doorFromM: -1.5, // the doorway in the side wall nearest the firing line, behind the bench: from and to down the lanes
  doorToM: -0.1, // from the pavilion's middle, wide enough to walk in by (m)
  doorHeightM: 2.5, // above the ground: 2.35 m over the floor, which Galne Gunnar's banner, held high, clears
};
/** How far the pavilion's board floor stands above the ground at (x, z): its thickness inside it, 0 outside (m). */
export function pavilionFloorAt(x: number, z: number) {
  const dx = x - PAVILION.x,
    dz = z - PAVILION.z,
    across = dx * ACROSS.x + dz * ACROSS.z,
    down = dx * DOWN.x + dz * DOWN.z;
  return Math.abs(across) <= PAVILION.widthM / 2 && Math.abs(down) <= PAVILION.depthM / 2 ? PAVILION.floorM : 0;
}
/** The pavilion's left-hand side wall, nearest the firing line, in its two pieces either side of the doorway: from and to down the lanes, from the pavilion's middle (m). */
export const PAVILION_DOOR_WALLS = [
  { fromM: -PAVILION.depthM / 2, toM: PAVILION.doorFromM },
  { fromM: PAVILION.doorToM, toM: PAVILION.depthM / 2 },
];
/**
 * The gun bench (#511): a workbench against the pavilion's back wall, inside, at its right-hand end as you face the lanes,
 * away from the doorway, its vise in the middle of it: in the range's frame and the world, and its turn, as three turns
 * a model (its +z towards the open front, down the lanes; its +x along it, across them) (m, rad). Far enough from the
 * shooting bench in front that E at the vise isn't E at a gun on the weapon table.
 */
const GUN_BENCH_AT = {
  acrossM: PAVILION.acrossM - PAVILION.widthM / 2 + 1.3,
  downM: PAVILION.downM - PAVILION.depthM / 2 + PAVILION.wallM + 0.3,
};
export const GUN_BENCH = {
  ...GUN_BENCH_AT,
  ...rangeAt(GUN_BENCH_AT.acrossM, GUN_BENCH_AT.downM),
  yaw: RANGE_YAW,
  widthM: 1.6,
  depthM: 0.5,
  topM: 0.9, // its top above the ground
};

/**
 * The backstop: an earth bank at the strip's far end, wider than the lanes, where the club's 300 m targets stood. A shot
 * that misses a board flies on up the strip into it, or into the rising ground before it. It is a hill in the ground
 * (range-hills.ts): its top `widthM` by `depthM` at `heightM`, rounding down to the ground over `flankAcrossM` at its
 * ends and `flankDownM` front and back (m).
 */
const BANK_AT = { acrossM: 0, downM: STRIP_M - FIRING_LINE_IN_M - 4 };
export const BANK = {
  ...BANK_AT,
  ...rangeAt(BANK_AT.acrossM, BANK_AT.downM),
  widthM: 26,
  depthM: 2,
  heightM: 4,
  flankAcrossM: 6,
  flankDownM: 5.5,
};
/** how far down the lanes the backstop's foot is, in front of it (m) */
const BANK_FOOT_DOWN_M = BANK.downM - BANK.depthM / 2 - BANK.flankDownM;

/**
 * Past this distance a board grows with it, as the far targets on a real range are bigger, but with the square root of
 * the distance, not the distance: each further board still looks a little smaller and is harder to hit, so its higher
 * multiplier is earned, and near, middle and far read apart. The 150 m one is about 1.22 m square (m)
 */
export const BOARD_GROWS_FROM_M = 100;
/** The side of the board that stands `distanceM` down the lanes (m). */
const boardSizeM = (distanceM: number) => TARGET.boardM * Math.sqrt(Math.max(1, distanceM / BOARD_GROWS_FROM_M));
/** How tall a target with a board `boardM` square is, to the board's top: its bottom edge stays where a 1 m board's is (m). */
const targetHeightM = (boardM: number) => TARGET.heightM - TARGET.boardM + boardM;

/** Where each target stands: its lane's middle, `distanceM` down the lanes from the firing line, and its board's size (m). */
export function rangeTargets() {
  return TARGET_DISTANCES_M.map((distanceM, k) => {
    const acrossM = (k - (TARGET_DISTANCES_M.length - 1) / 2) * LANE_M,
      boardM = boardSizeM(distanceM);
    return { ...rangeAt(acrossM, distanceM), acrossM, distanceM, boardM, heightM: targetHeightM(boardM) };
  });
}

/** The targets as props for the physics world, standing on the ground as drawn. */
export function targetSpecs(groundAt: (x: number, z: number) => number): PropSpec[] {
  return rangeTargets().map(({ x, z, heightM, boardM }) => boardSpec(x, z, groundAt(x, z), heightM, boardM));
}

/**
 * A target's board, `boardM` square, on its post, `heightM` to the board's top, standing at (x, z) on ground at `baseY`.
 * A bigger board weighs more, as plywood does: TARGET.boardKg for each square metre.
 */
function boardSpec(x: number, z: number, baseY: number, heightM: number, boardM: number): PropSpec {
  const t = TARGET,
    boardHalf = boardM / 2;
  return {
    x,
    z,
    baseY,
    rotationY: RANGE_YAW, // the board's face looks down the lanes: at the firing line, and away from it
    widthM: t.postM,
    depthM: t.postM,
    heightM,
    massKg: t.postKg,
    isTarget: true,
    parts: [
      {
        x: 0,
        y: heightM / 2 - boardHalf,
        z: 0,
        hx: boardHalf,
        hy: boardHalf,
        hz: t.boardThickM / 2,
        massKg: (t.boardKg * boardM * boardM) / (t.boardM * t.boardM),
      },
    ],
  };
}

/** What a moving target is: the board that runs on its rail. */
export const MoverKind = {
  /** löpande älg: a moose's silhouette, life-size, running across an opening, as in the real discipline */
  MOOSE: 'moose',
  /** a target's board on a short post, sliding side to side */
  SLIDER: 'slider',
} as const;
export type MoverKind = (typeof MoverKind)[keyof typeof MoverKind];

/**
 * A target on a rail across the range: its middle runs from `fromM` to `toM` (m across the lanes from the firing line's
 * middle, + to the left as you face them) and back, `distanceM` down the lanes, stopping `pauseS` at each end. It starts `startS` into its round, so the
 * movers don't all turn at once.
 */
export interface MovingTarget {
  kind: MoverKind;
  distanceM: number;
  fromM: number;
  toM: number;
  speedMps: number;
  pauseS: number;
  startS: number;
  /** whether it faces the way it runs, turning about through each stop at the ends; false, it always faces the firing line */
  turns: boolean;
}

/**
 * The moving targets. None hides a standing board from anywhere on the firing line, from inside the pavilion to the
 * painted line's left-hand end (TARGET_DISTANCES_M). Right and left here are as you face the lanes:
 * - The moose runs on the right-hand side, right of lane 1, in front of the pavilion: at 92 m it is behind the boards
 *   of the two right-hand lanes and the 45 m one, and in front of the four far ones, whose lines from anywhere on the
 *   firing line cross its rail left of where its muzzle reaches and of its left-hand screen. Its track, with the
 *   silhouette's length, is about 14.5 m: under 3 s at a moose's trot. It turns about while it stops at each end.
 * - The sliders are low: their boards' tops are below every muzzle, EPA-lillebror's 0.89 m too (SLIDER_HEIGHT_M), and so
 *   below the standing boards' bottom edges, and a line from a muzzle up to a board passes over them, wherever they
 *   are. So they can cross the lanes, at 27 m and 52 m, clear of the boards at 20 m and 45 m. The near one slides one
 *   lane's width, the far one two. A shot past either end of a mover flies on into a side bank, or past its far end
 *   into the woods.
 */
export const MOVERS = {
  RUNNING_MOOSE: {
    kind: MoverKind.MOOSE,
    distanceM: 92,
    fromM: -24.5,
    toM: -14,
    speedMps: 4,
    pauseS: 1.5,
    startS: 0,
    turns: true,
  },
  NEAR_SLIDER: {
    kind: MoverKind.SLIDER,
    distanceM: 27,
    fromM: -6,
    toM: -2,
    speedMps: 1,
    pauseS: 0.5,
    startS: 3,
    turns: false,
  },
  FAR_SLIDER: {
    kind: MoverKind.SLIDER,
    distanceM: 52,
    fromM: 0,
    toM: 8,
    speedMps: 1,
    pauseS: 0.5,
    startS: 11,
    turns: false,
  },
} as const satisfies Record<string, MovingTarget>;
/** the moving targets, in the order their props are made */
export const MOVING_TARGETS: readonly MovingTarget[] = Object.values(MOVERS);

/**
 * a slider's height, to the top of its board: below the lowest muzzle, EPA-lillebror's on foot (0.89 m), or his shot at
 * the bottom of a far board could catch the near slider on its way. On flat ground that clears every line; the range's
 * ground rises towards the targets, which takes some of it back: measured on the range's old site, his closest line to the
 * far board cleared the near slider by about 8 cm (at 0.85 m, by 3 cm; at the old 1 m it hit it by 12 cm). Not measured
 * again on the real site the range moved to (#2385) (m)
 */
export const SLIDER_HEIGHT_M = 0.8;
/** a slider's board, square: smaller than a standing one, as a 1 m board would leave no post under it (m) */
export const SLIDER_BOARD_M = 0.7;

/**
 * The moose's silhouette, a board as thick as a target's, in its own frame: x along it, its head to +x, y up from the
 * ground. Each box is its middle and its size (m). Its post, the prop's main box, stands under the middle of its back.
 */
export const MOOSE = {
  postM: 0.1,
  heightM: 1.75, // the post, from the ground up to the back
  postKg: 6,
  boardKg: 14,
  /** from the middle to the end of the muzzle, and to the rump (m) */
  frontM: 2,
  backM: 1.1,
  parts: [
    { x: 0, y: 1.3, w: 2.2, h: 0.8 }, // the body
    { x: 0.6, y: 1.75, w: 0.7, h: 0.2 }, // the hump at the withers
    { x: 1.2, y: 1.65, w: 0.5, h: 0.5 }, // the neck
    { x: 1.65, y: 1.75, w: 0.7, h: 0.35 }, // the head, down to the muzzle
    { x: 1.4, y: 2.02, w: 0.5, h: 0.14 }, // the antlers' palms
    { x: -0.75, y: 0.45, w: 0.3, h: 0.9 }, // the hind legs
    { x: 0.75, y: 0.45, w: 0.3, h: 0.9 }, // the front legs
  ],
} as const;

/**
 * The rings on a board, outermost first: squares about the board's middle, each side this share of the board's. The
 * outer black, the white, the inner black and the red centre
 */
export const RING_SHARES = [0.74, 0.52, 0.32, 0.13] as const;

/**
 * Where a board's rings are, in its own frame (about its middle, as its body is: x across its face, y up), and the side
 * of the board they are scaled to (m).
 */
export interface BoardRings {
  xM: number;
  yM: number;
  sizeM: number;
}

/** The rings of a board `boardM` square at the top of a target `heightM` tall. */
export function boardRings(heightM: number, boardM: number): BoardRings {
  return { xM: 0, yM: heightM / 2 - boardM / 2, sizeM: boardM };
}

/**
 * The moose's rings: on its shoulder, over the heart behind the front legs, 0.45 m from its body's middle towards its
 * head, scaled to a 0.84 m board's, as on the real targets: the moose keeps its size whatever a board's is
 */
export const MOOSE_RINGS: BoardRings = {
  xM: MOOSE.parts[0].x + 0.45,
  yM: MOOSE.parts[0].y - MOOSE.heightM / 2,
  sizeM: 0.84,
};

/** The rings of board `k`: the standing targets in the order of rangeTargets(), then the moving ones in MOVING_TARGETS'. */
export function ringsOf(k: number): BoardRings {
  const m = MOVING_TARGETS[k - TARGET_DISTANCES_M.length];
  if (!m) {
    const boardM = boardSizeM(TARGET_DISTANCES_M[k] ?? 0);
    return boardRings(targetHeightM(boardM), boardM);
  }
  return m.kind === MoverKind.MOOSE ? MOOSE_RINGS : boardRings(SLIDER_HEIGHT_M, SLIDER_BOARD_M);
}

/** Where a moving target is: its middle on the ground, and its turn about the vertical (rad). */
export interface MoverPose {
  x: number;
  z: number;
  rotationY: number;
}

/**
 * Where mover `m` is `tS` seconds after the range was built, written to `out`: running to the left (+across), stopped
 * there, running back, stopped at the other end, and round again. One that `turns` faces the way it runs, its turn the
 * range's (RANGE_YAW) running left and π more running back, and turns about evenly through each stop, always the same
 * way round: through π at the left end, its head swinging past the firing line, and on through π more at the other,
 * its head swinging away from it. All at once, its body would spin at 47 rad/s for the one step it turned in, flinging
 * what is near. Its pose's (x, z) are in the world.
 */
export function moverPose(m: MovingTarget, tS: number, out: MoverPose) {
  const runS = (m.toM - m.fromM) / m.speedMps,
    roundS = 2 * (runS + m.pauseS),
    u = (((tS + m.startS) % roundS) + roundS) % roundS; // how far into this round, also before 0 (s)
  let leftM: number; // from `fromM`
  if (u < runS) leftM = u * m.speedMps;
  else if (u < runS + m.pauseS) leftM = m.toM - m.fromM;
  else if (u < 2 * runS + m.pauseS) leftM = (2 * runS + m.pauseS - u) * m.speedMps;
  else leftM = 0;
  const at = rangeAt(m.fromM + leftM, m.distanceM);
  out.x = at.x;
  out.z = at.z;
  let turn: number; // in half turns
  if (u < runS) turn = 0;
  else if (u < runS + m.pauseS) turn = (u - runS) / m.pauseS;
  else if (u < 2 * runS + m.pauseS) turn = 1;
  else turn = 1 + (u - 2 * runS - m.pauseS) / m.pauseS;
  out.rotationY = RANGE_YAW + (m.turns ? turn * Math.PI : 0);
  return out;
}

/** The moving targets as props for the physics world, where they are when the range is built. */
export function moverSpecs(groundAt: (x: number, z: number) => number): PropSpec[] {
  const pose: MoverPose = { x: 0, z: 0, rotationY: 0 };
  return MOVING_TARGETS.map(m => {
    const { x, z, rotationY } = moverPose(m, 0, pose),
      baseY = groundAt(x, z);
    if (m.kind === MoverKind.SLIDER)
      return { ...boardSpec(x, z, baseY, SLIDER_HEIGHT_M, SLIDER_BOARD_M), rotationY, moves: true };
    const o = MOOSE,
      area = o.parts.reduce((a, p) => a + p.w * p.h, 0),
      half = o.heightM / 2;
    return {
      x,
      z,
      baseY,
      rotationY,
      widthM: o.postM,
      depthM: TARGET.boardThickM,
      heightM: o.heightM,
      massKg: o.postKg,
      isTarget: true,
      moves: true,
      parts: o.parts.map(p => ({
        x: p.x,
        y: p.y - half,
        z: 0,
        hx: p.w / 2,
        hy: p.h / 2,
        hz: TARGET.boardThickM / 2,
        massKg: (o.boardKg * p.w * p.h) / area, // plywood: each box weighs its share of the board
      })),
    };
  });
}

/** A fixed box for the physics world: its middle and half its size (m), and its turn about the vertical (rad). */
export interface RangeBlock {
  x: number;
  y: number;
  z: number;
  hx: number;
  hy: number;
  hz: number;
  rotationY: number;
}

/**
 * A box in the range's frame, turned with it: its middle `acrossM` across and `downM` down the lanes, at height `y`, and
 * half its size across (hx), up (hy) and down the lanes (hz) (m); `turnRad` turns it further about its own middle.
 */
export function rangeBox(
  acrossM: number,
  downM: number,
  y: number,
  hx: number,
  hy: number,
  hz: number,
  turnRad = 0,
): RangeBlock {
  return { ...rangeAt(acrossM, downM), y, hx, hy, hz, rotationY: RANGE_YAW + turnRad };
}

/**
 * The shooting bench along the pavilion's open side, in the range's frame: its middle line down the lanes, and its width
 * across, a metre short of the pavilion's (m). Its depth and top are PAVILION's benchDepthM and benchTopM.
 */
const pavilionBench = () => ({
  downM: PAVILION.downM + PAVILION.depthM / 2 - PAVILION.benchInM,
  widthM: PAVILION.widthM - 1,
});

/**
 * The range's solid parts as boxes for the physics world, so a shot stops at them and the player's car with them: the
 * pavilion's back wall, its sides, the wall over its doorway, its roof and the shooting bench along its open side. The banks are hills in the ground (range-hills.ts), which the physics world
 * gets as triangles.
 */
export function rangeBlocks(groundAt: (x: number, z: number) => number): RangeBlock[] {
  const p = PAVILION,
    py = groundAt(p.x, p.z),
    wall = p.wallM / 2,
    roof = roofBox(),
    h = p.heightM / 2,
    overDoorHalf = (p.heightM - p.doorHeightM) / 2,
    bench = pavilionBench();
  return [
    rangeBox(p.acrossM, p.downM - p.depthM / 2, py + h, p.widthM / 2, h, wall),
    rangeBox(p.acrossM - p.widthM / 2, p.downM, py + h, wall, h, p.depthM / 2),
    ...PAVILION_DOOR_WALLS.map(s =>
      rangeBox(p.acrossM + p.widthM / 2, p.downM + (s.fromM + s.toM) / 2, py + h, wall, h, (s.toM - s.fromM) / 2),
    ),
    rangeBox(
      p.acrossM + p.widthM / 2,
      p.downM + (p.doorFromM + p.doorToM) / 2,
      py + p.doorHeightM + overDoorHalf,
      wall,
      overDoorHalf,
      (p.doorToM - p.doorFromM) / 2,
    ),
    rangeBox(p.acrossM, p.downM + roof.z, py + roof.y, roof.widthM / 2, roof.thickM / 2, roof.depthM / 2),
    rangeBox(p.acrossM, bench.downM, py + p.benchTopM / 2, bench.widthM / 2, p.benchTopM / 2, p.benchDepthM / 2),
  ];
}

/** The pavilion's roof, about the pavilion's middle at ground level: its size and where its middle is (m). */
export function roofBox() {
  const p = PAVILION,
    thickM = 0.2,
    depthM = p.depthM + p.roofOverhangM + p.roofFrontM;
  return {
    widthM: p.widthM + 2 * p.roofOverhangM,
    depthM,
    thickM,
    y: p.heightM + thickM / 2,
    z: (p.roofFrontM - p.roofOverhangM) / 2,
  };
}

// ---------- the range's grounds: the clearing, the club's buildings, the track and the banks ----------
// None of these is known from the real range but the strip, its cart track and its pavilion: they are what a village
// range of its years had (a club's own cottage, a privy, a red flag up while shooting is on, a markers' pit at the
// backstop, banks along the lanes), laid out in the range's frame so that none stands in a line of fire, in the camera's
// way behind the firing line, or on the way in along the track.

/** A rectangle in the range's frame: from and to across the lanes, and from and to down them (m). */
export interface RangeRect {
  acrossFromM: number;
  acrossToM: number;
  downFromM: number;
  downToM: number;
}

/** half the clearing's width across the backstop's foot, its flanks at their widest included (m) */
const BACKSTOP_CLEAR_HALF_M = 22;
/** how far down the lanes the wide clearing runs before it narrows to the strip: past the side banks' far feet (m) */
const WIDE_CLEAR_TO_M = 115;
/** how far down the lanes the clearing ends: past the strip's end, behind the backstop's back foot (m) */
const CLEAR_TO_M = STRIP_M - FIRING_LINE_IN_M + 4;
/**
 * where the strip is cut wider on its left, past the wide clearing, round the far boards and the markers' path beside
 * them: across to and down to (m)
 */
const FAR_BOARDS_CLEAR_LEFT_M = 12,
  FAR_BOARDS_CLEAR_TO_M = 165;
/**
 * The clearing cut through the forest: wide where the game's lanes, the moose, the pavilion, the cottage and the
 * parking are, out to where Åkarevägen ends behind the parking, and on up the strip at the real range's width, about
 * 15 m, to the backstop. The forest's trees keep out of it, and the ground is painted as grass (m, in the range's frame).
 */
export const CLEARING: readonly RangeRect[] = [
  { acrossFromM: -40, acrossToM: 24, downFromM: -28, downToM: WIDE_CLEAR_TO_M },
  { acrossFromM: 24, acrossToM: 37, downFromM: -28, downToM: -4 },
  { acrossFromM: -9, acrossToM: 9, downFromM: WIDE_CLEAR_TO_M, downToM: CLEAR_TO_M },
  { acrossFromM: -9, acrossToM: FAR_BOARDS_CLEAR_LEFT_M, downFromM: WIDE_CLEAR_TO_M, downToM: FAR_BOARDS_CLEAR_TO_M },
  // the backstop's whole foot, the pit's ends and the flagpole: the way round behind the pit's wall stays open
  {
    acrossFromM: -BACKSTOP_CLEAR_HALF_M,
    acrossToM: BACKSTOP_CLEAR_HALF_M,
    downFromM: BANK_FOOT_DOWN_M - 4,
    downToM: CLEAR_TO_M,
  },
];

/**
 * The cart track the 1953 map draws down the strip's north-west side to the firing line's left-hand end, as a line
 * (world x, z, ...), and its width (m). The last point turns into the parking. On the map it starts at
 * Stockarydsvägen, but its first 230 m now run through the industrial estate, buildings and fences: the game keeps it
 * from the estate's edge, a trail out of the woods, and cars come in by Åkarevägen, which ends at the parking.
 */
export const TRACK = [931, 285, 930, 325, 925, 365, 950, 455, 946, 466] as const;
export const TRACK_WIDTH_M = 3.5;
/**
 * The gravel parking behind the firing line's left-hand end, where the track comes in and Åkarevägen ends, at about
 * (31, -14) (m, in the range's frame).
 */
export const PARKING: RangeRect = { acrossFromM: 6, acrossToM: 30, downFromM: -22, downToM: -8 };

/**
 * The club's cottage, falu red, behind the pavilion at the firing line's right-hand end, its ridge along the firing line
 * and its door on its left-hand gable, towards the lanes and the parking (m, in the range's frame).
 */
const CLUBHOUSE_AT = { acrossM: -32, downM: -14 };
export const CLUBHOUSE = {
  ...CLUBHOUSE_AT,
  ...rangeAt(CLUBHOUSE_AT.acrossM, CLUBHOUSE_AT.downM),
  widthM: 8, // along the firing line
  depthM: 5,
  plinthM: 0.3, // its stone footing
  wallM: 2.4, // from the footing to the eaves
  ridgeM: 4.4, // from the ground to the ridge
  overhangM: 0.3, // the roof past the walls, all round
  doorWM: 0.9, // its door, on the left-hand gable, centred on it
  doorHM: 2.35, // from its sill on the footing: Galne Gunnar's banner, held high, clears it as he steps through
  stepOutM: 0.5, // the stone step before the door: how far out from the gable,
  stepWM: 1.1, // how wide,
  stepM: 0.15, // and how high, above the ground at the cottage's middle, as it is built
};
/** The cottage's door sill, on top of its footing, in the world (m): the floor he steps onto through the door. */
export const cottageSillAt = (groundAt: (x: number, z: number) => number) =>
  groundAt(CLUBHOUSE.x, CLUBHOUSE.z) + CLUBHOUSE.plinthM;
/** The top of the cottage's door step at (x, z) in the world (m), or null off it: built level, as render/range-grounds.ts lays it. */
export function cottageStepAt(x: number, z: number, groundAt: (x: number, z: number) => number): number | null {
  const c = CLUBHOUSE,
    { acrossM, downM } = rangeLocal(x, z),
    out = acrossM - (c.acrossM + c.widthM / 2);
  if (out < 0 || out > c.stepOutM || Math.abs(downM - c.downM) > c.stepWM / 2) return null;
  return groundAt(c.x, c.z) + c.stepM;
}
/** The privy behind the cottage, turned a little off square, as if it had settled over the years (m, rad). */
const OUTHOUSE_AT = { acrossM: -36, downM: -24 };
export const OUTHOUSE = {
  ...OUTHOUSE_AT,
  ...rangeAt(OUTHOUSE_AT.acrossM, OUTHOUSE_AT.downM),
  sizeM: 1.2,
  heightM: 2.1,
  turnRad: 0.09,
};
/**
 * The flagpole on top of the backstop, beside the lanes' line: from the firing line its top shows over the crest of the
 * strip, so you see the red flag go up as a round starts (m, its height above the bank's top).
 */
const FLAGPOLE_AT = { acrossM: 10, downM: BANK.downM };
export const FLAGPOLE = {
  ...FLAGPOLE_AT,
  ...rangeAt(FLAGPOLE_AT.acrossM, FLAGPOLE_AT.downM),
  heightM: 8,
  flagWM: 1.5,
  flagHM: 1,
};
/** how long the flag takes to go up or come down (s) */
export const FLAG_HOIST_S = 2;
/**
 * The club's sign where Åkarevägen ends at the parking, beside the road on its left, its face to the cars coming in:
 * (x, z) its foot's middle in the world, rotationY its face's turn from looking south (+z), as three turns a mesh (m, rad).
 */
export const ENTRANCE_SIGN = {
  x: 933.6,
  z: 449.5,
  rotationY: Math.atan2(-88.8, -29.8), // facing back along Åkarevägen's last stretch, from (843.5, 423.5) to its end (932.3, 453.3) in today's data
  boardWM: 2.4,
  boardHM: 0.55,
  bottomM: 1.3, // the board's bottom edge above the ground
};

/** the road cars come to the range by, as the map's data names it */
const WAY_IN_ROAD = 'Åkarevägen';
/** how far from the parking's middle an end of that road can lie and still be where the way in starts (m) */
const WAY_IN_REACH_M = 60;
/** the parking's middle in the world (x, z, m) */
function parkingMiddle() {
  return rangeAt((PARKING.acrossFromM + PARKING.acrossToM) / 2, (PARKING.downFromM + PARKING.downToM) / 2);
}

/**
 * Where Åkarevägen ends by the parking (world x, z, m), found in `roads` by its name: the end of a piece of it nearest
 * the parking's middle, or null when none ends within WAY_IN_REACH_M of it. Found, not written down, so the opening in
 * the estate's fence still meets the road when the map's data is refreshed.
 */
export function akarevagenEnd(roads: readonly Pick<Road, 'n' | 'p'>[]) {
  const middle = parkingMiddle();
  let best: { x: number; z: number } | null = null,
    bestM = WAY_IN_REACH_M;
  for (const road of roads) {
    if (road.n !== WAY_IN_ROAD) continue;
    for (const k of [0, road.p.length - 2]) {
      const x = road.p[k]!,
        z = road.p[k + 1]!,
        m = Math.hypot(x - middle.x, z - middle.z);
      if (m < bestM) [best, bestM] = [{ x, z }, m];
    }
  }
  return best;
}
/** how wide the opening from Åkarevägen's end into the parking is (m): two cars pass in it */
const WAY_IN_WIDTH_M = 6;
/**
 * The way in from Åkarevägen's end to the parking's middle, and the parking along its length, as driveways: each a flat
 * [x, z, x, z] in world metres and its width (m), the way in only when `roads` has Åkarevägen ending by the parking
 * (akarevagenEnd). Åkarevägen ends just inside the industrial estate's edge and the
 * parking lies across it, so the estate's chain-link fence, which leaves a gap only where a road or a driveway crosses
 * it, would otherwise run between the road and the range, and through the parking. Today the parking's own strip
 * reaches the road's end too; the way in keeps the opening if the parking moves.
 */
export function rangeDriveways(roads: readonly Pick<Road, 'n' | 'p'>[]) {
  const downM = (PARKING.downFromM + PARKING.downToM) / 2;
  const middle = parkingMiddle(),
    end = akarevagenEnd(roads);
  const near = rangeAt(PARKING.acrossFromM, downM),
    far = rangeAt(PARKING.acrossToM, downM);
  return [
    ...(end ? [{ p: [end.x, end.z, middle.x, middle.z], widthM: WAY_IN_WIDTH_M }] : []),
    { p: [near.x, near.z, far.x, far.z], widthM: PARKING.downToM - PARKING.downFromM },
  ];
}

/**
 * The footpaths that years of use have worn into the grass, each a line of points (across, down) in the range's frame,
 * drawn smooth through them, and its width (m): from the parking behind the pavilion to the cottage's door and on round
 * its corner to the privy, from the parking to the firing line, and the markers' path between the lanes and the left
 * bank, then up the strip's side to the pit.
 */
export const WORN_PATHS: readonly { points: readonly (readonly [number, number])[]; widthM: number }[] = [
  {
    points: [
      [9, -13],
      [2, -11.5],
      [-6, -9],
      [-14, -7.5],
      [-22, -9.5],
      [-27.2, -14],
    ],
    widthM: 1.7,
  },
  {
    points: [
      [-27.4, -14.6],
      [-27.6, -18],
      [-30, -21.5],
      [-33.5, -23.4],
      [-35.2, -24],
    ],
    widthM: 1.2,
  },
  {
    points: [
      [-2, -9.8],
      [-1, -6],
      [1, -2.6],
    ],
    widthM: 1.4,
  },
  {
    points: [
      [12.8, -1],
      [12.8, 12],
      [12.6, 40], // past the 45 m board's post, between the lanes and the left bank
      [12.7, 75],
      [12, 104],
      [10.4, 118], // past the far boards' left side, the 150 m one's included
      [10.3, 158],
      [7.3, 178],
      [7.3, 220],
      [6.6, BANK_FOOT_DOWN_M - 3], // just short of the pit's wall
    ],
    widthM: 1.1,
  },
];
/** the grass trampled bare where the shooters stand and the pavilion's front: across from and to, and down from and to (m) */
export const TRAMPLED: RangeRect = {
  acrossFromM: -16,
  acrossToM: FIRING_LINE_HALF_M + 1,
  downFromM: -2.4,
  downToM: 0.4,
};

/** Split logs stacked against the cottage's back wall, under its eaves: middle, length along the wall, depth and height (m). */
const WOODPILE_AT = { acrossM: -32.5, downM: -17.1 };
export const WOODPILE = {
  ...WOODPILE_AT,
  ...rangeAt(WOODPILE_AT.acrossM, WOODPILE_AT.downM),
  lengthM: 3.2,
  depthM: 0.6,
  heightM: 1.3,
};
/** A plank bench behind the firing line's left half, facing the lanes, for whoever waits their turn (m). */
const BENCH_AT = { acrossM: 6, downM: -4.5 };
export const BENCH = {
  ...BENCH_AT,
  ...rangeAt(BENCH_AT.acrossM, BENCH_AT.downM),
  lengthM: 2,
  depthM: 0.35,
  seatM: 0.45,
};

/**
 * The markers' pit just in front of the backstop's foot: a low timbered wall across the lanes, with gravel behind it up
 * onto the bank, where the markers once stood and showed hits with a pointer (m, in the range's frame).
 */
export const PIT = {
  acrossFromM: -BANK.widthM / 2 + 1,
  acrossToM: BANK.widthM / 2 - 1,
  downM: BANK_FOOT_DOWN_M - 2, // the wall's middle
  thickM: 0.3,
  heightM: 1,
};
/** the pieces the pit's wall is built in, each at the ground's height under its middle, so it follows the ground (m) */
const PIT_PIECE_M = 2;
/**
 * The pit's wall's pieces from its right-hand end (acrossFromM): their length, the same for each, and each one's middle
 * across the lanes (m). The wall is drawn and solid piece by piece, so a shot stops where the drawn wall is.
 */
export function pitPieces() {
  const len = PIT.acrossToM - PIT.acrossFromM,
    count = Math.ceil(len / PIT_PIECE_M),
    lengthM = len / count;
  return { lengthM, middlesM: Array.from({ length: count }, (_, n) => PIT.acrossFromM + (n + 0.5) * lengthM) };
}
/** the gravel behind the pit's wall, up onto the bank's foot */
export const PIT_FLOOR: RangeRect = {
  acrossFromM: PIT.acrossFromM,
  acrossToM: PIT.acrossToM,
  downFromM: PIT.downM + PIT.thickM / 2,
  downToM: BANK_FOOT_DOWN_M + 1,
};

/**
 * The earth banks along the lanes, right and left, lower than the backstop: hills in the ground (range-hills.ts), each a
 * rounded ridge along its middle line across the lanes, `heightM` at its top, its foot `flankAcrossM` either side of the
 * line, and its top running from and to down the lanes, with long ends `flankDownM` that ramp up to it (m). They start
 * past the pavilion, so the firing line and the ground in front of it stay open to walk round, and end where the clearing
 * narrows to the strip.
 */
export const SIDE_BANKS = [-34, 18].map(acrossM => ({
  acrossM,
  heightM: 2.5,
  flankAcrossM: 3.5,
  downFromM: 17,
  downToM: 100,
  flankDownM: 12,
}));

/**
 * The screens at the ends of the running moose's track: plank walls in line with its rail, just past where it turns
 * (MOVERS.RUNNING_MOOSE sweeps from 26.5 m to 12 m right of the lanes' middle as it turns), so the moose runs out of the
 * woods between them and never goes behind one. The left one stays right of every line from the firing line to the
 * boards past the moose; the right one stands just inside the right-hand bank's foot. Each is across from and to (m).
 */
export const MOOSE_SCREENS = [
  { fromM: -29, toM: -26.8 },
  { fromM: -11, toM: -8.5 },
].map(s => ({ ...s, downM: MOVERS.RUNNING_MOOSE.distanceM, thickM: 0.15, heightM: 2.5 }));

/** The grounds' solid parts as boxes for the physics world, as rangeBlocks's: the cottage, the privy, the woodpile, the bench, the pit and the screens. */
export function groundsBlocks(groundAt: (x: number, z: number) => number): RangeBlock[] {
  const c = CLUBHOUSE,
    o = OUTHOUSE,
    onRange = groundOnRange(groundAt),
    pit = pitPieces(),
    cHalf = (c.plinthM + c.wallM) / 2,
    blocks = [
      // the cottage up to its eaves: the roof above is out of reach
      rangeBox(c.acrossM, c.downM, groundAt(c.x, c.z) + cHalf, c.widthM / 2, cHalf, c.depthM / 2),
      rangeBox(
        o.acrossM,
        o.downM,
        groundAt(o.x, o.z) + o.heightM / 2,
        o.sizeM / 2,
        o.heightM / 2,
        o.sizeM / 2,
        o.turnRad,
      ),
      // the pit's wall, piece by piece as it is drawn, each a little deeper below the ground than it shows, to meet a slope
      ...pit.middlesM.map(acrossM =>
        rangeBox(
          acrossM,
          PIT.downM,
          onRange(acrossM, PIT.downM) + PIT.heightM / 2 - PIT_SUNK_M,
          pit.lengthM / 2,
          PIT.heightM / 2 + PIT_SUNK_M,
          PIT.thickM / 2,
        ),
      ),
      // the woodpile and the bench: you walk round them
      rangeBox(
        WOODPILE.acrossM,
        WOODPILE.downM,
        groundAt(WOODPILE.x, WOODPILE.z) + WOODPILE.heightM / 2,
        WOODPILE.lengthM / 2,
        WOODPILE.heightM / 2,
        WOODPILE.depthM / 2,
      ),
      rangeBox(
        BENCH.acrossM,
        BENCH.downM,
        groundAt(BENCH.x, BENCH.z) + BENCH.seatM / 2,
        BENCH.lengthM / 2,
        BENCH.seatM / 2,
        BENCH.depthM / 2,
      ),
    ];
  for (const s of MOOSE_SCREENS) {
    const across = (s.fromM + s.toM) / 2;
    blocks.push(
      rangeBox(
        across,
        s.downM,
        onRange(across, s.downM) + s.heightM / 2,
        (s.toM - s.fromM) / 2,
        s.heightM / 2,
        s.thickM / 2,
      ),
    );
  }
  return blocks;
}

/** how far a tree keeps from the cart track's middle line (m): the track's half and room for a crown */
const TRACK_CLEAR_M = 4;
/**
 * How far past the clearing's edge the forest thins out (m): a tree there stands with a chance that grows from none at the
 * edge to every one at this distance, so the edge is ragged, as a clearing's is, not a straight wall.
 */
const FRINGE_M = 8;
const outsideRangeRect = (r: RangeRect, acrossM: number, downM: number) =>
  Math.hypot(
    Math.max(r.acrossFromM - acrossM, 0, acrossM - r.acrossToM),
    Math.max(r.downFromM - downM, 0, downM - r.downToM),
  );

/** How far the world point (x, z) is outside the clearing (m): 0 in it. */
export function outsideClearingM(x: number, z: number) {
  const { acrossM, downM } = rangeLocal(x, z);
  return Math.min(...CLEARING.map(r => outsideRangeRect(r, acrossM, downM)));
}

/** Whether no tree may stand at the world point (x, z): in the clearing or its thinned fringe, or on the cart track. */
export function keepsTreesOut(x: number, z: number) {
  const outsideM = outsideClearingM(x, z);
  if (outsideM === 0) return true;
  if (outsideM < FRINGE_M && hashInts(Math.round(x * 10), Math.round(z * 10)) * FRINGE_M > outsideM) return true;
  for (let i = 0; i + 3 < TRACK.length; i += 2) {
    const ax = TRACK[i],
      az = TRACK[i + 1],
      dx = TRACK[i + 2] - ax,
      dz = TRACK[i + 3] - az,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < TRACK_CLEAR_M) return true;
  }
  return false;
}

/** The trees of `spots` (flat [x, z, scale, ...] triples, as treeSpots gives them) that stand outside the clearing and off the track. */
export function clearOfRange(spots: readonly number[]) {
  const kept: number[] = [];
  for (let i = 0; i < spots.length; i += 3)
    if (!keepsTreesOut(spots[i], spots[i + 1])) kept.push(spots[i], spots[i + 1], spots[i + 2]);
  return kept;
}

/** The corners of a rectangle in the range's frame, in the world: flat [x, z, ...], round it, for painting. */
export function rangeRectCorners(r: RangeRect) {
  return [
    [r.acrossFromM, r.downFromM],
    [r.acrossToM, r.downFromM],
    [r.acrossToM, r.downToM],
    [r.acrossFromM, r.downToM],
  ].flatMap(([a, d]) => {
    const p = rangeAt(a, d);
    return [p.x, p.z];
  });
}

/** how far each piece of the pit's wall runs below the ground at its middle, to meet a slope along it (m) */
const PIT_SUNK_M = 0.25;
/** the thinnest a wall's outline is, thicker than some are drawn, so nothing slips through one between two frames (m) */
const SOLID_WALL_MIN_M = 0.3;

/** A w × d rectangle about (acrossM, downM) in the range's frame, turned `turnRad` about its middle as its block is. */
const outline = (acrossM: number, downM: number, w: number, d: number, turnRad = 0) => {
  const c = Math.cos(turnRad),
    s = Math.sin(turnRad),
    p: number[] = [];
  for (const [a, b] of [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ]) {
    // turned as three's rotation.y turns a model, across standing for its x and down for its z, as the block's turn does
    const at = rangeAt(acrossM + a! * c + b! * s, downM - a! * s + b! * c);
    p.push(at.x, at.z);
  }
  return p;
};

/**
 * What a player, a car or an animal can't walk through on the grounds, as outlines in the world (flat x, z, ...): the
 * pavilion's walls, its doorway left open, the shooting bench along its open side, so you take a gun from in front of
 * the bench or from behind it, and the gun bench inside; the cottage, the privy, the woodpile, the bench, the pit's wall and the moose's screens.
 */
export function rangeSolids(): number[][] {
  const p = PAVILION,
    wallM = Math.max(p.wallM, SOLID_WALL_MIN_M),
    bench = pavilionBench(),
    pitMid = (PIT.acrossFromM + PIT.acrossToM) / 2;
  return [
    outline(p.acrossM, p.downM - p.depthM / 2, p.widthM, wallM),
    outline(p.acrossM - p.widthM / 2, p.downM, wallM, p.depthM),
    ...PAVILION_DOOR_WALLS.map(s =>
      outline(p.acrossM + p.widthM / 2, p.downM + (s.fromM + s.toM) / 2, wallM, s.toM - s.fromM),
    ),
    outline(p.acrossM, bench.downM, bench.widthM, p.benchDepthM),
    outline(GUN_BENCH.acrossM, GUN_BENCH.downM, GUN_BENCH.widthM, GUN_BENCH.depthM),
    outline(CLUBHOUSE.acrossM, CLUBHOUSE.downM, CLUBHOUSE.widthM, CLUBHOUSE.depthM),
    outline(OUTHOUSE.acrossM, OUTHOUSE.downM, OUTHOUSE.sizeM, OUTHOUSE.sizeM, OUTHOUSE.turnRad),
    outline(WOODPILE.acrossM, WOODPILE.downM, WOODPILE.lengthM, WOODPILE.depthM),
    outline(BENCH.acrossM, BENCH.downM, BENCH.lengthM, BENCH.depthM),
    outline(pitMid, PIT.downM, PIT.acrossToM - PIT.acrossFromM, wallM),
    ...MOOSE_SCREENS.map(m => outline((m.fromM + m.toM) / 2, m.downM, m.toM - m.fromM, wallM)),
  ];
}

/**
 * The footpath OpenStreetMap maps across the range's grounds today (way 169771228): it crosses the right-hand side bank
 * and the lanes, where nobody would walk while the club shot. The game turns its points inside the wide clearing into a
 * detour round the clearing's right-hand edge, in the woods, from where it comes out by the firing line to where it meets
 * the strip again (across, down in the range's frame, m, from the firing line's end up).
 */
const CROSSING_PATH_OSM_ID = 169771228;
const PATH_DETOUR: readonly (readonly [number, number])[] = [
  [-46, 16],
  [-47, 60],
  [-46, 104],
  [-34, 134],
];
/** the wide clearing and the margin round it that the detour replaces the path's points in (m) */
const DETOUR_MARGIN_M = 4;

/**
 * `data` with the footpath across the range's grounds led round them, as PATH_DETOUR says; as it was when it has no such
 * path. Clipping at the world's edge can split a way into pieces under one id, so every piece is looked at.
 */
export function withPathRoundRange(data: WorldData): WorldData {
  let changed = false;
  const r = data.r.map(road => {
    if (road.i !== CROSSING_PATH_OSM_ID) return road;
    const p = detoured(road.p);
    if (!p) return road;
    changed = true;
    return { ...road, p };
  });
  return changed ? { ...data, r } : data;
}

/** A line's points with those inside the wide clearing, and its margin, swapped for PATH_DETOUR; null when none is. */
function detoured(line: readonly number[]) {
  const wide = CLEARING[0],
    local = (k: number) => rangeLocal(line[k], line[k + 1]),
    p: number[] = [];
  let isDetoured = false;
  for (let k = 0; k < line.length; k += 2) {
    const { acrossM, downM } = local(k);
    if (outsideRangeRect(wide, acrossM, downM) >= DETOUR_MARGIN_M) {
      p.push(line[k], line[k + 1]);
      continue;
    }
    if (isDetoured) continue;
    isDetoured = true;
    // from the near end of the detour on: the way may run up the range or down it
    const comingDown = k >= 2 && local(k - 2).downM > downM;
    for (const [a, d] of comingDown ? [...PATH_DETOUR].reverse() : PATH_DETOUR) {
      const w = rangeAt(a, d);
      p.push(w.x, w.z);
    }
  }
  return isDetoured ? p : null;
}
