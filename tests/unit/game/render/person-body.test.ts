import { describe, expect, it } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import { TaperTo } from '#game/box-part';
import {
  atElbow,
  BOX_PERSON,
  BodyPartName,
  ELBOW_M,
  LookSlot,
  type Paint,
  paintedBoxes,
  partOf,
  SWIMMER,
} from '#game/render/person-body';

const paint: Paint = {
  [LookSlot.SHIRT]: '#b5463a',
  [LookSlot.PANTS]: '#3a3a3a',
  [LookSlot.HAIR]: '#5a4632',
  [LookSlot.SKIN]: SKIN,
};
const parts = (...names: BodyPartName[]) => names.map(name => partOf(BOX_PERSON, name));

describe('the box person', () => {
  it('merges into the boxes a pedestrian was drawn with before the plan: body, head, hair and both arms', () => {
    const merged = paintedBoxes(parts(BodyPartName.BODY, BodyPartName.LEFT_ARM, BodyPartName.RIGHT_ARM), paint, false);
    expect(merged.map(b => b.map(v => (typeof v === 'number' ? Number(v.toFixed(6)) : v)))).toEqual([
      [0.5, 0.65, 0.28, 0, 1.13, 0, '#b5463a'],
      [0.27, 0.27, 0.27, 0, 1.62, 0, '#e2b796'],
      [0.29, 0.1, 0.29, 0, 1.78, 0, '#5a4632'],
      [0.14, 0.6, 0.16, -0.33, 1.12, 0, '#b5463a'],
      [0.14, 0.6, 0.16, 0.33, 1.12, 0, '#b5463a'],
    ]);
  });

  it('gives a leg from its hip, as the drawing swings it, in the pants', () => {
    const leg = partOf(BOX_PERSON, BodyPartName.LEFT_LEG);
    expect(leg.pivot).toEqual([-0.13, 0.8, 0]);
    expect(paintedBoxes([leg], paint)).toEqual([[0.19, 0.8, 0.21, 0, -0.4, 0, '#3a3a3a']]);
  });

  it('keeps the colour of a box that has its own, whatever the look', () => {
    const badge = {
      name: BodyPartName.BODY,
      pivot: [0, 1, 0],
      boxes: [[0.1, 0.1, 0.01, 0, 0.2, 0.15, '#e6e0cf']],
    } as const;
    expect(paintedBoxes([badge], paint, false)).toEqual([[0.1, 0.1, 0.01, 0, 1.2, 0.15, '#e6e0cf']]);
  });

  it('keeps a tapered box’s taper, moved by its pivot or not', () => {
    const tuft = {
      name: BodyPartName.BODY,
      pivot: [0, 1, 0],
      boxes: [[0.1, 0.1, 0.1, 0, 0.2, 0, LookSlot.HAIR, { to: TaperTo.UP, tip: [0.5, 0.4] }]],
    } as const;
    expect(paintedBoxes([tuft], paint, false)).toEqual([
      [0.1, 0.1, 0.1, 0, 1.2, 0, '#5a4632', { to: TaperTo.UP, tip: [0.5, 0.4] }],
    ]);
  });

  it('says so when a plan has no part of that name', () => {
    expect(() => partOf([], BodyPartName.BODY)).toThrow('a body plan with no body');
  });
});

describe('an arm cut at the elbow', () => {
  it('cuts a box across it in two: the upper arm to the elbow, the forearm from it', () => {
    const { upper, forearm } = atElbow([[0.14, 0.6, 0.16, 0, -0.3, 0, '#fff']]);
    expect(upper).toEqual([[0.14, ELBOW_M, 0.16, 0, -ELBOW_M / 2, 0, '#fff']]);
    expect(forearm).toHaveLength(1);
    const [, sy, , , y] = forearm[0]!;
    expect(sy).toBeCloseTo(0.6 - ELBOW_M);
    expect(y).toBeCloseTo(-(0.6 - ELBOW_M) / 2); // from the elbow
  });

  it('keeps a box on one side whole, and a tapered one whole on the side of its middle', () => {
    const taper = { to: TaperTo.DOWN, tip: [0.5, 0.5] as const },
      { upper, forearm } = atElbow([
        [0.1, 0.1, 0.1, 0, -0.1, 0, '#fff'],
        [0.1, 0.1, 0.1, 0, -0.55, 0, '#000'],
        [0.1, 0.3, 0.1, 0, -0.4, 0, '#f00', taper],
      ]);
    expect(upper).toEqual([[0.1, 0.1, 0.1, 0, -0.1, 0, '#fff']]);
    expect(forearm.map(b => [b[4], b[6], b[7]])).toEqual([
      [expect.closeTo(-0.55 + ELBOW_M), '#000', undefined],
      [expect.closeTo(-0.4 + ELBOW_M), '#f00', taper],
    ]);
  });
});

describe('the swimmer (#2602)', () => {
  it("has the box person's joints and body, bare arms, and bare legs below short trunks", () => {
    for (const part of BOX_PERSON) expect(partOf(SWIMMER, part.name).pivot).toEqual(part.pivot);
    expect(partOf(SWIMMER, BodyPartName.BODY)).toEqual(partOf(BOX_PERSON, BodyPartName.BODY)); // a swimsuit, or bare in the skin's colour
    for (const name of [BodyPartName.LEFT_ARM, BodyPartName.RIGHT_ARM])
      for (const b of partOf(SWIMMER, name).boxes) expect(b[6]).toBe(LookSlot.SKIN);
    for (const name of [BodyPartName.LEFT_LEG, BodyPartName.RIGHT_LEG]) {
      const [trunks, ...bare] = partOf(SWIMMER, name).boxes;
      expect(trunks[6]).toBe(LookSlot.PANTS);
      expect(trunks[4] + trunks[1] / 2).toBeCloseTo(0); // from the hip
      expect(trunks[1]).toBeLessThanOrEqual(0.25);
      for (const b of bare) expect(b[6]).toBe(LookSlot.SKIN);
      const bottom = Math.min(...partOf(SWIMMER, name).boxes.map(b => b[4] - b[1] / 2));
      expect(bottom).toBeCloseTo(-0.8); // to the ground, as the box person's
    }
  });
});
