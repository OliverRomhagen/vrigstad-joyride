import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { litAmount, windowLook } from '#game/render/lit-windows';
import { BLOCK_STEP_M, lightPast, WINDOW_SPILL_NAME, WindowSpill } from '#game/render/window-spill';
import { BoundaryKind } from '#world/plot-boundaries';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
const house = { x: 12, z: -30 };
// a slope and a crest, so a cone that kept one height would leave the ground
const groundAt = (x: number, z: number) => 0.3 * x + 2 * Math.exp(-((z + 28) ** 2));

/** a cone's corners, with no fence in its way: 4 rows of 7 */
const CORNERS = 28;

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
    const fenced = build(40, (x, z, r) => lightPast(kindsAt(x, z, r))).mesh?.geometry;
    if (!fenced) throw new Error('no cone');
    const [at, colour, v] = ['position', 'color', 'uv'].map(name => fenced.getAttribute(name)),
      past = { fence: lightPast(1 << BoundaryKind.PICKET), wall: lightPast(1 << BoundaryKind.WALL) },
      seen = { fenceFront: 0, fenceBack: 0, wallFront: 0, wallBack: 0 };
    let atWindow = 1; // the red of the cone's corners by its window, which come first
    for (let i = 0; i < at.count; i++) {
      if (v.getY(i) === 0) atWindow = colour.getX(i);
      const z = at.getZ(i),
        left = colour.getX(i) / atWindow;
      expect(z).toBeLessThan(-26.9 + BLOCK_STEP_M); // the hedge stops it
      expect(v.getY(i)).toBeCloseTo((z + 30 - 0.06) / 3.5, 4);
      // bright, then dim, then dimmer; each edge is sharp, with a corner on either side of it a few cm apart
      const isAt = (edge: number) => Math.abs(z - edge) < 0.15;
      if (isAt(-28.6)) {
        if (left > 0.99) seen.fenceFront++;
        else if (left > past.fence * 0.99) seen.fenceBack++;
      } else if (isAt(-27.8)) {
        if (left > past.fence * 0.99) seen.wallFront++;
        else if (left > past.fence * past.wall * 0.99) seen.wallBack++;
      } else expect(left).toBeCloseTo(z < -28.6 ? 1 : z < -27.8 ? past.fence : past.fence * past.wall, 5);
    }
    expect(Math.min(...Object.values(seen))).toBeGreaterThan(0);
  });

  it('leaves the cones between two stretches of fence as they are, each in its place (#2325)', () => {
    const cones = (geometry: THREE.BufferGeometry | undefined) => {
      if (!geometry) throw new Error('no cone');
      const all: number[][][] = [];
      const [at, colour, uv] = ['position', 'color', 'uv'].map(name => geometry.getAttribute(name));
      for (let i = 0; i < at.count; i++) {
        if (uv.getX(i) === 0 && uv.getY(i) === 0) all.push([]); // a cone's first corner
        all.at(-1)!.push([at.getX(i), at.getY(i), at.getZ(i), colour.getX(i), uv.getX(i), uv.getY(i)]);
      }
      return all;
    };
    const isFence = (x: number, z: number, r: number) =>
      Math.abs(z + 28.5) < r && ((x > 10 && x < 12) || (x > 26 && x < 28));
    const whole = cones(build(40).mesh?.geometry),
      fenced = cones(build(40, (x, z, r) => (isFence(x, z, r) ? 0.5 : 1)).mesh?.geometry),
      dimmed = fenced.flatMap((cone, i) => (cone.length > CORNERS ? [i] : []));
    expect(fenced).toHaveLength(whole.length);
    fenced.forEach((cone, i) => {
      if (dimmed.includes(i))
        expect(cone.slice(0, 7)).toEqual(whole[i].slice(0, 7)); // its row by the window
      else expect(cone).toEqual(whole[i]);
    });
    // some before the first stretch, between the two and after the last
    expect(dimmed[0]).toBeGreaterThan(0);
    expect(dimmed.at(-1)).toBeLessThan(whole.length - 1);
    expect(dimmed.at(-1)! - dimmed[0]).toBeGreaterThan(dimmed.length - 1);
  });

  it('follows the ground past a fence as closely as in the open, wherever the fence stands (#2277)', () => {
    const fences: ((x: number, z: number) => number)[] = [
      ...[-29.7, -28.6, -27.2].map(at => (_x: number, z: number) => z - at), // along the wall
      (x, z) => (Math.floor(x) % 2 ? z + 29.3 : 9), // in stretches a metre long, which end partway across a cone
      (x, z) => (z + 28.5 - (x % 4) * 0.5) / 1.2, // at an angle
    ];
    for (const off of fences) {
      const { mesh, spill } = build(40, (x, z, r) => (Math.abs(off(x, z)) < r ? 0.5 : 1)),
        g = mesh?.geometry;
      if (!g?.index) throw new Error('no cone');
      const at = g.getAttribute('position');
      for (let i = 0; i < g.index.count; i++) {
        // the corners of a triangle are at most a row apart: a third of the light's 3.5 m
        const [p, q] = [g.index.getX(i), g.index.getX(i - (i % 3) + ((i + 1) % 3))];
        expect(Math.abs(at.getZ(p) - at.getZ(q))).toBeLessThan(3.5 / 3 + 1e-4);
      }
      spill.update(1, 21);
      expect(g.drawRange.count).toBe(g.index.count); // every cone is drawn whole, though it has more rows
    }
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
