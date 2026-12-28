// Tallåsen, Vrigstads IF's ground (#2530): where its pitches and courts lie. The club calls them the A-, B- and C-plan.
// Where each lies, its turn and its size are measured off Lantmäteriet's orthophoto in Min karta (summer, the year
// unknown): the pitches by their painted corners, the rest by their edges. OpenStreetMap maps them too, but its outlines
// lie up to 3 m off what the photo shows here, though its roads and houses round about match it within about 1.5 m.
// Pure: no three.js. The markings, the props and the clubhouse are all placed in these frames.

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
export const A_PLAN: PitchFrame = { x: 484.1, z: 217.1, angle: 0.113, widthM: 64.9, lengthM: 104.1 };
/** The B-plan, in the clearing in the wood to the south-east. */
export const B_PLAN: PitchFrame = { x: 619.4, z: 329.6, angle: 0.063, widthM: 60, lengthM: 104 };
/** The C-plan, the small one by the entrance on Industrigatan. */
export const C_PLAN: PitchFrame = { x: 431.8, z: 164.4, angle: 0.108, widthM: 30.3, lengthM: 60.2 };
export const FOOTBALL_PITCHES = [A_PLAN, B_PLAN, C_PLAN] as const;

/**
 * The tennis court, orange clay to just past its fence. The photo's fence, 37.6 by 37.7 m, holds two courts of green
 * turf; the owner chose one of clay, so one court lies in the middle of it.
 */
export const TENNIS_COURT: PitchFrame = { x: 543.5, z: 284.6, angle: 0.095, widthM: 36.4, lengthM: 36.4 };
/** The boules court's sand, south of the A-plan. */
export const BOULES: PitchFrame = { x: 483.8, z: 285.4, angle: 0.005, widthM: 14.8, lengthM: 14.9 };

/** The world point at (u, v) from a pitch's middle. */
export function pitchPoint({ x, z, angle }: PitchFrame, u: number, v: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: x + u * c - v * s, z: z + u * s + v * c };
}

/** The rail round the A-plan: how far it stands from the pitch's middle, across and along (m). Across, as the photo shows it along the path, to a whole panel; along, a guess, which the photo doesn't show. */
export const A_RAIL = { u: 37.5, v: 57 } as const;
/**
 * The line of the chain-link fence along Industrigatan, its middle in the middle of the way in; its width is what the
 * entrance takes, the gate and the booth beside it and no more, so a car can't drive round the gate (m). The photo has
 * it at the street's edge; it runs along the mapped street, 0.6 m off it, since west of the gate the map's street lies
 * up to 2 m south of the photo's and the photo's line would cross it.
 */
export const STREET_FENCE: PitchFrame = { x: 456.0, z: 131.1, angle: 0.111, widthM: 9, lengthM: 0 };
/** Where the A-plan's team shelters stand, on the side across from the clubhouse: the south one as the photo shows it, the north one, under the trees' shade there, a guess. */
export const SHELTERS_V = [-6.2, 9.2] as const;
