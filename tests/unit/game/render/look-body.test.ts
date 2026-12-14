import { describe, expect, it } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import { lookBody } from '#game/render/look-body';
import { BOX_PERSON, BodyPartName, LookSlot, partOf } from '#game/render/person-body';
import { type Appearance, Bottom, Build, DEFAULT_APPEARANCE, Face, Hair, Hat, Skin } from '#game/sim/appearance';

const boxes = (look: Appearance, name: BodyPartName) => partOf(lookBody(look).plan, name).boxes;

describe('lookBody', () => {
  it('draws the default look as the box person in the player’s old clothes', () => {
    const { plan, paint, widthK } = lookBody(DEFAULT_APPEARANCE);
    expect(plan).toEqual(BOX_PERSON);
    expect(paint).toEqual({ shirt: '#f2c230', pants: '#2b3a55', hair: '#5a4632', skin: SKIN });
    expect(widthK).toBe(1);
  });

  it('takes the hair off a bald head, and hangs long hair down the back', () => {
    const hairOf = (hair: Appearance['hair']) =>
      boxes({ ...DEFAULT_APPEARANCE, hair }, BodyPartName.BODY).filter(b => b[6] === LookSlot.HAIR);
    expect(hairOf(Hair.BALD)).toEqual([]);
    expect(hairOf(Hair.SHORT)).toHaveLength(1);
    expect(hairOf(Hair.LONG)).toHaveLength(2);
  });

  it('gives a long face a taller head, a cap two more boxes, and shorts bare legs below the knee', () => {
    const headHeight = (face: Appearance['face']) => boxes({ ...DEFAULT_APPEARANCE, face }, BodyPartName.BODY)[1][1];
    expect(headHeight(Face.LONG)).toBeGreaterThan(headHeight(Face.ROUND));
    expect(boxes({ ...DEFAULT_APPEARANCE, hat: Hat.CAP }, BodyPartName.BODY)).toHaveLength(5);
    for (const leg of [BodyPartName.LEFT_LEG, BodyPartName.RIGHT_LEG])
      expect(boxes({ ...DEFAULT_APPEARANCE, bottom: Bottom.SHORTS }, leg).map(b => b[6])).toEqual([
        LookSlot.PANTS,
        LookSlot.SKIN,
      ]);
  });

  it('paints the skin and draws the build wider or narrower', () => {
    expect(lookBody({ ...DEFAULT_APPEARANCE, skin: Skin.DARK }).paint.skin).not.toBe(SKIN);
    expect(lookBody({ ...DEFAULT_APPEARANCE, build: Build.SLIM }).widthK).toBeLessThan(1);
    expect(lookBody({ ...DEFAULT_APPEARANCE, build: Build.BROAD }).widthK).toBeGreaterThan(1);
  });
});
