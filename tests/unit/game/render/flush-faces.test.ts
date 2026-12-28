import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { BodyPlan } from '#game/render/person-body';
import { flushFaces } from '../flush-faces';

// Kaparen's body and the RC toys' parts are box models too: no two of their faces may lie flush in different colours
// (../flush-faces.ts). kaparen-body.ts and toy-parts-mesh.ts draw with models.ts, which paints its blob shadow on a
// canvas as it loads: one whose 2D context draws nothing, as their own tests stub it
let KAPAREN: BodyPlan;
let looks: typeof import('#game/render/toy-parts-mesh').PART_LOOKS;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ KAPAREN } = await import('#game/render/kaparen-body'));
  ({ PART_LOOKS: looks } = await import('#game/render/toy-parts-mesh'));
});

describe('no two faces lie flush in different colours', () => {
  it("in each part of Kaparen's body", () => {
    for (const part of KAPAREN) expect(flushFaces(part.boxes), part.name).toEqual([]);
  });
  it("in each RC toy part's look", () => {
    for (const [id, look] of Object.entries(looks)) expect(flushFaces(look.pieces), id).toEqual([]);
  });
  // a propeller's blades, tips and spinner turn as one, in their own frame: checked among themselves
  it("in each RC toy part's spinning pieces", () => {
    for (const [id, look] of Object.entries(looks))
      for (const [i, spin] of (look.spins ?? []).entries())
        expect(flushFaces(spin.pieces), `${id} spin ${i}`).toEqual([]);
  });
});
