// What stands round Tallåsen's pitches and courts (#2530): goals, corner flags, the rail, the team shelters, benches,
// the courts' nets and fences. Placed by hand in the pitches' own frames (src/world/tallasen.ts), as overrides are:
// nothing generated goes on top of them, and an override can move or remove one by its id. Pure: no three.js.
import { LandUse, type WorldData } from '#world/data';
import { pointInPolygon } from '#world/polygon';
import {
  A_PLAN,
  A_RAIL,
  B_PLAN,
  C_PLAN,
  COURT_GOAL_M,
  COURTS,
  type PitchFrame,
  pitchPoint,
  SHELTERS_V,
} from '#world/tallasen';
import { FURNITURE, type FurnitureKind, GOAL, type GoalSize, PITCH_PANEL_M, SHELTER, SMALL_GOAL } from './definitions';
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
  east: [[SHELTERS_V[0] - SHELTER.widthM / 2, SHELTERS_V[1] + SHELTER.widthM / 2]],
  /** by the way in from Industrigatan */
  north: [[-33, -27]],
  /** by the boules court and the courts */
  south: [[24, 30]],
} as const;
/** benches along the clubhouse side, outside the rail, on either side of its opening */
const BENCHES_V = [-27, -21, -15, 31, 37] as const;
const BENCH_OUT_M = 0.8;
/** the courts' fence: a whole number of panels each way, inside the court's frame (m) */
const COURT_FENCE = { u: 7.5, v: 16.5 } as const;
/** the way in to each court, at its south-east corner, beside the goal */
const COURT_GATE = [[4.5, 7.5]] as const;

/** Everything that stands there, or nothing in a world without the A-plan. */
export function tallasenFurniture(data: Pick<WorldData, 'l'>): FurniturePlacement[] {
  if (!data.l.some(l => l.k === LandUse.PITCH && pointInPolygon(l.p, A_PLAN.x, A_PLAN.z))) return [];
  const out: FurniturePlacement[] = [];
  const put = (kind: FurnitureKind, name: string, f: PitchFrame, u: number, v: number, facing: Facing) =>
    out.push({
      id: `${OVERRIDE_PREFIX}tallasen-${name}`,
      kind,
      modelId: FURNITURE[kind].modelId,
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
  /** panels end to end along a side of a frame, `at` from its middle, but for the gaps */
  const panels = (
    kind: 'pitch-rail' | 'court-fence',
    name: string,
    f: PitchFrame,
    halfM: number,
    gaps: readonly (readonly [number, number])[],
    spot: (s: number) => [u: number, v: number],
    facing: Facing,
  ) => {
    const n = Math.floor((2 * halfM) / PITCH_PANEL_M);
    for (let i = 0; i < n; i++) {
      const s = (i - (n - 1) / 2) * PITCH_PANEL_M;
      if (gaps.some(([from, to]) => s + PITCH_PANEL_M / 2 > from + 0.01 && s - PITCH_PANEL_M / 2 < to - 0.01)) continue;
      put(kind, `${name}-${i}`, f, ...spot(s), facing);
    }
  };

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

  SHELTERS_V.forEach((v, i) => {
    put('team-shelter', `shelter-${i}`, A_PLAN, A_RAIL.u + SHELTER.depthM / 2, v, Facing.WEST);
  });
  panels('pitch-rail', 'rail-west', A_PLAN, A_RAIL.v, RAIL_GAPS.west, s => [-A_RAIL.u, s], Facing.EAST);
  panels('pitch-rail', 'rail-east', A_PLAN, A_RAIL.v, RAIL_GAPS.east, s => [A_RAIL.u, s], Facing.WEST);
  panels('pitch-rail', 'rail-north', A_PLAN, A_RAIL.u, RAIL_GAPS.north, s => [s, -A_RAIL.v], Facing.SOUTH);
  panels('pitch-rail', 'rail-south', A_PLAN, A_RAIL.u, RAIL_GAPS.south, s => [s, A_RAIL.v], Facing.NORTH);
  BENCHES_V.forEach((v, i) => {
    put('bench', `bench-${i}`, A_PLAN, -A_RAIL.u - BENCH_OUT_M, v, Facing.EAST);
  });

  COURTS.forEach((f, i) => {
    const name = `court-${i}`,
      { u, v } = COURT_FENCE;
    goals('small-goal', SMALL_GOAL, name, f, COURT_GOAL_M);
    put('tennis-net', `${name}-net`, f, 0, 0, Facing.SOUTH);
    panels('court-fence', `${name}-west`, f, v, [], s => [-u, s], Facing.EAST);
    panels('court-fence', `${name}-east`, f, v, [], s => [u, s], Facing.WEST);
    panels('court-fence', `${name}-north`, f, u, [], s => [s, -v], Facing.SOUTH);
    panels('court-fence', `${name}-south`, f, u, COURT_GATE, s => [s, v], Facing.NORTH);
  });
  return out;
}
