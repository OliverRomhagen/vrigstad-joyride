import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { litAmount, windowLook } from '#game/render/lit-windows';
import { BLOCK_STEP_M, lightPast, WINDOW_SPILL_NAME, WindowSpill } from '#game/render/window-spill';
import { BoundaryKind } from '#world/plot-boundaries';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
const house = { x: 12, z: -30 };
// a slope and a crest, so a cone that kept one height would leave the ground
const groundAt = (x: number, z: number) => 0.3 * x + 2 * Math.exp(-((z + 28) ** 2));

/** a cone's corners: 5 rows of 7 */
const CORNERS = 35;

/** `n` windows of one house along a wall running east, its outward normal south (+z) */
function build(n: number, lightPastAt: (x: number, z: number, r: number) => number = () => 1) {
  const scene = new THREE.Scene(),
    spill = new WindowSpill(doc);
  for (let w = 0; w < n; w++) spill.add(w, -30, 0, 1, 1, 0, 1, house, w);
  spill.finish(scene, groundAt, lightPastAt);
  return { scene, spill, mesh: scene.getObjectByName(WINDOW_SPILL_NAME) as THREE.Mesh | undefined };
}

describe('WindowSpill', () => {
  it('makes a cone for exactly the windows that roll lit, and no mesh with none', () => {
    const { spill, mesh } = build(200);
    let lit = 0;
    for (let w = 0; w < 200; w++) if (windowLook(house.x, house.z, w).lit) lit++;
    expect(spill.count).toBe(lit);
    expect(lit).toBeGreaterThan(0);
    expect(mesh?.geometry.getAttribute('position').count).toBe(CORNERS * lit);
    expect(build(0).mesh).toBeUndefined();
  });

  it('puts every corner of a cone just over the ground, and out from the wall', () => {
    const pos = build(40).mesh?.geometry.getAttribute('position');
    if (!pos) throw new Error('no cone');
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i) - groundAt(pos.getX(i), pos.getZ(i))).toBeCloseTo(0.05, 5);
      expect(pos.getZ(i)).toBeGreaterThan(-30); // out on the +z side
    }
  });

  it('ends at a hedge outside the window, cut off there rather than squeezed, and goes on beside it (#1392)', () => {
    // a hedge 0.7 m thick from z = -28.5, along the wall as far as x = 20
    const hedge = (x: number, z: number, r: number) => (x < 20 + r && z > -28.5 - r && z < -27.8 + r ? 0 : 1),
      cut = build(40, hedge).mesh?.geometry,
      whole = build(40).mesh?.geometry;
    if (!cut || !whole) throw new Error('no cone');
    const at = cut.getAttribute('position'),
      full = whole.getAttribute('position'),
      v = cut.getAttribute('uv');
    let stopped = 0,
      past = 0;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      if (x < 20) expect(z).toBeLessThan(-28.5 + BLOCK_STEP_M);
      else if (z > -28) past++;
      if (z < full.getZ(i) - 1e-6) stopped++;
      expect(at.getY(i) - groundAt(x, z)).toBeCloseTo(0.05, 5); // on the ground where it now ends
      expect(v.getY(i)).toBeCloseTo((z + 30 - 0.06) / 3.5, 4); // as bright as it was there
    }
    expect(stopped).toBeGreaterThan(0);
    expect(past).toBeGreaterThan(0);
  });

  it('goes on past a picket fence, dimmer, and dimmer again past a low wall, to a hedge (#2277)', () => {
    // 0.1 m thick at z = -28.6, a wall 0.55 m thick from -27.8, and a hedge from -26.9: 1.4, 2.2 and 3.1 m out
    const kindsAt = (_x: number, z: number, r: number) => {
      const within = (from: number, to: number) => z > from - r && z < to + r;
      return (
        (within(-28.6, -28.5) ? 1 << BoundaryKind.PICKET : 0) |
        (within(-27.8, -27.25) ? 1 << BoundaryKind.WALL : 0) |
        (within(-26.9, -26.2) ? 1 << BoundaryKind.HEDGE : 0)
      );
    };
    const fenced = build(40, (x, z, r) => lightPast(kindsAt(x, z, r))).mesh?.geometry,
      open = build(40).mesh?.geometry;
    if (!fenced || !open) throw new Error('no cone');
    const [at, colour, v] = ['position', 'color', 'uv'].map(name => fenced.getAttribute(name)),
      whole = open.getAttribute('color'),
      seen = { before: 0, after: 0, pastBoth: 0 };
    for (let i = 0; i < at.count; i++) {
      const z = at.getZ(i),
        left = colour.getX(i) / whole.getX(i);
      expect(z).toBeLessThan(-26.9 + BLOCK_STEP_M); // the hedge stops it
      expect(v.getY(i)).toBeCloseTo((z + 30 - 0.06) / 3.5, 4);
      if (z < -28.6 - BLOCK_STEP_M / 2) expect(left).toBeCloseTo(1, 5);
      else if (z < -28.4)
        left > 0.99 ? seen.before++ : seen.after++; // two corners at the fence, one bright and one dim: a sharp edge
      else if (z > -27.2) {
        expect(left).toBeCloseTo(lightPast(1 << BoundaryKind.PICKET) * lightPast(1 << BoundaryKind.WALL), 5);
        seen.pastBoth++;
      }
    }
    expect(Math.min(...Object.values(seen))).toBeGreaterThan(0);
  });

  it('lets light past by what stands there: all of it past chain-link, none past a hedge, and the closest of two', () => {
    const past = (...kinds: BoundaryKind[]) => lightPast(kinds.reduce<number>((bits, k) => bits | (1 << k), 0));
    expect(past()).toBe(1);
    expect(past(BoundaryKind.MESH)).toBe(1);
    for (const k of [BoundaryKind.PICKET, BoundaryKind.WALL]) {
      expect(past(k)).toBeGreaterThan(0);
      expect(past(k)).toBeLessThan(1);
    }
    expect(past(BoundaryKind.HEDGE)).toBe(0);
    expect(past(BoundaryKind.BOARD)).toBe(0);
    expect(past(BoundaryKind.PICKET, BoundaryKind.HEDGE)).toBe(0);
  });

  it('shows nothing by day and fades in with the dark, as the panes do', () => {
    const { spill, mesh } = build(40);
    if (!mesh) throw new Error('no cone');
    const strength = () => (mesh.material as THREE.MeshBasicMaterial).color.r;
    spill.update(0, 21);
    expect(mesh.visible).toBe(false);
    spill.update(0.35, 21);
    expect(mesh.visible).toBe(true);
    expect(strength()).toBeCloseTo(litAmount(0.35), 5);
    spill.update(1, 21);
    expect(strength()).toBe(1);
  });

  it('puts a cone out with its window', () => {
    const { spill, mesh } = build(400),
      shown = (hour: number) => {
        spill.update(1, hour);
        const g = mesh?.geometry as THREE.BufferGeometry,
          cones = new Set<number>();
        for (let i = 0; i < g.drawRange.count; i++) cones.add(Math.floor((g.index?.getX(i) as number) / CORNERS));
        return cones;
      };
    // the cones are made in the windows' order, for the lit ones only
    const beds: number[] = [];
    for (let w = 0; w < 400; w++) {
      const { lit, bedtime } = windowLook(house.x, house.z, w);
      if (lit) beds.push(bedtime);
    }
    expect(shown(21).size).toBe(spill.count);
    const upLate = beds.flatMap((bed, i) => (bed < 0.1 ? [i] : []));
    expect(upLate.length).toBeGreaterThan(0);
    expect(shown(2)).toEqual(new Set(upLate));
  });

  it('frees its geometry, material and texture on dispose', () => {
    const { spill, mesh } = build(40);
    const material = mesh?.material as THREE.MeshBasicMaterial;
    const freed = vi.fn();
    mesh?.geometry.addEventListener('dispose', freed);
    material.addEventListener('dispose', freed);
    material.map?.addEventListener('dispose', freed);
    spill.dispose();
    expect(freed).toHaveBeenCalledTimes(3);
  });
});
