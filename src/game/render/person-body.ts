// How a person's body is put together, as plain data (#859): a list of parts that each turn about a pivot, made of
// boxes painted in the slots of a look rather than in colours, so one plan dresses anyone. The box person every
// pedestrian is today is the first plan; the village's drafted people (#1025) become plans of the same shape, with more
// parts (the poses spec's seven limbs). Drawn as separate meshes (personParts in models.ts) or, for a crowd, as one
// instanced mesh per part and slot, coloured per person.
import { type BoxPart, type Taper, withTaper } from '#game/box-part';

/** The slots of a person's look a box is painted in. Skin is everyone's; the rest are their clothes and hair. */
export const LookSlot = { SHIRT: 'shirt', PANTS: 'pants', HAIR: 'hair', SKIN: 'skin' } as const;
export type LookSlot = (typeof LookSlot)[keyof typeof LookSlot];
/** A colour for each slot. */
export type Paint = Record<LookSlot, string>;

/** A colour of a box's own (sRGB, `#rrggbb`), which no look changes: a badge, a camo patch, a strap. */
export type OwnColour = `#${string}`;
/**
 * One box of a part: its size, its centre from the part's pivot (m), what it's painted in: a slot of the look, or a
 * colour of its own, and a taper, if it narrows (src/game/box-part.ts). The instanced crowd (instanced-crowd.ts) draws
 * only plain slot boxes, so a plan for the crowd keeps to those.
 */
export type BodyBox = readonly [
  sx: number,
  sy: number,
  sz: number,
  x: number,
  y: number,
  z: number,
  paint: LookSlot | OwnColour,
  taper?: Taper,
];

/** The parts a body can have. Kebab-case: they're read as names in the workbench and the poses. */
export const BodyPartName = {
  BODY: 'body',
  LEFT_ARM: 'left-arm',
  RIGHT_ARM: 'right-arm',
  LEFT_LEG: 'left-leg',
  RIGHT_LEG: 'right-leg',
} as const;
export type BodyPartName = (typeof BodyPartName)[keyof typeof BodyPartName];

/** Boxes that move together, turning about `pivot` (m, from the body's feet), as a leg turns at the hip. */
export interface BodyPart {
  name: BodyPartName;
  pivot: readonly [x: number, y: number, z: number];
  boxes: readonly BodyBox[];
}
export type BodyPlan = readonly BodyPart[];

/**
 * The box person: a body with its head and hair, two arms that hang from the shoulder and two legs that swing from
 * the hip, 1.83 m to the top of the hair, facing −z.
 */
export const BOX_PERSON: BodyPlan = [
  {
    name: BodyPartName.BODY,
    pivot: [0, 0, 0],
    boxes: [
      [0.5, 0.65, 0.28, 0, 1.13, 0, LookSlot.SHIRT],
      [0.27, 0.27, 0.27, 0, 1.62, 0, LookSlot.SKIN],
      [0.29, 0.1, 0.29, 0, 1.78, 0, LookSlot.HAIR],
    ],
  },
  { name: BodyPartName.LEFT_ARM, pivot: [-0.33, 1.42, 0], boxes: [[0.14, 0.6, 0.16, 0, -0.3, 0, LookSlot.SHIRT]] },
  { name: BodyPartName.RIGHT_ARM, pivot: [0.33, 1.42, 0], boxes: [[0.14, 0.6, 0.16, 0, -0.3, 0, LookSlot.SHIRT]] },
  { name: BodyPartName.LEFT_LEG, pivot: [-0.13, 0.8, 0], boxes: [[0.19, 0.8, 0.21, 0, -0.4, 0, LookSlot.PANTS]] },
  { name: BodyPartName.RIGHT_LEG, pivot: [0.13, 0.8, 0], boxes: [[0.19, 0.8, 0.21, 0, -0.4, 0, LookSlot.PANTS]] },
];

/**
 * The box person in swimwear (#2602): bare arms, and bare legs below trunks a hand's breadth long, as look-body.ts's
 * shorts are cut. The torso is the shirt: a swimsuit, with the trunks in its colour too, or bare in the skin's colour.
 */
export const SWIMMER: BodyPlan = BOX_PERSON.map(part => {
  const [[sx, sy, sz, x, , z]] = part.boxes;
  if (part.name === BodyPartName.LEFT_ARM || part.name === BodyPartName.RIGHT_ARM)
    return { ...part, boxes: part.boxes.map((b): BodyBox => [b[0], b[1], b[2], b[3], b[4], b[5], LookSlot.SKIN]) };
  if (part.name === BodyPartName.LEFT_LEG || part.name === BodyPartName.RIGHT_LEG)
    return {
      ...part,
      boxes: [
        [sx, 0.22, sz, x, -0.11, z, LookSlot.PANTS],
        [sx - 0.02, sy - 0.22, sz - 0.02, x, -0.22 - (sy - 0.22) / 2, z, LookSlot.SKIN],
      ],
    };
  return part;
});

/** From the shoulder down an arm to its elbow (m): halfway down the box person's 0.6 m arm. */
export const ELBOW_M = 0.3;

/**
 * An arm's boxes from its shoulder, cut at the elbow: the upper arm's, and the forearm's from the elbow, so a forearm
 * hung there bends the hand with it. A box across the elbow is cut in two; a tapered one, whose shape a cut would
 * change, goes whole to the side its middle is on.
 */
export function atElbow(arm: readonly BoxPart[]): { upper: BoxPart[]; forearm: BoxPart[] } {
  const upper: BoxPart[] = [],
    forearm: BoxPart[] = [],
    fromElbow = (b: BoxPart): BoxPart => {
      const moved = [...b] as BoxPart;
      moved[4] += ELBOW_M;
      return moved;
    };
  for (const b of arm) {
    const [sx, sy, sz, x, y, z, colour, taper] = b,
      top = y + sy / 2,
      bottom = y - sy / 2;
    if (taper || bottom >= -ELBOW_M || top <= -ELBOW_M) {
      if (y >= -ELBOW_M) upper.push(b);
      else forearm.push(fromElbow(b));
      continue;
    }
    upper.push([sx, top + ELBOW_M, sz, x, (top - ELBOW_M) / 2, z, colour]);
    forearm.push(fromElbow([sx, -ELBOW_M - bottom, sz, x, (bottom - ELBOW_M) / 2, z, colour]));
  }
  return { upper, forearm };
}

/** The part called `name` in `plan`; the box person has every part this game's code asks for. */
export function partOf(plan: BodyPlan, name: BodyPartName): BodyPart {
  const part = plan.find(p => p.name === name);
  if (!part) throw new Error(`a body plan with no ${name}`);
  return part;
}

/**
 * The boxes of `parts` in `paint`'s colours, as boxGeo takes them: each part's boxes from its own pivot, or, with
 * `atPivot` false, moved by it, so parts that don't move (a pedestrian's arms) merge into one mesh with the body. A box
 * with a colour of its own keeps it.
 */
export function paintedBoxes(parts: readonly BodyPart[], paint: Paint, atPivot = true): BoxPart[] {
  return parts.flatMap(({ pivot: [px, py, pz], boxes }) =>
    boxes.map(([sx, sy, sz, x, y, z, colour, taper]): BoxPart => {
      const at = atPivot ? [x, y, z] : [x + px, y + py, z + pz];
      return withTaper([sx, sy, sz, at[0], at[1], at[2], isOwnColour(colour) ? colour : paint[colour]], taper);
    }),
  );
}
const isOwnColour = (paint: BodyBox[6]): paint is OwnColour => paint.startsWith('#');
