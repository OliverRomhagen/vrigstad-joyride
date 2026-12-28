import { describe, expect, it } from 'vitest';
import { type NavBox, NavGrid } from '#game/sim/nav-grid';

// a 20 m square of half-metre cells, boxes grown by 0.5 m
const grid = (boxes: NavBox[] = []) => {
  const g = new NavGrid({ x0: -10, z0: -10, x1: 10, z1: 10 }, 0.5, 0.5);
  g.rebuild(boxes);
  return g;
};
// a wall 8 m long across x = 0, from z = -4 to 4
const WALL: NavBox = { x: 0, z: 0, yaw: Math.PI / 2, hx: 4, hz: 0.15 };
const legs = (from: [number, number], out: number[]) => {
  const pts: [number, number][] = [from];
  for (let i = 0; i < out.length; i += 2) pts.push([out[i], out[i + 1]]);
  return pts;
};

describe('NavGrid', () => {
  it('goes straight across open ground in one leg', () => {
    const out: number[] = [];
    expect(grid().findPath(-5, 0, 5, 0, out)).toBe(true);
    expect(out).toHaveLength(2);
    expect(out[0]).toBe(5);
  });

  it('goes round a wall in a few straight legs, each clear of it', () => {
    const g = grid([WALL]),
      out: number[] = [];
    expect(g.isFree(0, 0)).toBe(false);
    expect(g.isFree(0.6, 0)).toBe(true); // 0.15 thick, grown by 0.5
    expect(g.findPath(-5, 0, 5, 0, out)).toBe(true);
    const pts = legs([-5, 0], out);
    expect(pts.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < pts.length; i++) expect(g.clearLine(...pts[i - 1], ...pts[i])).toBe(true);
    expect(pts.some(([, z]) => Math.abs(z) > 4.4)).toBe(true); // round its end
    expect(pts.at(-1)![0]).toBe(5);
  });

  it('cuts no corner: a diagonal between two blocked cells is no way through', () => {
    const g = new NavGrid({ x0: 0, z0: 0, x1: 3, z1: 3 }, 1, 0);
    // blocks the cells (1, 0) and (0, 1) only: the diagonal from (0, 0) to (1, 1) would squeeze between them
    g.rebuild([
      { x: 1.5, z: 0.5, yaw: 0, hx: 0.5, hz: 0.5 },
      { x: 0.5, z: 1.5, yaw: 0, hx: 0.5, hz: 0.5 },
    ]);
    expect(g.findPath(0.5, 0.5, 2.5, 2.5, [])).toBe(false);
  });

  it('finds no way to a goal walled in, and leaves the path empty', () => {
    const box = (x: number, z: number, yaw: number): NavBox => ({ x, z, yaw, hx: 3, hz: 0.15 });
    const g = grid([box(0, -3, 0), box(0, 3, 0), box(-3, 0, Math.PI / 2), box(3, 0, Math.PI / 2)]),
      out = [1, 2];
    expect(g.findPath(-8, -8, 0, 0, out)).toBe(false);
    expect(out).toHaveLength(0);
  });

  it('starts from the nearest free cell when the walker stands in a grown box', () => {
    const g = grid([WALL]),
      out: number[] = [];
    expect(g.findPath(-0.4, 0, -5, 0, out)).toBe(true);
    expect(g.isFree(out[0], out[1])).toBe(true);
  });

  it("keeps every straight leg a walker's radius off the boxes, not only the cells it starts and ends in", () => {
    const g = grid([WALL]),
      out: number[] = [];
    g.findPath(-5, 0, 5, 0, out);
    const pts = legs([-5, 0], out);
    for (let i = 1; i < pts.length; i++)
      for (let t = 0; t <= 1; t += 0.02) {
        const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
          z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
        // the wall's nearest point: x = 0 within its thickness, z clamped to its length
        expect(Math.hypot(Math.max(Math.abs(x) - 0.15, 0), Math.max(Math.abs(z) - 4, 0))).toBeGreaterThan(0.35);
      }
  });
});
