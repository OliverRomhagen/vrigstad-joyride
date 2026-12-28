// What stands round Tallåsen's pitches and courts (#2530): goals, corner flags, the rail, the team shelters, benches,
// lamps, boards, the tennis court's net and the fences. The benches, the south shelter and the fences' lines are
// measured off Lantmäteriet's orthophoto in Min karta; the lamps, the boards and the rest are after photos from the
// ground. Placed by hand in the pitches' own frames (src/world/tallasen.ts), as overrides are:
// nothing generated goes on top of them, and an override can move or remove one by its id. Pure: no three.js.
import { LandUse, type WorldData } from '#world/data';
import { pointInPolygon } from '#world/polygon';
import {
  A_PLAN,
  A_RAIL,
  B_PLAN,
  C_PLAN,
  type PitchFrame,
  pitchPoint,
  SHELTERS_V,
  STREET_FENCE,
  TENNIS_COURT,
} from '#world/tallasen';
import {
  AD_BOARD_MODELS,
  FURNITURE,
  type FurnitureKind,
  type FurnitureModelId,
  GOAL,
  type GoalSize,
  PITCH_PANEL_M,
  SHELTER,
  SMALL_GOAL,
} from './definitions';
import { OVERRIDE_PREFIX } from './overrides';
import type { FurniturePlacement } from './placer';

/** which way a model's front, its +z, faces in a pitch's frame, as a turn from the frame's south (+v) (rad) */
const Facing = { SOUTH: 0, EAST: Math.PI / 2, NORTH: Math.PI, WEST: -Math.PI / 2 } as const;
type Facing = (typeof Facing)[keyof typeof Facing];

/** the rail's openings, from and to along the side they are in (m): a car fits through each */
export const RAIL_GAPS = {
  /** in front of the clubhouse, where the players walk out */
  west: [[3, 9]],
  /** the shelters stand in the rail's line */
  east: [[-9, 12]],
  /** by the way in from Industrigatan */
  north: [[-34.5, -28.5]],
  /** by the boules court and the tennis court */
  south: [[22.5, 28.5]],
} as const;
/** the row of benches on the path, right behind the rail, from the entrance to the clubhouse */
const BENCHES = { count: 8, fromV: -42, everyM: 5.85 } as const;
const BENCH_OUT_M = 0.8;
/** the lamps by the rail along the path, between two benches */
const LAMPS_V = [-33.2, -15.7] as const;
const LAMP_OUT_M = 0.45;
/** how far inside the rail the boards stand, and which stretches of the south and the east side they fill (m) */
const BOARD_IN_M = 0.7;
const BOARDS = {
  south: [
    [-33, -9],
    [-3, 21],
  ],
  east: [
    [-54, -12],
    [15, 54],
  ],
} as const;
/** the street fence's ends, along its line from the entrance (m): west by the car park, east where the street ends */
const STREET_FENCE_U = [-40.5, 58.5] as const;
/** the tennis court's fence: a whole number of panels each way, inside the court's frame (m) */
export const COURT_FENCE = { u: 18, v: 18 } as const;
/** the way in to the tennis court, in its south side, east of the middle: its ends on the panels' joins (m) */
export const COURT_GATE = [[3, 6]] as const;

/** Everything that stands there, or nothing in a world without the A-plan. */
export function tallasenFurniture(data: Pick<WorldData, 'l'>): FurniturePlacement[] {
  if (!data.l.some(l => l.k === LandUse.PITCH && pointInPolygon(l.p, A_PLAN.x, A_PLAN.z))) return [];
  const out: FurniturePlacement[] = [];
  const put = (
    kind: FurnitureKind,
    name: string,
    f: PitchFrame,
    u: number,
    v: number,
    facing: Facing,
    modelId: FurnitureModelId = FURNITURE[kind].modelId,
  ) =>
    out.push({
      id: `${OVERRIDE_PREFIX}tallasen-${name}`,
      kind,
      modelId,
      ...pitchPoint(f, u, v),
      rotationY: facing - f.angle,
      scale: 1,
      source: 'override',
    });
  /** one at each end, its posts on the line `lineM` from the middle, facing in */
  const goals = (
    kind: 'football-goal' | 'small-goal',
    { baseM }: GoalSize,
    name: string,
    f: PitchFrame,
    lineM: number,
  ) => {
    put(kind, `${name}-goal-north`, f, 0, -lineM - baseM / 2, Facing.SOUTH);
    put(kind, `${name}-goal-south`, f, 0, lineM + baseM / 2, Facing.NORTH);
  };
  /** panels end to end along a line of a frame, between two points on it, but for the gaps */
  const panels = (
    kind: 'pitch-rail' | 'court-fence' | 'ad-board',
    name: string,
    f: PitchFrame,
    [from, to]: readonly [number, number],
    gaps: readonly (readonly [number, number])[],
    spot: (s: number) => [u: number, v: number],
    facing: Facing,
    models: readonly FurnitureModelId[] = [FURNITURE[kind].modelId],
  ) => {
    const n = Math.round((to - from) / PITCH_PANEL_M);
    for (let i = 0; i < n; i++) {
      const s = from + (i + 0.5) * PITCH_PANEL_M;
      if (gaps.some(([a, b]) => s > a && s < b)) continue;
      put(kind, `${name}-${i}`, f, ...spot(s), facing, models[i % models.length]);
    }
  };
  const across = (halfM: number) => [-halfM, halfM] as const;

  goals('football-goal', GOAL, 'a', A_PLAN, A_PLAN.lengthM / 2);
  goals('football-goal', GOAL, 'b', B_PLAN, B_PLAN.lengthM / 2);
  goals('small-goal', SMALL_GOAL, 'c', C_PLAN, C_PLAN.lengthM / 2);
  for (const [name, f] of [
    ['a', A_PLAN],
    ['b', B_PLAN],
  ] as const)
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        put(
          'corner-flag',
          `${name}-flag-${v < 0 ? 'north' : 'south'}-${u < 0 ? 'west' : 'east'}`,
          f,
          (u * f.widthM) / 2,
          (v * f.lengthM) / 2,
          Facing.SOUTH,
        );
  // spare goals, parked beside the B-plan for the teams that train across it
  for (const [i, v] of [-14, 14].entries())
    put('football-goal', `b-spare-${i}`, B_PLAN, -B_PLAN.widthM / 2 - 1.6, v, Facing.EAST);

  // and two by the path, where it reaches the clubhouse, on the grass beside it
  put('football-goal', 'path-spare', A_PLAN, -42.7, -15, Facing.EAST, 'football-goal-green');
  put('small-goal', 'path-spare-small', A_PLAN, -45.6, -15, Facing.EAST);

  SHELTERS_V.forEach((v, i) => {
    put('team-shelter', `shelter-${i}`, A_PLAN, A_RAIL.u + SHELTER.depthM / 2, v, Facing.WEST);
  });
  panels('pitch-rail', 'rail-west', A_PLAN, across(A_RAIL.v), RAIL_GAPS.west, s => [-A_RAIL.u, s], Facing.EAST);
  panels('pitch-rail', 'rail-east', A_PLAN, across(A_RAIL.v), RAIL_GAPS.east, s => [A_RAIL.u, s], Facing.WEST);
  panels('pitch-rail', 'rail-north', A_PLAN, across(A_RAIL.u), RAIL_GAPS.north, s => [s, -A_RAIL.v], Facing.SOUTH);
  panels('pitch-rail', 'rail-south', A_PLAN, across(A_RAIL.u), RAIL_GAPS.south, s => [s, A_RAIL.v], Facing.NORTH);
  // a post of its own where the pipe ends: at each corner and either side of each gap
  for (const u of [-A_RAIL.u, A_RAIL.u])
    for (const v of [-A_RAIL.v, A_RAIL.v])
      put(
        'rail-post',
        `rail-corner-${v < 0 ? 'north' : 'south'}-${u < 0 ? 'west' : 'east'}`,
        A_PLAN,
        u,
        v,
        v < 0 ? Facing.SOUTH : Facing.NORTH,
      );
  const ends = (side: keyof typeof RAIL_GAPS, spot: (s: number) => [u: number, v: number], facing: Facing) => {
    RAIL_GAPS[side].flat().forEach((s, i) => {
      put('rail-post', `rail-${side}-end-${i}`, A_PLAN, ...spot(s), facing);
    });
  };
  ends('west', s => [-A_RAIL.u, s], Facing.EAST);
  ends('east', s => [A_RAIL.u, s], Facing.WEST);
  ends('north', s => [s, -A_RAIL.v], Facing.SOUTH);
  ends('south', s => [s, A_RAIL.v], Facing.NORTH);
  for (let i = 0; i < BENCHES.count; i++)
    put(
      'bench',
      `bench-${i}`,
      A_PLAN,
      -A_RAIL.u - BENCH_OUT_M,
      BENCHES.fromV + i * BENCHES.everyM,
      Facing.EAST,
      'bench-brown',
    );
  LAMPS_V.forEach((v, i) => {
    put('street-lamp', `lamp-${i}`, A_PLAN, -A_RAIL.u - LAMP_OUT_M, v, Facing.WEST);
  });
  BOARDS.south.forEach((part, i) => {
    panels(
      'ad-board',
      `board-south-${i}`,
      A_PLAN,
      part,
      [],
      s => [s, A_RAIL.v - BOARD_IN_M],
      Facing.NORTH,
      AD_BOARD_MODELS,
    );
  });
  BOARDS.east.forEach((part, i) => {
    panels(
      'ad-board',
      `board-east-${i}`,
      A_PLAN,
      part,
      [],
      s => [A_RAIL.u - BOARD_IN_M, s],
      Facing.WEST,
      AD_BOARD_MODELS,
    );
  });

  // the chain-link along Industrigatan, open where the entrance stands
  const entrance = [across(STREET_FENCE.widthM / 2)];
  panels('court-fence', 'street-fence', STREET_FENCE, STREET_FENCE_U, entrance, s => [s, 0], Facing.NORTH, [
    'chain-link',
  ]);

  const { u, v } = COURT_FENCE,
    court = TENNIS_COURT;
  put('tennis-net', 'court-net', court, 0, 0, Facing.SOUTH);
  panels('court-fence', 'court-west', court, across(v), [], s => [-u, s], Facing.EAST);
  panels('court-fence', 'court-east', court, across(v), [], s => [u, s], Facing.WEST);
  panels('court-fence', 'court-north', court, across(u), [], s => [s, -v], Facing.SOUTH);
  panels('court-fence', 'court-south', court, across(u), COURT_GATE, s => [s, v], Facing.NORTH);
  return out;
}
