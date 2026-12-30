import { describe, expect, it } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import { GLINT, INK } from '#game/cast/body';
import { lookBody } from '#game/render/look-body';
import { BOX_PERSON, BodyPartName, LookSlot, partOf } from '#game/render/person-body';
import { type Appearance, Bottom, Build, DEFAULT_APPEARANCE, Face, Hair, Hat, Skin } from '#game/sim/appearance';

const luma = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const boxes = (look: Appearance, name: BodyPartName) => partOf(lookBody(look, true).plan, name).boxes;

describe('lookBody', () => {
  it('draws the default look as the box person in the player’s old clothes, with a face', () => {
    const { plan, paint, widthK } = lookBody(DEFAULT_APPEARANCE, true);
    for (const name of Object.values(BodyPartName))
      if (name !== BodyPartName.BODY) expect(partOf(plan, name)).toEqual(partOf(BOX_PERSON, name));
    // the box person's body, and the face's boxes in colours of their own, which no look changes
    const body = partOf(plan, BodyPartName.BODY).boxes;
    expect(body.filter(b => !b[6].startsWith('#'))).toEqual(partOf(BOX_PERSON, BodyPartName.BODY).boxes);
    expect(paint).toEqual({ shirt: '#f2c230', pants: '#2b3a55', hair: '#5a4632', skin: SKIN });
    expect(widthK).toBe(1);
  });

  it('leaves the face off without ?lab=characters: the box person’s own body', () => {
    for (const face of Object.values(Face))
      expect(
        partOf(lookBody({ ...DEFAULT_APPEARANCE, face }, false).plan, BodyPartName.BODY).boxes.some(b =>
          b[6].startsWith('#'),
        ),
      ).toBe(false);
    expect(partOf(lookBody(DEFAULT_APPEARANCE, false).plan, BodyPartName.BODY)).toEqual(
      partOf(BOX_PERSON, BodyPartName.BODY),
    );
  });

  it('takes the hair off a bald head, and hangs long hair down the back', () => {
    const hairOf = (hair: Appearance['hair']) =>
      boxes({ ...DEFAULT_APPEARANCE, hair }, BodyPartName.BODY).filter(b => b[6] === LookSlot.HAIR);
    expect(hairOf(Hair.BALD)).toEqual([]);
    expect(hairOf(Hair.SHORT)).toHaveLength(1);
    expect(hairOf(Hair.LONG)).toHaveLength(2);
  });

  it('puts eyes, brows, a nose and a mouth on the front of either head, a shade darker nose on every skin', () => {
    for (const face of Object.values(Face))
      for (const skin of Object.values(Skin)) {
        const look = { ...DEFAULT_APPEARANCE, face, skin },
          mouth = skin === Skin.DARK ? '#3a2420' : '#5a3a30', // darker on dark skin, so it reads there
          brow = skin === Skin.DARK ? '#2e2218' : '#5a4632', // the hair's, but darker on dark skin
          [, head, ...rest] = boxes(look, BodyPartName.BODY),
          front = head[5] - head[2] / 2, // the box person faces −z
          faceBoxes = rest.filter(b => b[6].startsWith('#'));
        expect(faceBoxes.map(b => b[6])).toEqual([INK, INK, GLINT, GLINT, brow, brow, expect.any(String), mouth]);
        const [eyeL, eyeR, ...glints] = faceBoxes.splice(0, 4);
        for (const [i, [gx, gy, gz, x, y, z]] of glints.entries()) {
          // each glint lies inside its eye, seen from the front, and stands out past it
          const eye = i === 0 ? eyeL : eyeR;
          expect(Math.abs(x - eye[3]) + gx / 2).toBeLessThan(eye[0] / 2);
          expect(Math.abs(y - eye[4]) + gy / 2).toBeLessThan(eye[1] / 2);
          expect(z - gz / 2).toBeLessThan(eye[5] - eye[2] / 2);
        }
        faceBoxes.unshift(eyeL, eyeR);
        for (const [sx, sy, sz, x, y, z] of faceBoxes) {
          // each plate lies on the front, within the head's front face, and stands out of it towards −z
          expect(z + sz / 2).toBeCloseTo(front, 5);
          expect(Math.abs(x) + sx / 2).toBeLessThanOrEqual(head[0] / 2);
          expect(Math.abs(y - head[4]) + sy / 2).toBeLessThanOrEqual(head[1] / 2);
        }
        const nose = faceBoxes[4][6];
        expect(nose).not.toBe(lookBody(look, true).paint.skin);
        expect(luma(nose)).toBeLessThan(luma(lookBody(look, true).paint.skin));
        // the eyes and the mouth stay well darker than any skin, so they read on each
        expect(luma(lookBody(look, true).paint.skin) - luma(INK)).toBeGreaterThan(60);
        expect(luma(lookBody(look, true).paint.skin) - luma(mouth)).toBeGreaterThan(55);
        expect(luma(lookBody(look, true).paint.skin) - luma(brow)).toBeGreaterThan(55);
      }
  });

  it('fits the face to what shows of the head: above the shirt, and under the hair unless bald', () => {
    const shirtTop = 1.13 + 0.65 / 2, // the box person's torso
      hairBottom = 1.78 - 0.1 / 2; // its short hair
    for (const face of Object.values(Face))
      for (const hair of Object.values(Hair)) {
        const look = { ...DEFAULT_APPEARANCE, face, hair },
          [, head, ...rest] = boxes(look, BodyPartName.BODY),
          faceBoxes = rest.filter(b => b[6].startsWith('#')),
          top = Math.max(...faceBoxes.map(b => b[4] + b[1] / 2)),
          bottom = Math.min(...faceBoxes.map(b => b[4] - b[1] / 2));
        expect(bottom).toBeGreaterThan(shirtTop);
        expect(top).toBeLessThan(hair === Hair.BALD ? head[4] + head[1] / 2 : hairBottom);
      }
  });

  it('gives a long face a taller head, a cap two more boxes, and shorts bare legs below the knee', () => {
    const headHeight = (face: Appearance['face']) => boxes({ ...DEFAULT_APPEARANCE, face }, BodyPartName.BODY)[1][1];
    expect(headHeight(Face.LONG)).toBeGreaterThan(headHeight(Face.ROUND));
    expect(boxes({ ...DEFAULT_APPEARANCE, hat: Hat.CAP }, BodyPartName.BODY)).toHaveLength(
      boxes(DEFAULT_APPEARANCE, BodyPartName.BODY).length + 2,
    );
    for (const leg of [BodyPartName.LEFT_LEG, BodyPartName.RIGHT_LEG])
      expect(boxes({ ...DEFAULT_APPEARANCE, bottom: Bottom.SHORTS }, leg).map(b => b[6])).toEqual([
        LookSlot.PANTS,
        LookSlot.SKIN,
      ]);
  });

  it('rests the cap on what is under it: the hair, or a bald head', () => {
    for (const face of Object.values(Face))
      for (const hair of Object.values(Hair)) {
        const look = { ...DEFAULT_APPEARANCE, face, hair, hat: Hat.CAP },
          body = boxes(look, BodyPartName.BODY),
          [crown] = body.slice(-2),
          under = hair === Hair.BALD ? body[1] : body.find(b => b[6] === LookSlot.HAIR && b[5] === 0),
          top = under ? under[4] + under[1] / 2 : Number.NaN,
          capBottom = crown[4] - crown[1] / 2;
        // no gap over the head, and no deeper into the hair than its top few centimetres
        expect(capBottom).toBeLessThanOrEqual(top + 1e-9);
        expect(top - capBottom).toBeLessThan(0.03);
      }
  });

  it('paints the skin and draws the build wider or narrower', () => {
    expect(lookBody({ ...DEFAULT_APPEARANCE, skin: Skin.DARK }, true).paint.skin).not.toBe(SKIN);
    expect(lookBody({ ...DEFAULT_APPEARANCE, build: Build.SLIM }, true).widthK).toBeLessThan(1);
    expect(lookBody({ ...DEFAULT_APPEARANCE, build: Build.BROAD }, true).widthK).toBeGreaterThan(1);
  });
});
