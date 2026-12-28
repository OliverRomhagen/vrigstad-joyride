// A look from the character builder (#18) as a box person: the box person's plan with its head, hair, cap and legs
// changed, the colours to paint it in, and how wide to draw it. The colours and shapes are placeholders, as the option
// lists are, until the wardrobe (#137) and the village's posable people (#1025) bring the real ones. The default look is
// the box person, in the player's old yellow shirt and blue jeans. With ?lab=characters it has a face (#2086).
import { SKIN, SKIN_DARK } from '#game/appearance-colours';
import { turnedTaper, withTaper } from '#game/box-part';
import { faceParts, SKIN_DARK_SHADE, SKIN_SHADE } from '#game/cast/body';
import { type Appearance, Bottom, Build, Face, Hair, Hat, Skin, Top } from '#game/sim/appearance';
import {
  BOX_PERSON,
  type BodyBox,
  BodyPartName,
  type BodyPlan,
  LookSlot,
  type OwnColour,
  type Paint,
  partOf,
} from './person-body';

const SKINS: Record<Appearance['skin'], string> = {
  [Skin.LIGHT]: '#f0cfb0',
  [Skin.MEDIUM]: SKIN,
  [Skin.DARK]: SKIN_DARK,
};
const TOPS: Record<Appearance['top'], string> = { [Top.TSHIRT]: '#f2c230', [Top.JACKET]: '#3d5a40' };
const BOTTOMS: Record<Appearance['bottom'], string> = { [Bottom.JEANS]: '#2b3a55', [Bottom.SHORTS]: '#6b5a3a' };
const HAIR_COLOUR = '#5a4632';
/** The nose, a shade darker than each skin, as the cast's are (cast/body.ts); the light one darkened as SKIN_SHADE is. */
const SKIN_SHADES: Record<Appearance['skin'], string> = {
  [Skin.LIGHT]: '#dcb392',
  [Skin.MEDIUM]: SKIN_SHADE,
  [Skin.DARK]: SKIN_DARK_SHADE,
};
/** The mouth where the cast's brown smile line sinks into the skin: darker on dark skin only. */
const MOUTHS: Partial<Record<Appearance['skin'], string>> = { [Skin.DARK]: '#3a2420' };
/** The brows, in the hair's colour except on dark skin, where that brown sits too near the skin to read. */
const BROWS: Partial<Record<Appearance['skin'], string>> = { [Skin.DARK]: '#2e2218' };
/** How wide each build is drawn, as a share of the box person's width. */
const WIDTHS: Record<Appearance['build'], number> = { [Build.SLIM]: 0.88, [Build.AVERAGE]: 1, [Build.BROAD]: 1.14 };

const [TORSO, HEAD, HAIR_TOP] = partOf(BOX_PERSON, BodyPartName.BODY).boxes;
const [LEG] = partOf(BOX_PERSON, BodyPartName.LEFT_LEG).boxes;
// m, from the feet, facing −z: a longer, narrower head under the same hair; long hair hangs down the back of the head
const LONG_HEAD: BodyBox = [0.25, 0.33, 0.27, 0, 1.59, 0, LookSlot.SKIN];
const HAIR_BACK: BodyBox = [0.29, 0.34, 0.08, 0, 1.6, 0.13, LookSlot.HAIR];
// a cap in the top's colour (a look has no slot of its own for it): its crown over the hair, its brim out over the face
const CAP: readonly BodyBox[] = [
  [0.31, 0.09, 0.31, 0, 1.85, 0, LookSlot.SHIRT],
  [0.31, 0.03, 0.14, 0, 1.81, -0.2, LookSlot.SHIRT],
];
/** The cap on `head` with no hair under it: both boxes lowered until the crown's bottom rests on the head's top. */
function capOnBald(head: BodyBox): BodyBox[] {
  const drop = CAP[0][4] - CAP[0][1] / 2 - (head[4] + head[1] / 2);
  return CAP.map(([w, h, d, x, y, z, paint, taper]): BodyBox => withTaper([w, h, d, x, y - drop, z, paint], taper));
}
// shorts: the leg in its pants to above the knee, bare below; from the hip, as the leg's own box is
const SHORTS_LEG: readonly BodyBox[] = [
  [0.19, 0.35, 0.21, 0, -0.175, 0, LookSlot.PANTS],
  [0.17, 0.45, 0.19, 0, -0.575, 0, LookSlot.SKIN],
];

/** The part of `head` that shows: from the shirt's top up to the hair's bottom, or to the head's own top when bald. */
function shownHead([w, h, d, x, y, z, paint]: BodyBox, hasHair: boolean): BodyBox {
  const bottom = Math.max(y - h / 2, TORSO[4] + TORSO[1] / 2),
    top = hasHair ? Math.min(y + h / 2, HAIR_TOP[4] - HAIR_TOP[1] / 2) : y + h / 2;
  return [w, top - bottom, d, x, (top + bottom) / 2, z, paint];
}

/** The face on the front of what shows of `head` (shownHead): the cast's face kit (faceParts in cast/body.ts) with brows
 * in the hair's colour, or darker on dark skin (BROWS), turned from the kit's facing (+z) to the box person's (−z). Its
 * boxes are merged into the body's mesh, so it costs no draw call, and first person hides it with the body. */
const faceOn = (head: BodyBox, look: Appearance): BodyBox[] =>
  faceParts(shownHead(head, look.hair !== Hair.BALD), {
    brow: BROWS[look.skin] ?? HAIR_COLOUR,
    shade: SKIN_SHADES[look.skin],
    mouthColour: MOUTHS[look.skin],
  }).map(
    // every colour the kit paints a face in is a hex of its own, which no look changes
    ([sx, sy, sz, x, y, z, colour, taper]): BodyBox =>
      withTaper([sx, sy, sz, -x, y, -z, colour as OwnColour], taper && turnedTaper(taper)),
  );

/** The plan, paint and width that draw `look`; `face` puts the face on (?lab=characters, given by the page). */
export function lookBody(look: Appearance, face: boolean): { plan: BodyPlan; paint: Paint; widthK: number } {
  const hair = look.hair === Hair.BALD ? [] : look.hair === Hair.LONG ? [HAIR_TOP, HAIR_BACK] : [HAIR_TOP],
    head = look.face === Face.LONG ? LONG_HEAD : HEAD,
    cap = look.hat !== Hat.CAP ? [] : look.hair === Hair.BALD ? capOnBald(head) : CAP,
    body = [TORSO, head, ...(face ? faceOn(head, look) : []), ...hair, ...cap],
    leg = look.bottom === Bottom.SHORTS ? SHORTS_LEG : [LEG];
  const plan = BOX_PERSON.map(part => {
    if (part.name === BodyPartName.BODY) return { ...part, boxes: body };
    if (part.name === BodyPartName.LEFT_LEG || part.name === BodyPartName.RIGHT_LEG) return { ...part, boxes: leg };
    return part;
  });
  return {
    plan,
    paint: { shirt: TOPS[look.top], pants: BOTTOMS[look.bottom], hair: HAIR_COLOUR, skin: SKINS[look.skin] },
    widthK: WIDTHS[look.build],
  };
}
