// Tallåsen, Vrigstads IF's ground (#2530): where its pitches and courts lie. The club calls them the A-, B- and C-plan.
// The outlines are OpenStreetMap's; what lies inside them is hand-laid, since the map data keeps only that a pitch is
// one. Pure: no three.js. The markings, the props and the clubhouse are all placed in these frames.

/** A rectangle on the ground: its middle, its turn as a landmark's (radians, clockwise on the map), and its size. u runs along its width (east), v along its length (south) (m). */
export interface PitchFrame {
  x: number;
  z: number;
  angle: number;
  /** touchline to touchline (m) */
  widthM: number;
  /** goal line to goal line (m) */
  lengthM: number;
}

/** The A-plan, by the clubhouse: matches are played here. Its lines run 2 m inside the mown grass. */
export const A_PLAN: PitchFrame = { x: 481.6, z: 216.4, angle: 0.096, widthM: 66, lengthM: 105 };
/** The B-plan, in the clearing in the wood to the south-east. */
export const B_PLAN: PitchFrame = { x: 617.6, z: 328.6, angle: 0.058, widthM: 64, lengthM: 100 };
/** The C-plan, the small one by the entrance on Industrigatan. */
export const C_PLAN: PitchFrame = { x: 431.2, z: 165.3, angle: 0.096, widthM: 27, lengthM: 58 };
export const FOOTBALL_PITCHES = [A_PLAN, B_PLAN, C_PLAN] as const;

/** The two fenced courts of artificial grass, side by side, where OSM still has a clay tennis court. */
export const COURTS: readonly PitchFrame[] = [
  { x: 534.6, z: 285.5, angle: 0.1, widthM: 15.5, lengthM: 34 },
  { x: 552.6, z: 287.3, angle: 0.1, widthM: 15.5, lengthM: 34 },
];
/** The boules court's sand, south of the A-plan. */
export const BOULES: PitchFrame = { x: 484.1, z: 283.7, angle: -0.12, widthM: 15.6, lengthM: 12.6 };

/** The world point at (u, v) from a pitch's middle. */
export function pitchPoint({ x, z, angle }: PitchFrame, u: number, v: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: x + u * c - v * s, z: z + u * s + v * c };
}

/** The courts' small goals stand this far from the middle, one at each end (m). */
export const COURT_GOAL_M = 14.9;
/** The rail round the A-plan: how far it stands from the pitch's middle, across and along (m). */
export const A_RAIL = { u: 36, v: 57 } as const;
/** The line of the chain-link fence along Industrigatan, its middle where the way in crosses it; its width is what the entrance takes (m). */
export const STREET_FENCE: PitchFrame = { x: 450, z: 133.1, angle: 0.111, widthM: 15, lengthM: 0 };
/** Where the A-plan's team shelters stand, on the side across from the clubhouse. */
export const SHELTERS_V = [-12.3, 3.3] as const;
