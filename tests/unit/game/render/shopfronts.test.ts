import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LitWindows } from '#game/render/lit-windows';
import { lightShopfronts } from '#game/render/shopfronts';
import { WindowSpill } from '#game/render/window-spill';
import { LIT_SHARE, LIT_SHOP_SHARE, windowRoll } from '#game/window-lights';
import type { Shopfront } from '#world/signage';

/** a 10 m front along x, facing north, its 1.6 m double door in the middle: glass from 0.5 to 9.5 m */
const front: Shopfront = {
  building: 0,
  ax: 0,
  az: 0,
  ux: 1,
  uz: 0,
  nx: 0,
  nz: -1,
  len: 10,
  y0: 1,
  y1: 3.6,
  entranceAt: 5,
  entranceW: 1.6,
  entranceH: 2.3,
  doubleEntrance: true,
};

/** the panes and cones lightShopfronts adds, as the lit windows get them */
function light(f: Shopfront) {
  const panes: { x0: number; x1: number; y0: number; y1: number; roll: number; share?: number }[] = [],
    cones: { x: number; w: number; roll: number; share?: number }[] = [];
  lightShopfronts(
    [f],
    {
      add: (x, y, _z, _ux, _uz, halfW, halfH, at, window, share) =>
        panes.push({
          x0: x - halfW,
          x1: x + halfW,
          y0: y - halfH,
          y1: y + halfH,
          roll: windowRoll(at.x, at.z, window),
          share,
        }),
    },
    {
      add: (x, _z, _nx, _nz, _ux, _uz, w, at, window, share) =>
        cones.push({ x, w, roll: windowRoll(at.x, at.z, window), share }),
    },
  );
  return { panes, cones };
}

describe('lightShopfronts', () => {
  it('lights the glass between the bars, and never a bar', () => {
    const { panes } = light(front);
    // 3.7 m of glass each side of the door is two bays; the door is two leaves, with a strip of glass over it
    expect(panes).toHaveLength(2 + 2 + 2 + 1);
    for (const p of panes) {
      expect(p.x0).toBeGreaterThan(0.5);
      expect(p.x1).toBeLessThan(9.5);
      expect(p.y1).toBeLessThanOrEqual(3.6 - 0.12 + 1e-9); // under the header
    }
    const over = panes.filter(p => p.y0 > 3.3); // the strip: over the door's own bar, from 3.42 m
    expect(over).toHaveLength(1);
    expect(over[0]).toMatchObject({
      x0: expect.closeTo(4.2, 6),
      x1: expect.closeTo(5.8, 6),
      y0: expect.closeTo(3.42, 6),
    });
    const along = panes.filter(p => !over.includes(p)).sort((a, b) => a.x0 - b.x0);
    for (let i = 1; i < along.length; i++) expect(along[i].x0 - along[i - 1].x1).toBeGreaterThan(0.03); // a bar between
  });

  it('lights nothing over an entrance that reaches the header', () => {
    expect(light({ ...front, entranceH: 2.4 }).panes).toHaveLength(6);
  });

  it('lights a shop as a whole, and more shops than houses’ windows', () => {
    const { panes, cones } = light(front);
    expect(new Set([...panes, ...cones].map(p => p.roll)).size).toBe(1);
    expect(new Set([...panes, ...cones].map(p => p.share))).toEqual(new Set([LIT_SHOP_SHARE]));
    expect(LIT_SHOP_SHARE).toBeGreaterThan(LIT_SHARE);
  });

  it('keeps every lit shop on at 02:00, when most houses’ windows are out', () => {
    const scene = new THREE.Scene(),
      lit = new LitWindows(),
      spill = new WindowSpill({ createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never);
    lightShopfronts(
      Array.from({ length: 40 }, (_, i) => ({ ...front, ax: 20 * i })),
      lit,
      spill,
    );
    lit.finish(scene);
    spill.finish(
      scene,
      () => 0,
      () => false,
    );
    lit.update(1, 2);
    spill.update(1, 2);
    expect(lit.count).toBeGreaterThan(0);
    for (const { geometry } of scene.children as THREE.Mesh[])
      expect(geometry.drawRange.count).toBe(geometry.index?.count);
  });

  it('covers the whole glass with cones of light no wider than 6 m', () => {
    const { cones } = light({ ...front, len: 21 }); // 20 m of glass
    expect(cones).toHaveLength(4);
    expect(cones.reduce((sum, c) => sum + c.w, 0)).toBeCloseTo(20, 6);
    expect(cones[0].x - cones[0].w / 2).toBeCloseTo(0.5, 6);
  });
});
