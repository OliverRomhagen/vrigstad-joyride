// The village's drafted people (docs/plans/npc-drafts/), as the game builds them (#1520): one builder for the game and
// the drafts' workbench, so a person looks the same in both. A person moves in here from the drafts once the game needs
// them; until then the workbench builds them from its own data with this. Plain data and functions:
// render/cast-mesh.ts turns a person into a mesh. Metres, feet at y = 0, the face looking along +z, as the drafts draw
// them.
import { SKIN, SKIN_DARK } from '#game/appearance-colours';
import { type BoxPart, mirroredTaper, TAPER_AXIS, TaperTo, withTaper } from '#game/box-part';

/** The ink's black, for eyes and small dark parts: cloth never goes this dark (DARK_FLOOR). */
export const INK = '#1d1d1d';
/** A hand and a nose, a shade darker than the face, so a hand stops reading as a loaf. */
export const SKIN_SHADE = '#cf9f7c';
/** The dark skin's hand and nose (SKIN_DARK, src/game/appearance-colours.ts); skin varies per person, never per family. */
export const SKIN_DARK_SHADE = '#74482e';

/** The glint in an eye (#2782): white, so a face shows where the light lands on it. */
export const GLINT = '#ffffff';
// A glint is a square on the eye's upper side, the same side on both eyes, as one light would put it. It stays inside
// the eye, with at least a tenth of the eye's size to spare at each edge, so no side of it lies flush with the eye's.
const GLINT_ACROSS = 0.35, // its width at most, as a share of the eye's width
  GLINT_UP = 0.4, // and at most as a share of the eye's height
  GLINT_OFF = 0.2, // its middle off the eye's, sideways and up, as a share of the eye's size
  GLINT_DEPTH_M = 0.006, // how thick it is: standing out past a cat's slit, which stands 3 mm off its eye
  GLINT_BURY_M = 0.0005; // how far its back sinks into the eye, so no face of it lies on the eye's

/**
 * The glint on `eye`, a box whose front faces `to` (any way but up or down): offset to the +x side, or +z on an eye
 * looking along x, and up.
 */
export function eyeGlint(eye: Readonly<BoxPart>, to: TaperTo): BoxPart {
  const [axis, sign] = TAPER_AXIS[to],
    side = axis === 0 ? 2 : 0,
    size = eye.slice(0, 3) as number[],
    mid = eye.slice(3, 6) as number[],
    g = Math.min(GLINT_ACROSS * size[side]!, GLINT_UP * size[1]!),
    box = [0, 0, 0];
  box[side] = box[1] = g;
  box[axis] = GLINT_DEPTH_M;
  mid[side]! += GLINT_OFF * size[side]!;
  mid[1]! += GLINT_OFF * size[1]!;
  mid[axis]! += sign * (size[axis]! / 2 + GLINT_DEPTH_M / 2 - GLINT_BURY_M);
  return [box[0]!, box[1]!, box[2]!, mid[0]!, mid[1]!, mid[2]!, GLINT];
}

/** A box and its mirror image across x = 0: a pair of arms, of eyes, of shoes. */
export const mirrored = (p: BoxPart): BoxPart[] => [
  p,
  withTaper([p[0], p[1], p[2], -p[3], p[4], p[5], p[6]], p[7] && mirroredTaper(p[7])),
];

/** A person's boxes: the legs hang from `hipY` at ±`legX`, their boxes measured down from the hip, so a walk can swing
 * them; everything else is the body. */
export interface CastBody {
  hipY: number;
  legX: number;
  leg: BoxPart[];
  /** Boxes on one leg only, measured as `leg`'s, such as a patch on a knee: the +x leg is the person's left, as they
   * face +z. */
  leftLeg?: BoxPart[];
  rightLeg?: BoxPart[];
  /** Arms that hang free from the shoulders, so a walk can swing them as it does the legs: their boxes measured down from
   * the shoulder, at ±`x`. Left out where the arms are part of the body, crossed or holding something. */
  arms?: { shoulderY: number; x: number; arm: BoxPart[] };
  body: BoxPart[];
}

/** A face, from the one kit every head shares (faceParts): what this person's has, and how it sits. */
export interface FaceKit {
  brow?: string; // the brows' colour, the hair's; none without one
  browH?: number; // thickness, m: 0.025; bushier is thicker
  browW?: number; // width, a share of the head's: 0.22
  browDy?: number; // m: below 0, both sit low over the eyes
  browCock?: number; // m: raises the right brow (+x) alone
  eyes?: boolean; // false where something covers them
  nose?: boolean; // false where something covers it
  eyeH?: number; // a share of the eye's height: 0.5 is a squint
  glasses?: string; // a rim across the tops of both eyes, in this colour
  mouth?: [w: number, h: number, dx: number]; // shares of the head's width and height, and a shift sideways
  mouthColour?: string; // the mouth's, or the smile line's
  teeth?: boolean; // a cream plate in the mouth: a grin
  shade?: string; // the nose, a shade darker than the skin
  smile?: boolean; // false where a beard, a moustache or a bored face is the character; the smile line is the default
}

/** Wear and dirt, painted into the vertex colours once (render/cast-mesh.ts). */
export interface Grime {
  mudM: number; // how high the mud reaches, m
  mud: number; // how strongly, 0 to 1
  wear: number; // how far a face's shade wanders, 0 to 1
}

/** One drafted person, as the builder takes them. */
export interface CastPerson {
  /** Kebab-case, the drafts' name for them. Its length, not the id itself, seeds the grime, so people whose ids are as
   * long wear the same pattern; it stays the length for now because the workbench's drafts were painted that way, and
   * a person should wear the same in the game and the workbench. */
  id: string;
  body: CastBody;
  /** The head's box, as in the body, for the face to be sized from. */
  head: BoxPart;
  face: FaceKit | null; // null where something else is the face: a balaclava's slit
  grime: Grime;
  /** The family's colour round the bottom of each shoe, if they have one. */
  sole?: string;
}

// ---------- the cast's shared refinements ----------
// From the art-director agent's review (docs/plans/npc-drafts/review.md), the ones that cost nothing per frame:
// - mitten hands: a hand is at most 11 × 12 × 10 cm and a shade darker than the face, so it stops reading as a loaf;
// - no large dark area darker than DARK_FLOOR, so cloth stays off the ink's black (the eyes and small parts keep theirs);
// - a sole stripe in each family's colour, as the EPA gang's green, which the chase camera sees from behind.
export const DARK_FLOOR = '#3a3d44';
const HAND_MAX_M = 0.15, // a skin box no bigger than this,
  HAND_OFF_M = 0.1, // and at least this far off the middle (the neck and the head sit at x = 0), is a hand
  MITTEN_M = [0.11, 0.12, 0.1] as const, // the most a hand is across, up and deep: the 11 × 12 × 10 cm above
  DARK_AREA_M = 0.1; // a box this big is an area the floor holds up; a smaller one keeps its colour

const rgb = (hex: string) => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16));
const luma = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const FLOOR_LUMA = luma(rgb(DARK_FLOOR));
const HAND_SHADE: Record<string, string> = { [SKIN]: SKIN_SHADE, [SKIN_DARK]: SKIN_DARK_SHADE };

/** A box as the cast's refinements leave it: a hand made a mitten, a large dark area lifted to DARK_FLOOR. */
export function refined(p: BoxPart): BoxPart {
  const [sx, sy, sz, x, y, z, colour] = p,
    big = Math.max(sx, sy, sz);
  // a hand: skin, off the middle, small; the neck and the head sit at x = 0, forearms are longer
  if (HAND_SHADE[colour] && Math.abs(x) >= HAND_OFF_M && big <= HAND_MAX_M)
    return withTaper(
      [Math.min(sx, MITTEN_M[0]), Math.min(sy, MITTEN_M[1]), Math.min(sz, MITTEN_M[2]), x, y, z, HAND_SHADE[colour]],
      p[7],
    );
  if (big >= DARK_AREA_M && colour.startsWith('#') && colour.length === 7) {
    const c = rgb(colour),
      l = luma(c);
    if (l < FLOOR_LUMA) {
      // lift it to the floor's lightness, keeping its hue: a near-black stays a dark grey, a navy a navy
      const k = l > 1 ? FLOOR_LUMA / l : 1,
        lifted = c.map(v => Math.min(255, Math.round(l > 1 ? v * k : FLOOR_LUMA)));
      return withTaper([sx, sy, sz, x, y, z, `#${lifted.map(v => v.toString(16).padStart(2, '0')).join('')}`], p[7]);
    }
  }
  return p;
}

/** A 2.5 cm band round the bottom of each shoe (a box that reaches the ground), in the family's colour. */
const soleStripes = (legs: BoxPart[], colour: string | undefined): BoxPart[] =>
  colour
    ? legs
        .filter(p => p[4] - p[1] / 2 < 0.01)
        .map((p): BoxPart => [p[0] + 0.01, 0.025, p[2] + 0.01, p[3], 0.0125, p[5], colour])
    : [];

/** A pair of limbs, right (−x) then left (+x): `right`'s boxes at (−`x`, `y`) and `left`'s at (`x`, `y`), from their own
 * space, measured from the hip or the shoulder, into the body's. */
const pairAt = (x: number, y: number, right: BoxPart[], left: BoxPart[]): [right: BoxPart[], left: BoxPart[]] => [
  right.map(p => withTaper([p[0], p[1], p[2], p[3] - x, p[4] + y, p[5], p[6]], p[7])),
  left.map(p => withTaper([p[0], p[1], p[2], p[3] + x, p[4] + y, p[5], p[6]], p[7])),
];

/** The two legs of a body, each at its side of the hip: its boxes in the body's own space. */
const legsOf = (b: CastBody) =>
  pairAt(b.legX, b.hipY, [...b.leg, ...(b.rightLeg ?? [])], [...b.leg, ...(b.leftLeg ?? [])]);

/** The two arms of a body, each at its shoulder: its boxes in the body's own space. Both empty where it has no free arms. */
const armsOf = ({ arms }: CastBody) =>
  arms ? pairAt(arms.x, arms.shoulderY, arms.arm, arms.arm) : pairAt(0, 0, [], []);

// ---------- faces ----------
// One kit for every head, sized from its box, so a new body gets a face with nothing placed by hand: two eyes, two
// brows and a nose; a mouth, glasses or a grin only where a person's character needs one. Flat 1 cm plates on the
// head's front (+z); the ink lines draw their edges, which is what makes a 4 cm eye read at 10 m. From the
// art-director agent's design.
const MOUTH = '#5a3a30'; // brown, never red: no red at a face or a neck beside the gegga

/** The boxes of face `f` on head `head`, facing +z. */
export function faceParts([w, h, d, x, y, z]: Readonly<BoxPart>, f: FaceKit): BoxPart[] {
  // a 1 cm plate centred half its depth out, so its back face lies on the head and nothing is buried: a buried edge
  // would draw its ink through the skin, as the ink is pulled a little towards the camera
  const front = z + d / 2 + 0.005,
    ex = x + 0.22 * w,
    ey = y + 0.08 * h,
    eh = 0.18 * h,
    parts: BoxPart[] = [];
  // eyes about 5 cm wide, so they carry a face further
  if (f.eyes !== false) {
    const eyes = mirrored([0.2 * w, eh * (f.eyeH ?? 1), 0.01, ex, ey, front, INK]);
    parts.push(...eyes, ...eyes.map(e => eyeGlint(e, TaperTo.Z_PLUS)));
  }
  if (f.glasses) parts.push([0.84 * w, 0.018, 0.01, x, ey + eh / 2, front + 0.004, f.glasses]);
  if (f.brow) {
    const bw = (f.browW ?? 0.22) * w,
      bh = f.browH ?? 0.025,
      by = y + 0.28 * h + 0.01 + (f.browDy ?? 0); // a centimetre up from the eyes: low flat brows make a cast that scowls
    parts.push([bw, bh, 0.01, -ex, by, front, f.brow], [bw, bh, 0.01, ex, by + (f.browCock ?? 0), front, f.brow]);
  }
  if (f.nose !== false) parts.push([0.18 * w, 0.2 * h, 0.05, x, y - 0.06 * h, front + 0.02, f.shade ?? SKIN_SHADE]); // the nose: the profile
  // warm by default: a smile line where no mouth is drawn, a frown or a squint only where a character needs it
  if (!f.mouth && f.smile !== false) parts.push([0.08, 0.015, 0.01, x, y - 0.27 * h, front, f.mouthColour ?? MOUTH]);
  if (f.mouth) {
    const [mw, mh, dx] = f.mouth,
      my = y - 0.27 * h;
    parts.push([mw * w, mh * h, 0.01, x + dx * w, my, front, f.mouthColour ?? MOUTH]);
    if (f.teeth)
      parts.push([0.86 * mw * w, 0.5 * mh * h, 0.01, x + dx * w, my + 0.15 * mh * h, front + 0.003, '#f2efe6']); // their top a tenth of the mouth under its top: closer, the two flicker seen from above
  }
  return parts;
}

/** A person's boxes as the builder draws them, in groups: the drafts' cut edges taper the body and legs apart. */
interface CastParts {
  body: BoxPart[];
  face: BoxPart[];
  legs: BoxPart[];
  soles: BoxPart[];
  /** The same legs and soles by leg, right (−x) then left (+x), for a walk that swings each: told apart by the leg
   * they belong to, not by where their boxes end up, which can be on the other side of x = 0 or on it */
  legSides: [right: BoxPart[], left: BoxPart[]];
  arms: BoxPart[];
  /** The same arms by arm, right (−x) then left (+x), as `legSides`; empty where the arms are part of the body */
  armSides: [right: BoxPart[], left: BoxPart[]];
}

/** Person `p`'s boxes, refined, with their face and sole stripes. */
export function castParts(p: CastPerson): CastParts {
  const [right, left] = legsOf(p.body).map(l => ({ legs: l.map(refined), soles: soleStripes(l, p.sole) })),
    [armRight, armLeft] = armsOf(p.body).map(a => a.map(refined));
  return {
    body: p.body.body.map(refined),
    face: p.face ? faceParts(p.head, p.face) : [],
    legs: [...right.legs, ...left.legs],
    soles: [...right.soles, ...left.soles],
    legSides: [
      [...right.legs, ...right.soles],
      [...left.legs, ...left.soles],
    ],
    arms: [...armRight, ...armLeft],
    armSides: [armRight, armLeft],
  };
}

/** Every box of `c`, in the order the builder draws them. */
export const allParts = (c: CastParts): BoxPart[] => [...c.body, ...c.face, ...c.legs, ...c.soles, ...c.arms];
