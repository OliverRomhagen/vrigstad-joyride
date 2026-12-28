// The people, cats and street things the game builds from boxes rather than loads from a model file are lists of these.
// Plain data, so rules can describe a model and the wiki can read one; render/models.ts's boxGeo turns a list into geometry.

/** The face of a box a taper narrows: the side it points to, along an axis of the model (x, y or z), + or −. */
export const TaperTo = {
  X_PLUS: '+x',
  X_MINUS: '-x',
  UP: '+y',
  DOWN: '-y',
  Z_PLUS: '+z',
  Z_MINUS: '-z',
} as const;
export type TaperTo = (typeof TaperTo)[keyof typeof TaperTo];

/** The axis each tip face is across (0, 1, 2 for x, y, z) and which way along it (1 or −1). */
export const TAPER_AXIS: Record<TaperTo, readonly [axis: number, sign: number]> = {
  [TaperTo.X_PLUS]: [0, 1],
  [TaperTo.X_MINUS]: [0, -1],
  [TaperTo.UP]: [1, 1],
  [TaperTo.DOWN]: [1, -1],
  [TaperTo.Z_PLUS]: [2, 1],
  [TaperTo.Z_MINUS]: [2, -1],
};

/**
 * A box narrowed towards one face, its tip, and that face shifted: a tuft of fur, a brow, a beard, still a box's 8
 * corners and 12 triangles, so it costs what a box does and the ink outlines it as one shape. `tip` is the tip face's
 * size as a share of the box's, along the two other axes in x, y, z order (for UP: x, then z); keep each at 0.25 or more,
 * as a point gives triangles with no area and stray ink. `lean` (m) is added to the tip face's corners across the axis
 * (its part along the axis is left out: change the box's size for that): a tuft sweeping back, a whisker drooping.
 */
export interface Taper {
  to: TaperTo;
  tip: readonly [number, number];
  lean?: readonly [x: number, y: number, z: number];
}

/** One box of a model: its size and its centre, in metres, its colour (sRGB), and a taper, if it narrows. */
export type BoxPart = [
  sx: number,
  sy: number,
  sz: number,
  x: number,
  y: number,
  z: number,
  colour: string,
  taper?: Taper,
];

const MIRRORED_TO: Record<TaperTo, TaperTo> = {
  [TaperTo.X_PLUS]: TaperTo.X_MINUS,
  [TaperTo.X_MINUS]: TaperTo.X_PLUS,
  [TaperTo.UP]: TaperTo.UP,
  [TaperTo.DOWN]: TaperTo.DOWN,
  [TaperTo.Z_PLUS]: TaperTo.Z_PLUS,
  [TaperTo.Z_MINUS]: TaperTo.Z_MINUS,
};

/** A taper as seen in a mirror across x = 0: pointing the other way along x, and leaning the other way. */
export function mirroredTaper(t: Taper): Taper {
  return {
    to: MIRRORED_TO[t.to],
    tip: t.tip,
    ...(t.lean && { lean: [-t.lean[0], t.lean[1], t.lean[2]] as const }),
  };
}
