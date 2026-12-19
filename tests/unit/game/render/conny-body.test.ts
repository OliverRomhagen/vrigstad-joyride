import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { BoxPart } from '#game/box-part';
import type { Person } from '#game/render/models';
import { BOX_PERSON, BodyPartName, partOf } from '#game/render/person-body';

// conny-body.ts builds his meshes with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D
// context draws nothing, as models.test.ts does
let CONNY_BODY: { body: BoxPart[]; arm: BoxPart[]; leg: BoxPart[] };
let connyParts: (castsShadow: boolean) => Person;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ CONNY_BODY, connyParts } = await import('#game/render/conny-body'));
});
const bottom = (b: BoxPart) => b[4] - b[1] / 2;

describe('Conny', () => {
  it('swings his arms and legs from the box person’s joints, which the walk, the emotes and the bike pose assume', () => {
    const person = connyParts(false),
      at = (name: BodyPartName) => partOf(BOX_PERSON, name).pivot;
    expect(person.legs.map(l => l.position.toArray())).toEqual([at(BodyPartName.LEFT_LEG), at(BodyPartName.RIGHT_LEG)]);
    expect(person.arms?.map(a => a.position.toArray())).toEqual([
      at(BodyPartName.LEFT_ARM),
      at(BodyPartName.RIGHT_ARM),
    ]);
  });

  it('stands on the ground: his shoes reach the foot of a leg swung from the hip', () => {
    const hip = partOf(BOX_PERSON, BodyPartName.LEFT_LEG).pivot[1];
    expect(Math.min(...CONNY_BODY.leg.map(bottom))).toBeCloseTo(-hip, 5);
  });

  it('reaches as far as the box person, so a hand held to the bars or in a fist is his hand', () => {
    const reach = (arm: readonly (readonly [number, number, number, number, number, number, string])[]) =>
      Math.min(...arm.map(b => b[4] - b[1] / 2));
    expect(reach(CONNY_BODY.arm)).toBeCloseTo(reach(partOf(BOX_PERSON, BodyPartName.LEFT_ARM).boxes), 5);
  });

  it('keeps his body above 0.7 m, so the sit emote, which lowers him that far, sinks nothing into the ground', () => {
    expect(Math.min(...CONNY_BODY.body.map(bottom))).toBeGreaterThan(0.7);
  });

  it('faces -z, as the game’s people do: the fox on his vest is on his back, at +z, and his belly out front', () => {
    const fox = CONNY_BODY.body.filter(b => b[6] === '#b5562a');
    expect(Math.min(...fox.map(b => b[5]))).toBeGreaterThan(0.15);
    const belly = CONNY_BODY.body.find(b => b[1] === 0.3 && b[2] === 0.12);
    expect(belly?.[5]).toBeLessThan(-0.15);
  });
});
