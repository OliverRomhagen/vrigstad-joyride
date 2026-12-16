import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BOX_PERSON, BodyPartName, type BodyPlan, LookSlot, partOf } from '#game/render/person-body';

// kaparen-body.ts builds his meshes with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D
// context draws nothing, as models.test.ts does
let KAPAREN: BodyPlan;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ KAPAREN } = await import('#game/render/kaparen-body'));
});

describe('Kaparen', () => {
  it('turns his arms and legs on the box person’s joints, which the walk, the emotes and the bike pose assume', () => {
    for (const name of Object.values(BodyPartName))
      expect(partOf(KAPAREN, name).pivot).toEqual(partOf(BOX_PERSON, name).pivot);
  });

  it('keeps his body above 0.7 m, so the sit emote, which lowers him that far, sinks nothing into the ground', () => {
    const lowest = Math.min(...partOf(KAPAREN, BodyPartName.BODY).boxes.map(b => b[4] - b[1] / 2));
    expect(lowest).toBeGreaterThan(0.7);
  });

  it('takes nothing from the look but his skin: every other box keeps its own colour', () => {
    const fromLook = KAPAREN.flatMap(p => p.boxes.map(b => b[6])).filter(paint => !paint.startsWith('#'));
    expect(new Set(fromLook)).toEqual(new Set([LookSlot.SKIN]));
  });

  it('faces -z, as the game’s people do: the skull on his cape is on his back, at +z', () => {
    const body = partOf(KAPAREN, BodyPartName.BODY).boxes,
      bone = body.filter(b => b[6] === '#e6e0cf' && b[4] > 1);
    expect(Math.max(...bone.map(b => b[5]))).toBeGreaterThan(0.2);
  });
});
