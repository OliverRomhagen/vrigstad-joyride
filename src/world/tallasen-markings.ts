// What lies on the ground at Tallåsen (#2530): mown grass, clay, sand, gravel and asphalt, and the white lines on them. Each is
// a strip, a line with a width, so the game's mesh, the minimap and the map page draw one list. Pure: no three.js.
import { A_PLAN, A_RAIL, B_PLAN, BOULES, C_PLAN, type PitchFrame, pitchPoint, TENNIS_COURT } from './tallasen';

export const GroundCover = {
  GRASS: 'grass',
  /** the bands mown the other way */
  GRASS_DARK: 'grass-dark',
  /** the tennis court's */
  CLAY: 'clay',
  SAND: 'sand',
  /** the way in and up to the cabin: old asphalt, worn grey */
  ASPHALT: 'asphalt',
  /** the run-up's reddish gravel, by the tennis court */
  RED_GRAVEL: 'red-gravel',
  TIMBER: 'timber',
  LINE: 'line',
} as const;
export type GroundCover = (typeof GroundCover)[keyof typeof GroundCover];

export interface GroundStrip {
  cover: GroundCover;
  /** its middle line in the world, flat [x, z, …] */
  p: readonly number[];
  widthM: number;
  /** its last point joins its first */
  closed?: true;
}

/** the covers' colours in the game, sRGB: the pitches' grass is the ground texture's, as mown both ways */
export const COVER_COLOUR: Record<GroundCover, string> = {
  [GroundCover.GRASS]: '#7fc264',
  [GroundCover.GRASS_DARK]: '#78b95e',
  [GroundCover.CLAY]: '#b56a4e',
  [GroundCover.SAND]: '#dccb9c',
  [GroundCover.ASPHALT]: '#868889',
  [GroundCover.RED_GRAVEL]: '#c9a48e',
  [GroundCover.TIMBER]: '#7a5c40',
  [GroundCover.LINE]: '#f7f7f0',
};

/** wider than the 0.12 m a real line may be, so it still reads across the pitch from a car */
export const LINE_M = 0.22;
const SPOT_M = 0.4;
const ARC_STEP_RAD = Math.PI / 24;

/** A size of pitch's markings (m), as the Laws of the Game give them. */
export interface PitchMarkings {
  circleM: number;
  /** the penalty area: how far in from the goal line, and how wide */
  areaM: readonly [number, number];
  spotM: number;
  /** the goal area, on a full-size pitch only, as the arc outside the penalty area is */
  goalAreaM?: readonly [number, number];
}
export const ELEVEN_A_SIDE: PitchMarkings = {
  circleM: 9.15,
  areaM: [16.5, 40.32],
  spotM: 11,
  goalAreaM: [5.5, 18.32],
};
export const SEVEN_A_SIDE: PitchMarkings = { circleM: 6, areaM: [7, 19], spotM: 7 };

type Drawn = { p: number[]; closed?: true; widthM?: number };
const arc = (u: number, v: number, r: number, from: number, to: number) => {
  const n = Math.ceil(Math.abs(to - from) / ARC_STEP_RAD);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [u + r * Math.cos(a), v + r * Math.sin(a)];
  }).flat();
};
const spot = (v: number): Drawn => ({ p: [-SPOT_M / 2, v, SPOT_M / 2, v], widthM: SPOT_M });

const inWorld = (f: PitchFrame, p: readonly number[]) =>
  p.flatMap((u, i) => (i % 2 ? [] : Object.values(pitchPoint(f, u, p[i + 1]))));
const lines = (f: PitchFrame, drawn: readonly Drawn[]): GroundStrip[] =>
  drawn.map(({ p, closed, widthM = LINE_M }) => ({ cover: GroundCover.LINE, p: inWorld(f, p), widthM, closed }));

/** The white lines of a football pitch. The outer lines are part of the pitch, so they lie just inside its size. */
export function footballLines(f: PitchFrame, { circleM, areaM, spotM, goalAreaM }: PitchMarkings): GroundStrip[] {
  const w = f.widthM / 2 - LINE_M / 2,
    l = f.lengthM / 2 - LINE_M / 2,
    drawn: Drawn[] = [
      { p: [-w, -l, w, -l, w, l, -w, l], closed: true },
      { p: [-w, 0, w, 0] },
      { p: arc(0, 0, circleM, 0, 2 * Math.PI).slice(0, -2), closed: true },
      spot(0),
    ];
  // in from each goal line: `side` is -1 at the north end
  for (const side of [-1, 1]) {
    const area = ([deepM, wideM]: readonly [number, number]): Drawn => {
      const v = side * (l - deepM);
      return { p: [-wideM / 2, side * l, -wideM / 2, v, wideM / 2, v, wideM / 2, side * l] };
    };
    drawn.push(area(areaM), spot(side * (l - spotM)));
    if (goalAreaM) {
      const half = Math.acos((areaM[0] - spotM) / circleM),
        toMiddle = (-side * Math.PI) / 2;
      drawn.push(area(goalAreaM), { p: arc(0, side * (l - spotM), circleM, toMiddle - half, toMiddle + half) });
    }
    for (const across of [-1, 1]) {
      const inward = Math.atan2(-side, -across);
      drawn.push({ p: arc(across * w, side * l, 1, inward - Math.PI / 4, inward + Math.PI / 4) });
    }
  }
  return lines(f, drawn);
}

/** a tennis court (m): the doubles court, the singles' sidelines, and the service lines either side of the net */
const TENNIS = { lengthM: 23.77, widthM: 10.97, singlesM: 8.23, serviceM: 6.4 } as const;
export function tennisLines(f: PitchFrame): GroundStrip[] {
  const { lengthM, widthM, singlesM, serviceM } = TENNIS,
    l = lengthM / 2,
    w = widthM / 2,
    s = singlesM / 2;
  return lines(f, [
    { p: [-w, -l, w, -l, w, l, -w, l], closed: true },
    { p: [-s, -l, -s, l] },
    { p: [s, -l, s, l] },
    { p: [-s, -serviceM, s, -serviceM] },
    { p: [-s, serviceM, s, serviceM] },
    { p: [0, -serviceM, 0, serviceM] },
  ]);
}

/** A frame's whole ground. */
const cover = (kind: GroundCover, f: PitchFrame): GroundStrip => ({
  cover: kind,
  p: inWorld(f, [0, -f.lengthM / 2, 0, f.lengthM / 2]),
  widthM: f.widthM,
});
const MOWN_BAND_M = 5.5;
/** The bands a pitch is mown in, across it, one the darker way and the next the lighter. */
function mown(f: PitchFrame, marginM: number): GroundStrip[] {
  const half = f.lengthM / 2 + marginM,
    n = Math.round((2 * half) / MOWN_BAND_M);
  return Array.from({ length: n }, (_, i) => ({
    cover: i % 2 ? GroundCover.GRASS_DARK : GroundCover.GRASS,
    p: inWorld(f, [0, -half + (2 * half * i) / n, 0, -half + (2 * half * (i + 1)) / n]),
    widthM: f.widthM + 2 * marginM,
  }));
}

/** the run-up east of the tennis court, and the open gravel at its south end, by Esri's and Google's aerial photos */
const RUN_UP: PitchFrame = { x: 568, z: 290, angle: 0.07, widthM: 8.5, lengthM: 45 };
const GRAVEL_YARD: PitchFrame = { x: 557, z: 316, angle: 0.1, widthM: 27, lengthM: 9 };
const timberRound = (f: PitchFrame): GroundStrip => {
  const u = f.widthM / 2,
    v = f.lengthM / 2;
  return { cover: GroundCover.TIMBER, p: inWorld(f, [-u, -v, u, -v, u, v, -u, v]), widthM: 0.2, closed: true };
};

/** the way in from Industrigatan, by photos: asphalt right up to the A-plan's rail, narrower past the clubhouse's front (m) */
const PATH_M = 4.1,
  PATH_BY_CLUB_M = 3,
  CLUB_FROM_V = -8;
/** the path's middle where it is `widthM` wide, across the A-plan's frame */
const pathU = (widthM: number) => -A_RAIL.u - widthM / 2;
const ASPHALT: readonly GroundStrip[] = [
  { p: inWorld(A_PLAN, [pathU(PATH_M), -86, pathU(PATH_M), CLUB_FROM_V]), widthM: PATH_M },
  { p: inWorld(A_PLAN, [pathU(PATH_BY_CLUB_M), CLUB_FROM_V, pathU(PATH_BY_CLUB_M), 22]), widthM: PATH_BY_CLUB_M },
  // the apron along the street, before the gate
  { p: inWorld(A_PLAN, [-46, -81.5, -32, -81.5]), widthM: 6 },
  // the branch up the slope, round the clubhouse's north side to the cabin
  {
    p: [
      443.5, 199, 440, 199.7, 436.6, 200.9, 433.5, 202.4, 431, 204.4, 429, 207.2, 427.4, 210.6, 426.2, 214.4, 425.4,
      219, 425.2, 223.5,
    ],
    widthM: 2.6,
  },
].map(s => ({ ...s, cover: GroundCover.ASPHALT }));

/** The ground itself, at one height: only strips of one cover overlap. */
export const TALLASEN_GROUND: readonly GroundStrip[] = [
  ...mown(A_PLAN, 1.9),
  ...mown(B_PLAN, 2.5),
  ...mown(C_PLAN, 0.9),
  cover(GroundCover.CLAY, TENNIS_COURT),
  cover(GroundCover.SAND, BOULES),
  cover(GroundCover.RED_GRAVEL, RUN_UP),
  cover(GroundCover.RED_GRAVEL, GRAVEL_YARD),
  ...ASPHALT,
];
/** What is laid or painted on it: the lines, the sand to jump into and the timber round the boules court. */
export const TALLASEN_MARKINGS: readonly GroundStrip[] = [
  ...footballLines(A_PLAN, ELEVEN_A_SIDE),
  ...footballLines(B_PLAN, ELEVEN_A_SIDE),
  ...footballLines(C_PLAN, SEVEN_A_SIDE),
  ...tennisLines(TENNIS_COURT),
  timberRound(BOULES),
  { cover: GroundCover.SAND, p: inWorld(RUN_UP, [0, 12, 0, 20]), widthM: 3 },
];
