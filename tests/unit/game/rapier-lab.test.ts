import { describe, expect, it } from 'vitest';
import { PROP_MASS_KG } from '#game/rapier-lab';
import { FURNITURE } from '#world/furniture/definitions';

describe('furniture a car meets', () => {
  it('has a mass for every kind with solids: without one it gets no body, and a car drives through it', () => {
    const solid = Object.values(FURNITURE)
      .filter(d => d.solids?.length)
      .map(d => d.kind);
    expect(solid.filter(k => PROP_MASS_KG[k] === undefined)).toEqual([]);
  });
});
