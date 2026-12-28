// Tallåsen idrottsplats (#2530), Vrigstad IF's home ground: what stands round its main pitch — a low rail with a gap at
// the entrance, two team benches, spectator benches, a scoreboard and the entrance sign — and the three buildings beside
// it that are drawn as the clubhouse, the changing rooms and the store. Everything is laid out from the main pitch's
// oriented rectangle (world/pitches.ts), so it follows the mapped outline. Pure: no three.js, no DOM.
//
// The rail, the goals, the benches, the scoreboard and the sign are solids (BuildingIndex.addSolid), not a drive-through
// boundary: a car hitting one crashes and stops, as at the shooting range's bench, where a hedge (BoundaryIndex) is
// meant to be ploughed through. In the Rapier lab they are knockable props instead (tallasenSpecs).
//
// Assumptions to playtest (NOTES_FOR_PR.md): building 136, the largest and nearest the pitch, is the clubhouse, 137 the
// changing rooms and 138 the store; the main side (entrance, benches) is the touchline nearest the clubhouse.
import { LandUse, PitchSport, type WorldData } from '#world/data';
import { pitches } from '#world/pitches';
import { polygonArea, vertexCentre } from '#world/polygon';
import { GatewayId, type GatewaySite, gatewayById } from './gateways';
import type { PropSpec } from './physics-world';

/** near where the main pitch's middle is mapped (world m): the soccer pitch within MAIN_PITCH_NEAR_M of it is the main one */
const MAIN_PITCH_AT = { x: 481.6, z: 216.4 },
  MAIN_PITCH_NEAR_M = 15;

/** the buildings beside the main pitch, by their index in data.b, with where their middle is and their area as mapped */
const BUILDINGS = {
  clubhouse: { index: 136, x: 435.9, z: 228.9, areaM2: 131 },
  changing: { index: 137, x: 437.7, z: 214.7, areaM2: 72 },
  store: { index: 138, x: 421.9, z: 230.2, areaM2: 83 },
} as const;
type TallasenBuilding = keyof typeof BUILDINGS;
/** a building is still the one meant while its middle is this near (m) and its area this share of the mapped one */
const BUILDING_NEAR_M = 3,
  BUILDING_AREA_SHARE = 0.25;

/** the rail round the main pitch: out from the touchlines and from the goal lines (m), its height, and its panels */
export const TALLASEN_RAIL = {
  SIDE_OUT_M: 3,
  END_OUT_M: 4, // a goal's depth behind the line and room to walk
  HEIGHT_M: 1.1,
  POST_M: 0.08,
  BAR_M: 0.06,
  PANEL_MAX_M: 2.5,
  PANEL_MASS_KG: 20,
  /** a rail's solid is this thick, so nothing slips through between two frames (m) */
  SOLID_M: 0.3,
};
/**
 * the gap in the rail on the main side, opposite the clubhouse, and how far inside it `go tallasen` puts you (m): far
 * enough that the camera behind you (6.2 m on foot) stands inside the rail, not in the clubhouse ~3 m outside it
 */
export const TALLASEN_ENTRANCE = { GAP_M: 4, SPOT_IN_M: 7 };
/** the two team benches: dugouts along the main touchline either side of the halfway line */
export const TALLASEN_TEAM_BENCH = {
  LENGTH_M: 4,
  DEPTH_M: 1.1,
  HEIGHT_M: 2,
  FROM_HALFWAY_M: 7,
  OUT_M: 1.4, // its middle from the touchline
  MASS_KG: 80,
};
/** the spectator benches behind the rail on the main side, past the clubhouse from the halfway line */
export const TALLASEN_SPECTATOR_BENCH = {
  LENGTH_M: 2,
  DEPTH_M: 0.5,
  HEIGHT_M: 0.45,
  OUT_M: 1.5, // its middle from the rail
  ALONG_M: [28, 33, 38, 43] as readonly number[], // from the halfway line, on the clubhouse's side of it
  MASS_KG: 60,
};
/** the scoreboard behind the rail at the far end from the entrance, off towards the opposite touchline */
export const TALLASEN_SCOREBOARD = {
  WIDTH_M: 4,
  DEPTH_M: 0.3,
  HEIGHT_M: 4,
  OUT_M: 3, // from the rail
  ACROSS_SHARE: 0.4, // of the half-width, away from the main side
  MASS_KG: 800, // a board on two steel legs in concrete: barely moves
};
/** the entrance sign outside the rail beside the gap, OUT_M out: clear of the clubhouse's veranda (render/tallasen.ts) */
export const TALLASEN_SIGN = { WIDTH_M: 2.4, DEPTH_M: 0.2, HEIGHT_M: 2.4, OUT_M: 0.5, MASS_KG: 15 };
/** a goal's mass (kg): an aluminium goal that tips over */
const GOAL_MASS_KG = 60;

export const TallasenPropKind = {
  GOAL: 0,
  TEAM_BENCH: 1,
  SPECTATOR_BENCH: 2,
  SCOREBOARD: 3,
  ENTRANCE_SIGN: 4,
  RAIL_PANEL: 5,
} as const;
export type TallasenPropKind = (typeof TallasenPropKind)[keyof typeof TallasenPropKind];

interface Vec2 {
  x: number;
  z: number;
}
/** A box standing on the ground: its middle, three's turn about the vertical, across (local x) and front to back (local z) */
interface Box {
  x: number;
  z: number;
  rotationY: number;
  lengthM: number;
  depthM: number;
}
interface Board {
  x: number;
  z: number;
  rotationY: number;
  widthM: number;
  depthM: number;
}
interface Goal extends Board {
  /** facing into the pitch: 0 north, π/2 east (rad) */
  h: number;
  /** the goal-line middle it stands behind */
  anchorX: number;
  anchorZ: number;
  heightM: number;
}

export interface TallasenLayout {
  pitch: {
    index: number;
    centre: Vec2;
    along: Vec2;
    across: Vec2;
    /** +1 or −1: which side of the pitch (along `across`) the clubhouse, the entrance and the benches are on */
    mainSide: number;
    /** half the playing rectangle, out to the touchlines and goal lines (m) */
    halfLengthM: number;
    halfWidthM: number;
    /** half the rail's rectangle (m) */
    railHalfLengthM: number;
    railHalfWidthM: number;
  };
  /** the gap in the rail: on the rail, facing in */
  entrance: { x: number; z: number; h: number };
  /** `go tallasen`: in from the gap, facing the pitch */
  spot: { x: number; z: number; h: number };
  goals: Goal[];
  teamBenches: Box[];
  spectatorBenches: Box[];
  scoreboard: Board;
  sign: Board;
  /** the rail's panels between posts, each `lengthM` long along its local x */
  railPanels: Box[];
  railPosts: Vec2[];
  /** the rail's five runs end to end, for its solids: the main side's two either side of the gap, the far side, the ends */
  railRuns: [Vec2, Vec2][];
}

/** One prop round the pitch as a box, for the Rapier lab. */
export interface TallasenProp {
  kind: TallasenPropKind;
  x: number;
  z: number;
  rotationY: number;
  widthM: number;
  depthM: number;
  heightM: number;
  massKg: number;
}

/** three's rotation.y that turns a model's front (+z) along (dx, dz) */
const facing = (dx: number, dz: number) => Math.atan2(dx, dz);
/** the game's heading along (dx, dz): 0 north, π/2 east */
const heading = (dx: number, dz: number) => Math.atan2(dx, -dz);

/**
 * Which of the buildings beside the main pitch are still the ones meant: each by its index when its middle and area
 * still match the mapped building's, else null and a warning, so an OSM refresh that renumbers them leaves a house
 * undecorated rather than dressing the wrong one.
 */
export function tallasenBuildings(
  data: Pick<WorldData, 'b'>,
  warn: (message: string) => void,
): Record<TallasenBuilding, number | null> {
  const out = {} as Record<TallasenBuilding, number | null>;
  for (const [name, want] of Object.entries(BUILDINGS) as [TallasenBuilding, (typeof BUILDINGS)[TallasenBuilding]][]) {
    const b = data.b[want.index];
    const c = b && vertexCentre(b.p);
    const ok =
      !!c &&
      Math.hypot(c.x - want.x, c.z - want.z) < BUILDING_NEAR_M &&
      Math.abs(polygonArea(b.p) / want.areaM2 - 1) < BUILDING_AREA_SHARE;
    out[name] = ok ? want.index : null;
    if (!ok) warn(`Tallåsen: building ${want.index} is not the ${name} as mapped any more; left as it is`);
  }
  return out;
}

/** The rail's panels and posts along a run from a to b, a post at each end unless `ends` is false. */
function railRun(a: Vec2, b: Vec2, panels: Box[], posts: Vec2[], ends = true) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    len = Math.hypot(dx, dz),
    n = Math.max(1, Math.ceil(len / TALLASEN_RAIL.PANEL_MAX_M)),
    rotationY = Math.atan2(-dz, dx); // its local x along the run
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    panels.push({ x: a.x + dx * t, z: a.z + dz * t, rotationY, lengthM: len / n, depthM: TALLASEN_RAIL.BAR_M });
  }
  for (let k = ends ? 0 : 1; k <= (ends ? n : n - 1); k++) posts.push({ x: a.x + (dx * k) / n, z: a.z + (dz * k) / n });
}

/** Everything round Tallåsen's main pitch, laid out from its mapped outline; null when the data has no such pitch. */
export function tallasenLayout(data: Pick<WorldData, 'l'>): TallasenLayout | null {
  const main = pitches(data).find(
    p =>
      p.football &&
      p.sport === PitchSport.SOCCER &&
      data.l[p.index]!.k === LandUse.PITCH &&
      Math.hypot(p.centre.x - MAIN_PITCH_AT.x, p.centre.z - MAIN_PITCH_AT.z) < MAIN_PITCH_NEAR_M,
  );
  if (!main?.football) return null;
  const { centre, along, across } = main,
    f = main.football;
  const at = (u: number, v: number): Vec2 => ({
    x: centre.x + u * along.x + v * across.x,
    z: centre.z + u * along.z + v * across.z,
  });
  const local = (x: number, z: number) => {
    const dx = x - centre.x,
      dz = z - centre.z;
    return { u: dx * along.x + dz * along.z, v: dx * across.x + dz * across.z };
  };
  const halfL = Math.hypot(f.goals[0]!.x - centre.x, f.goals[0]!.z - centre.z),
    halfW = Math.abs(local(f.corners[0]!.x, f.corners[0]!.z).v),
    rL = halfL + TALLASEN_RAIL.END_OUT_M,
    rW = halfW + TALLASEN_RAIL.SIDE_OUT_M;
  const club = local(BUILDINGS.clubhouse.x, BUILDINGS.clubhouse.z),
    ms = club.v < 0 ? -1 : 1,
    clubEnd = club.u < 0 ? -1 : 1,
    gap = TALLASEN_ENTRANCE.GAP_M,
    gateU = Math.max(-rL + gap, Math.min(rL - gap, club.u));
  const inward = { x: -ms * across.x, z: -ms * across.z },
    faceIn = facing(inward.x, inward.z);

  const gate = at(gateU, ms * rW),
    spot = at(gateU, ms * (rW - TALLASEN_ENTRANCE.SPOT_IN_M));

  const goals: Goal[] = f.goals.map(g => {
    const fx = Math.sin(g.h),
      fz = -Math.cos(g.h);
    return {
      x: g.x - (fx * f.goal.depth) / 2,
      z: g.z - (fz * f.goal.depth) / 2,
      rotationY: -g.h, // its front (+z) out behind the goal line, as render/pitches.ts draws it
      widthM: f.goal.width,
      depthM: f.goal.depth,
      heightM: f.goal.height,
      h: g.h,
      anchorX: g.x,
      anchorZ: g.z,
    };
  });

  const T = TALLASEN_TEAM_BENCH;
  const teamBenches: Box[] = [-1, 1].map(s => ({
    ...at(s * T.FROM_HALFWAY_M, ms * (halfW + T.OUT_M)),
    rotationY: faceIn,
    lengthM: T.LENGTH_M,
    depthM: T.DEPTH_M,
  }));
  const S = TALLASEN_SPECTATOR_BENCH;
  const spectatorBenches: Box[] = S.ALONG_M.map(u => ({
    ...at(clubEnd * u, ms * (rW + S.OUT_M)),
    rotationY: faceIn,
    lengthM: S.LENGTH_M,
    depthM: S.DEPTH_M,
  }));
  const B = TALLASEN_SCOREBOARD;
  const scoreboard: Board = {
    ...at(-clubEnd * (rL + B.OUT_M), -ms * halfW * B.ACROSS_SHARE),
    rotationY: facing(clubEnd * along.x, clubEnd * along.z),
    widthM: B.WIDTH_M,
    depthM: B.DEPTH_M,
  };
  const G = TALLASEN_SIGN;
  const sign: Board = {
    ...at(gateU - clubEnd * (gap / 2 + G.WIDTH_M / 2 + 0.5), ms * (rW + G.OUT_M)),
    rotationY: facing(-inward.x, -inward.z), // read by those coming to the gate
    widthM: G.WIDTH_M,
    depthM: G.DEPTH_M,
  };

  const lo = Math.min(gateU - gap / 2, gateU + gap / 2),
    hi = Math.max(gateU - gap / 2, gateU + gap / 2);
  const railRuns: [Vec2, Vec2][] = [
    [at(-rL, ms * rW), at(lo, ms * rW)],
    [at(hi, ms * rW), at(rL, ms * rW)],
    [at(-rL, -ms * rW), at(rL, -ms * rW)],
    [at(-rL, -rW), at(-rL, rW)],
    [at(rL, -rW), at(rL, rW)],
  ];
  const railPanels: Box[] = [],
    railPosts: Vec2[] = [];
  for (const [k, [a, b]] of railRuns.entries()) railRun(a, b, railPanels, railPosts, k < 3); // the ends' corner posts are the sides'

  return {
    pitch: {
      index: main.index,
      centre,
      along,
      across,
      mainSide: ms,
      halfLengthM: halfL,
      halfWidthM: halfW,
      railHalfLengthM: rL,
      railHalfWidthM: rW,
    },
    entrance: { ...gate, h: heading(inward.x, inward.z) },
    spot: { ...spot, h: heading(inward.x, inward.z) },
    goals,
    teamBenches,
    spectatorBenches,
    scoreboard,
    sign,
    railPanels,
    railPosts,
    railRuns,
  };
}

/** A w (local x) by d (local z) rectangle about (x, z), turned as three's rotation.y turns a model: flat [x, z, ...]. */
function outline(x: number, z: number, w: number, d: number, rotationY: number) {
  const c = Math.cos(rotationY),
    s = Math.sin(rotationY),
    p: number[] = [];
  for (const [lx, lz] of [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ] as const)
    p.push(x + lx * c + lz * s, z - lx * s + lz * c);
  return p;
}

/** What a car, a player or a cat can't pass through round the main pitch: the goals, benches, boards and the rail's runs. */
export function tallasenSolids(layout: TallasenLayout): number[][] {
  const boxes = [...layout.teamBenches, ...layout.spectatorBenches];
  return [
    ...layout.goals.map(g => outline(g.x, g.z, g.widthM, g.depthM, g.rotationY)),
    ...boxes.map(b => outline(b.x, b.z, b.lengthM, b.depthM, b.rotationY)),
    ...[layout.scoreboard, layout.sign].map(b => outline(b.x, b.z, b.widthM, b.depthM, b.rotationY)),
    ...layout.railRuns.map(([a, b]) =>
      outline(
        (a.x + b.x) / 2,
        (a.z + b.z) / 2,
        Math.hypot(b.x - a.x, b.z - a.z),
        TALLASEN_RAIL.SOLID_M,
        Math.atan2(-(b.z - a.z), b.x - a.x),
      ),
    ),
  ];
}

/** Every prop round the main pitch as a box with its mass, for the Rapier lab: the goals, benches, boards and rail panels. */
export function tallasenProps(layout: TallasenLayout): TallasenProp[] {
  const K = TallasenPropKind;
  const box = (kind: TallasenPropKind, b: Box, heightM: number, massKg: number): TallasenProp => ({
    kind,
    x: b.x,
    z: b.z,
    rotationY: b.rotationY,
    widthM: b.lengthM,
    depthM: b.depthM,
    heightM,
    massKg,
  });
  const board = (kind: TallasenPropKind, b: Board, heightM: number, massKg: number): TallasenProp => ({
    kind,
    x: b.x,
    z: b.z,
    rotationY: b.rotationY,
    widthM: b.widthM,
    depthM: b.depthM,
    heightM,
    massKg,
  });
  return [
    ...layout.goals.map(g => board(K.GOAL, g, g.heightM, GOAL_MASS_KG)),
    ...layout.teamBenches.map(b => box(K.TEAM_BENCH, b, TALLASEN_TEAM_BENCH.HEIGHT_M, TALLASEN_TEAM_BENCH.MASS_KG)),
    ...layout.spectatorBenches.map(b =>
      box(K.SPECTATOR_BENCH, b, TALLASEN_SPECTATOR_BENCH.HEIGHT_M, TALLASEN_SPECTATOR_BENCH.MASS_KG),
    ),
    board(K.SCOREBOARD, layout.scoreboard, TALLASEN_SCOREBOARD.HEIGHT_M, TALLASEN_SCOREBOARD.MASS_KG),
    board(K.ENTRANCE_SIGN, layout.sign, TALLASEN_SIGN.HEIGHT_M, TALLASEN_SIGN.MASS_KG),
    ...layout.railPanels.map(p => box(K.RAIL_PANEL, p, TALLASEN_RAIL.HEIGHT_M, TALLASEN_RAIL.PANEL_MASS_KG)),
  ];
}

/** The props as the physics world takes them, each standing on the ground under its middle. */
export function tallasenSpecs(props: readonly TallasenProp[], groundAt: (x: number, z: number) => number): PropSpec[] {
  return props.map(({ kind: _kind, ...p }) => ({ ...p, baseY: groundAt(p.x, p.z) }));
}

/** Tallåsen's gateway: at the gap in the rail, facing the pitch. */
export function tallasenSite(layout: TallasenLayout): GatewaySite {
  return { gateway: gatewayById(GatewayId.TALLASEN)!, ...layout.entrance };
}
