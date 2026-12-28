import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { BoxPart } from '#game/box-part';
import type { Person } from '#game/render/models';
import type { OwnBody } from '#game/render/own-body';
import { BOX_PERSON, BodyPartName, partOf } from '#game/render/person-body';
import { KID_SCALE } from '#game/sim/lillebror';

// lillebror-body.ts builds his meshes with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D
// context draws nothing, as models.test.ts does
let LILLEBROR_BODY: OwnBody;
let lillebrorParts: (castsShadow: boolean) => Person;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ LILLEBROR_BODY, lillebrorParts } = await import('#game/render/lillebror-body'));
});
const bottom = (b: BoxPart) => b[4] - b[1] / 2,
  top = (b: BoxPart) => b[4] + b[1] / 2;

describe('EPA-lillebror', () => {
  it('swings his arms and legs from the box person’s joints, which the walk, the emotes and the bike pose assume', () => {
    const person = lillebrorParts(false),
      at = (name: BodyPartName) => partOf(BOX_PERSON, name).pivot;
    expect(person.legs.map(l => l.position.toArray())).toEqual([at(BodyPartName.LEFT_LEG), at(BodyPartName.RIGHT_LEG)]);
    expect(person.arms?.map(a => a.position.toArray())).toEqual([
      at(BodyPartName.LEFT_ARM),
      at(BodyPartName.RIGHT_ARM),
    ]);
  });

  it('stands on the ground, and reaches as far as the box person', () => {
    const hip = partOf(BOX_PERSON, BodyPartName.LEFT_LEG).pivot[1];
    expect(Math.min(...LILLEBROR_BODY.leg.map(bottom))).toBeCloseTo(-hip, 5);
    expect(Math.min(...LILLEBROR_BODY.arm.map(bottom))).toBeCloseTo(-0.6, 5);
  });

  it('keeps his body above 0.7 m, so the sit emote, which lowers him that far, sinks nothing into the ground', () => {
    expect(Math.min(...LILLEBROR_BODY.body.map(bottom))).toBeGreaterThan(0.7);
  });

  it('is drawn a kid’s size on foot: under 1.4 m with his cap', () => {
    expect(Math.max(...LILLEBROR_BODY.body.map(top)) * KID_SCALE).toBeLessThan(1.4);
  });

  it('faces -z, as the game’s people do: his cap’s green brim, on backwards, is at +z', () => {
    const brim = LILLEBROR_BODY.body.find(b => b[1] === 0.035);
    expect(brim?.[5]).toBeGreaterThan(0.25);
  });
});
