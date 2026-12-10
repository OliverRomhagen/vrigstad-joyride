import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DetailLevel, detailLevelNamed, lobesOf, vegetationModel } from '#world/mesh/tree-models';
import { TEMPLATES, TreeArchetype } from '#world/vegetation';
import { VEGETATION_PALETTE } from '#world/vegetation-palette';

const colour = (token: keyof typeof VEGETATION_PALETTE) => new THREE.Color(VEGETATION_PALETTE[token]);
const kinds = [...Object.values(TreeArchetype), null];
// triangles per level, near / medium / far: #250 §8.1, plus a three-sided trunk from afar (6) so no crown floats
const BUDGET = {
  [TreeArchetype.BROAD]: [600, 160, 46],
  [TreeArchetype.DENSE]: [450, 130, 38],
  [TreeArchetype.LIGHT]: [380, 110, 34],
  shrubs: [90, 30, 12],
};

describe('vegetationModel', () => {
  for (const kind of kinds)
    for (let template = 0; template < TEMPLATES; template++)
      it(`keeps ${kind ?? 'shrubs'} ${template} within budget, finite and coloured at every level`, () => {
        for (const level of Object.values(DetailLevel)) {
          const geo = vegetationModel(kind, template, level, colour);
          const pos = geo.getAttribute('position');
          expect(pos.count / 3).toBeLessThanOrEqual(BUDGET[kind ?? 'shrubs'][level]);
          expect(geo.getAttribute('normal').count).toBe(pos.count);
          expect(geo.getAttribute('color').count).toBe(pos.count);
          for (const v of [...(pos.array as Float32Array), ...(geo.getAttribute('color').array as Float32Array)])
            expect(Number.isFinite(v)).toBe(true);
          geo.dispose();
        }
      });

  it('builds every level of a tree on the same lobes, so a switch keeps its outline', () => {
    for (const kind of Object.values(TreeArchetype)) {
      const lobes = lobesOf(kind, 1);
      for (const level of Object.values(DetailLevel)) {
        const geo = vegetationModel(kind, 1, level, colour);
        geo.computeBoundingBox();
        const box = geo.boundingBox as THREE.Box3;
        const pos = geo.getAttribute('position');
        let spread = 0;
        for (let i = 0; i < pos.count; i++) spread = Math.max(spread, Math.hypot(pos.getX(i), pos.getZ(i)));
        const reach = Math.max(...lobes.map(l => Math.hypot(l.x, l.z) + l.r));
        // the crown spans the lobes at every level, within the near level's bumps
        expect(spread).toBeGreaterThan(reach * 0.85);
        expect(spread).toBeLessThan(reach * 1.3);
        expect(box.max.y).toBeGreaterThan(Math.max(...lobes.map(l => l.y)));
        expect(box.min.y).toBeLessThanOrEqual(0);
        geo.dispose();
      }
    }
  });

  it('gives each archetype its own size: broad widest, light smallest', () => {
    const width = (k: TreeArchetype) => Math.max(...lobesOf(k, 0).map(l => Math.hypot(l.x, l.z) + l.r)) * 2;
    expect(width(TreeArchetype.BROAD)).toBeGreaterThan(9);
    expect(width(TreeArchetype.BROAD)).toBeGreaterThan(width(TreeArchetype.DENSE));
    expect(width(TreeArchetype.DENSE)).toBeGreaterThan(width(TreeArchetype.LIGHT));
    expect(lobesOf(TreeArchetype.BROAD, 0)).toEqual(lobesOf(TreeArchetype.BROAD, 0));
    expect(lobesOf(TreeArchetype.BROAD, 0)).not.toEqual(lobesOf(TreeArchetype.BROAD, 1));
  });
});

describe('detailLevelNamed', () => {
  it('reads a level by its name, in any case', () => {
    expect(detailLevelNamed('near')).toBe(DetailLevel.NEAR);
    expect(detailLevelNamed('Near')).toBe(DetailLevel.NEAR);
    expect(detailLevelNamed('FAR')).toBe(DetailLevel.FAR);
  });

  it('gives no level for an unknown word or none', () => {
    expect(detailLevelNamed('closest')).toBeUndefined();
    expect(detailLevelNamed('')).toBeUndefined();
    expect(detailLevelNamed(null)).toBeUndefined();
  });
});
