import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GardenShrub, shrubRadiusM } from '#world/gardens';
import { DetailLevel, detailLevelNamed, lobesOf, trunkAt, vegetationModel } from '#world/mesh/tree-models';
import { TEMPLATES, TreeArchetype } from '#world/vegetation';
import { VEGETATION_PALETTE } from '#world/vegetation-palette';

const colour = (token: keyof typeof VEGETATION_PALETTE) => new THREE.Color(VEGETATION_PALETTE[token]);
const kinds = [...Object.values(TreeArchetype), ...Object.values(GardenShrub), null];
// triangles per level, near / medium / far: #250 §8.1, plus a three-sided trunk from afar (6) so no crown floats
const BUDGET = {
  [TreeArchetype.BROAD]: [600, 160, 46],
  [TreeArchetype.DENSE]: [450, 130, 38],
  [TreeArchetype.LIGHT]: [380, 110, 34],
  shrubs: [90, 30, 12],
  // its blossoms are triangles of their own: there are some 80 shrubs of it in the whole village
  [GardenShrub.FLOWERING]: [240, 30, 12],
};
const budgetOf = (kind: TreeArchetype | GardenShrub | null) =>
  (BUDGET as Partial<Record<string, number[]>>)[kind ?? 'shrubs'] ?? BUDGET.shrubs;

describe('vegetationModel', () => {
  for (const kind of kinds)
    for (let template = 0; template < TEMPLATES; template++)
      it(`keeps ${kind ?? 'shrubs'} ${template} within budget, finite and coloured at every level`, () => {
        for (const level of Object.values(DetailLevel)) {
          const geo = vegetationModel(kind, template, level, colour);
          const pos = geo.getAttribute('position');
          expect(pos.count / 3).toBeLessThanOrEqual(budgetOf(kind)[level]);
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

  it.each(Object.values(GardenShrub))('is no wider than the room a %s garden shrub is given', kind => {
    const reachM = Math.max(...lobesOf(kind, 0).map(l => Math.hypot(l.x, l.z) + l.r));
    const roomM = shrubRadiusM({ kind, scale: 1 });
    expect(reachM).toBeLessThanOrEqual(roomM);
    expect(roomM - reachM).toBeLessThan(0.06); // nor much narrower, or gardens would lose plants for nothing
  });

  it("paints a flowering shrub's upper side in its garden's colour, the template's", () => {
    const near = (template: number) => {
      const geo = vegetationModel(GardenShrub.FLOWERING, template, DetailLevel.NEAR, colour);
      const out = [geo.getAttribute('position').array, geo.getAttribute('color').array].map(a => [...a]);
      geo.dispose();
      return out;
    };
    const [rose, cream] = [near(0), near(1)];
    expect(rose[0]).toEqual(cream[0]);
    expect(rose[1]).not.toEqual(cream[1]);
    // what differs is the blossoms: many small ones on every side, not one big patch
    const blooms: THREE.Vector3[][] = [];
    for (let i = 0; i < rose[0].length; i += 9)
      if (rose[1][i] !== cream[1][i]) blooms.push([0, 3, 6].map(k => new THREE.Vector3().fromArray(rose[0], i + k)));
    expect(blooms.length).toBeGreaterThan(60);
    for (const [a, b] of blooms) expect(a.distanceTo(b)).toBeLessThan(0.2);
    for (const [sx, sz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      expect(blooms.filter(([a]) => a.x * sx > 0 && a.z * sz > 0).length).toBeGreaterThan(8);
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

describe('trunkAt', () => {
  // a dense tree 1.2 times its template's size, at (10, -4), turned 0.4 rad. Its trunk's foot is 0.3 m from its middle to a corner at scale 1
  // and narrows to 0.55 of that at its crown's least height, 5.2 m, from 0.3 m under the ground; so 1.2 m up (1 m at
  // scale 1) it is (1 + 0.3) / (5.2 + 0.3) of the way there, and out to a corner it is 0.36 × (1 − 0.45 × 1.3 / 5.5) m
  const tree = { x: 10, z: -4, scale: 1.2, lean: 0, rotationY: 0.4, archetype: TreeArchetype.DENSE };
  const Y_M = 1.2,
    CORNER_M = 0.36 * (1 - (0.45 * 1.3) / 5.5);
  /** a point 20 m from (x, z) at `angle`, measured as a heading: 0 along +z, π/2 along +x */
  const away = (x: number, z: number, angle: number) => ({ x: x + 20 * Math.sin(angle), z: z + 20 * Math.cos(angle) });
  // the near trunk's five corners are at headings 2πk/5, turned with the tree
  const corner = (k: number) => tree.rotationY + (2 * Math.PI * k) / 5;

  it('reaches out to a corner, towards a corner', () => {
    const at = trunkAt(tree, Y_M, away(tree.x, tree.z, corner(2)));
    expect(at.x).toBe(tree.x);
    expect(at.z).toBe(tree.z);
    expect(at.rM).toBeCloseTo(CORNER_M, 9);
  });

  it('reaches only to a flat side, towards the middle of one', () => {
    const at = trunkAt(tree, Y_M, away(tree.x, tree.z, (corner(3) + corner(4)) / 2));
    expect(at.rM).toBeCloseTo(CORNER_M * Math.cos(Math.PI / 5), 9);
  });

  it('moves its middle along its turn as it leans, as the renderer places it', () => {
    const leaned = { ...tree, lean: 0.08 };
    // the trunk's axis Y_M above the foot, placed as vegetation-renderer.ts places a tree: lean, then turn, then scale
    const placed = new THREE.Matrix4().compose(
      new THREE.Vector3(tree.x, 0, tree.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(leaned.lean, leaned.rotationY, 0, 'YXZ')),
      new THREE.Vector3().setScalar(tree.scale),
    );
    const { x, z } = new THREE.Vector3(0, Y_M / (tree.scale * Math.cos(leaned.lean)), 0).applyMatrix4(placed);
    const at = trunkAt(leaned, Y_M, away(x, z, corner(1)));
    expect(at.x).toBeCloseTo(x, 9);
    expect(at.z).toBeCloseTo(z, 9);
    // trunkAt takes the height up the trunk as Y_M, not along its lean, a tenth of a millimetre out at this lean
    expect(at.rM).toBeCloseTo(CORNER_M, 4);
  });
});
