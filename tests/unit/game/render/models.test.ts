import type * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { TaperTo } from '#game/box-part';
import { WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as the look is checked in the game
let models: typeof import('#game/render/models');
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  models = await import('#game/render/models');
});

const gold = WORKSHOP_PAINTS.find(p => p.metallic)!.paint;

describe('the procedural stand-in in a metallic paint', () => {
  it('wears the metallic material on its painted parts only, so glass, tyres and lamps stay as they are', () => {
    for (const type of ['traktor', 'volvo'] as const) {
      const g = models.carGeo(type, gold),
        mats = models.carMatFor(gold) as THREE.Material[];
      expect(mats).toHaveLength(2);
      expect(mats[0]).toBe(models.carMat);
      const count = g.attributes.position!.count,
        painted = g.groups.filter(gr => gr.materialIndex === 1).reduce((n, gr) => n + gr.count, 0);
      expect(g.groups.reduce((n, gr) => n + gr.count, 0)).toBe(count); // every triangle drawn, once
      expect(painted).toBeGreaterThan(0);
      expect(painted).toBeLessThan(count);
    }
  });

  it('builds the motocross as one bike about 2.1 m long, with no rider of its own: you ride it (#299)', () => {
    const g = models.carGeo('crosser', '#e05a1a');
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(max.z - min.z).toBeGreaterThan(2);
    expect(max.z - min.z).toBeLessThan(2.3);
    expect(max.y).toBeLessThan(1.3); // the bars: your own body rides it (render/bike-rider.ts)
    expect(models.lampGeo('crosser', 1)).toBeNull(); // no lamps of its own, as the tractor
  });

  it('stays one geometry with the glossy material in any other paint', () => {
    expect(models.carGeo('traktor', '#4f7a34').groups).toEqual([]);
    expect(models.carMatFor('#4f7a34')).toBe(models.carMat);
  });
});

describe('a tapered box', () => {
  const corners = (g: THREE.BufferGeometry) => {
    const p = g.attributes.position!,
      out: [number, number, number][] = [];
    for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
    return out;
  };

  it('is still a box of 12 triangles, narrowed and shifted at its tip face only', () => {
    const g = models.boxGeo([
        [0.2, 0.1, 0.4, 0, 1, 0, '#808080', { to: TaperTo.UP, tip: [0.5, 0.25], lean: [0, 0, 0.03] }],
      ]),
      vs = corners(g);
    expect(vs).toHaveLength(36);
    const top = vs.filter(v => v[1] > 1),
      bottom = vs.filter(v => v[1] < 1);
    for (const [x, , z] of bottom) {
      expect(Math.abs(x)).toBeCloseTo(0.1);
      expect(Math.abs(z)).toBeCloseTo(0.2);
    }
    for (const [x, y, z] of top) {
      expect(y).toBeCloseTo(1.05);
      expect(Math.abs(x)).toBeCloseTo(0.05); // half its 0.2 m, shrunk to a half
      expect(Math.abs(z - 0.03)).toBeCloseTo(0.05); // half its 0.4 m, shrunk to a quarter, and leaning 3 cm
    }
  });

  it('leans only across its length: a lean along it would turn the box inside out', () => {
    const g = models.boxGeo([
        [0.2, 0.1, 0.2, 0, 0, 0, '#808080', { to: TaperTo.UP, tip: [0.5, 0.5], lean: [0, -0.5, 0] }],
      ]),
      top = corners(g).filter(v => v[1] > 0);
    expect(top).toHaveLength(18); // its tip face and the top halves of its sides
    for (const [, y] of top) expect(y).toBeCloseTo(0.05);
  });

  it('has one flat normal per face, of unit length, facing out of its middle', () => {
    const g = models.boxGeo([
        [0.2, 0.2, 0.2, 0, 0, 0, '#808080', { to: TaperTo.X_MINUS, tip: [0.4, 0.6], lean: [0, -0.02, 0] }],
      ]),
      n = g.attributes.normal!,
      p = g.attributes.position!;
    for (let face = 0; face < 12; face++) {
      const at = face * 3,
        nx = n.getX(at),
        ny = n.getY(at),
        nz = n.getZ(at);
      expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1);
      for (let k = 1; k < 3; k++) {
        expect(n.getX(at + k)).toBeCloseTo(nx);
        expect(n.getY(at + k)).toBeCloseTo(ny);
        expect(n.getZ(at + k)).toBeCloseTo(nz);
      }
      // the triangle's middle, from the box's middle, points the way its normal does
      let cx = 0,
        cy = 0,
        cz = 0;
      for (let k = 0; k < 3; k++) {
        cx += p.getX(at + k) / 3;
        cy += p.getY(at + k) / 3;
        cz += p.getZ(at + k) / 3;
      }
      expect(cx * nx + cy * ny + cz * nz).toBeGreaterThan(0);
    }
  });
});
