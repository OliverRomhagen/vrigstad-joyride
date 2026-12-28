import { beforeAll, describe, expect, it, vi } from 'vitest';
import { type BoxPart, TaperTo } from '#game/box-part';
import type { OwnBody } from '#game/render/own-body';

// own-body.ts builds meshes with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D context
// draws nothing, as conny-body.test.ts does
let fromDraft: (body: readonly BoxPart[], arm: readonly BoxPart[], leg: readonly BoxPart[]) => OwnBody;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ fromDraft } = await import('#game/render/own-body'));
});

describe('fromDraft', () => {
  it('turns a tapered box’s taper with it, from the drafts’ facing (+z) to the game’s (−z)', () => {
    const brow: BoxPart = [
      0.07,
      0.02,
      0.01,
      0.06,
      1.6,
      0.15,
      '#7a6038',
      { to: TaperTo.Z_PLUS, tip: [0.6, 0.5], lean: [0.01, -0.01, 0.02] },
    ];
    expect(fromDraft([brow], [], []).body).toEqual([
      [
        0.07,
        0.02,
        0.01,
        -0.06,
        1.6,
        -0.15,
        '#7a6038',
        { to: TaperTo.Z_MINUS, tip: [0.6, 0.5], lean: [-0.01, -0.01, -0.02] },
      ],
    ]);
  });

  it('leaves an untapered box with seven slots', () => {
    expect(fromDraft([[0.1, 0.1, 0.1, 0.1, 1, 0.1, '#808080']], [], []).body).toEqual([
      [0.1, 0.1, 0.1, -0.1, 1, -0.1, '#808080'],
    ]);
  });
});
