import { describe, expect, it } from 'vitest';
import { BUS_SHELTER, FURNITURE } from '#world/furniture/definitions';
import { FootSolids } from '#world/furniture/foot-solids';
import type { FurniturePlacement } from '#world/furniture/placer';

// a shelter at (10, 5) turned a quarter round: its back, at −z in its own frame, now stands west of its middle, along
// the z axis, and its open front faces east; its right end (+x) comes round to the north (−z)
const shelter: FurniturePlacement = {
  id: 'osm:node/1',
  kind: 'bus-shelter',
  modelId: 'bus-shelter',
  x: 10,
  z: 5,
  rotationY: Math.PI / 2,
  scale: 1,
  source: 'osm',
} as unknown as FurniturePlacement;
const as = (p: object) => p as FurniturePlacement;
const flat = () => 0;
const backX = 10 + (BUS_SHELTER.frameM - BUS_SHELTER.depthM) / 2;
const endZ = 5 - (BUS_SHELTER.widthM - BUS_SHELTER.frameM) / 2;

describe('what stops someone on foot at street furniture', () => {
  it("pushes them out of a turned shelter's back and ends, the nearest way", () => {
    const solids = new FootSolids([shelter], flat),
      behind = { x: backX - 0.2, z: 5 };
    expect(solids.collide(behind, 0.3)).toBe(true);
    expect(behind.x).toBeCloseTo(backX - BUS_SHELTER.frameM / 2 - 0.3); // back out west, behind the glass
    expect(behind.z).toBeCloseTo(5);
    const beside = { x: 10 - 0.175, z: endZ - 0.2 };
    expect(solids.collide(beside, 0.3)).toBe(true);
    expect(beside.z).toBeCloseTo(endZ - BUS_SHELTER.frameM / 2 - 0.3); // out north, beside its end
  });

  it('lets them walk in at the open front and stand inside it', () => {
    const solids = new FootSolids([shelter], flat);
    for (const at of [
      { x: 10.8, z: 5 }, // in front of it
      { x: 10, z: 5 }, // inside, by the bench
      { x: 10, z: endZ + 0.4 }, // inside, by its end
    ]) {
      const o = { ...at };
      expect(solids.collide(o, 0.3)).toBe(false);
      expect(o).toEqual(at);
    }
  });

  it('stops no one where a knocked-over one stood', () => {
    const solids = new FootSolids([shelter], flat, id => id === shelter.id),
      behind = { x: backX - 0.2, z: 5 };
    expect(solids.collide(behind, 0.3)).toBe(false);
    expect(behind.x).toBeCloseTo(backX - 0.2);
  });

  it("walks them under a goal's crossbar, stops them at its posts, and lets a jump clear a low box", () => {
    const goal = as({ ...shelter, id: 'gen:goal', kind: 'football-goal', modelId: 'football-goal', rotationY: 0 }),
      rail = as({ ...shelter, id: 'gen:rail', kind: 'pitch-rail', modelId: 'pitch-rail', x: 40, rotationY: 0 }),
      solids = new FootSolids([goal, rail], flat),
      { solids: parts } = FURNITURE['football-goal'],
      bar = parts!.find(b => b.x === 0 && b.y > 2)!,
      post = parts!.find(b => b.x > 0 && b.y > 1)!,
      under = { x: 10, z: 5 + bar.z };
    expect(solids.collide(under, 0.3)).toBe(false); // under the crossbar, in the mouth
    expect(solids.collide({ x: 10 + post.x, z: 5 + post.z + 0.2 }, 0.3)).toBe(true); // at a post
    const onRail = { x: 40, z: 5 + 0.12 };
    expect(solids.collide({ ...onRail }, 0.3)).toBe(true); // the rail's pipe, at hip height, stops a walk
    expect(solids.collide({ ...onRail }, 0.3, 1.2)).toBe(false); // and not a jump over it
  });

  it('finds a box whose middle is in the next cell of the grid', () => {
    // the shelter's middle just west of a cell's edge (8 m), and someone against its back from just east of it
    const solids = new FootSolids([{ ...shelter, x: 7.9, rotationY: -Math.PI / 2 }], flat),
      o = { x: 7.9 - (BUS_SHELTER.frameM - BUS_SHELTER.depthM) / 2 + 0.2, z: 5 };
    expect(solids.collide(o, 0.3)).toBe(true);
    expect(o.x).toBeGreaterThan(8.6);
  });

  it('slides them round a stop sign’s pole', () => {
    const sign = as({ ...shelter, id: 'gen:sign', kind: 'bus-stop-sign', modelId: 'bus-stop-sign', rotationY: 0.4 }),
      solids = new FootSolids([sign], flat),
      o = { x: 10.2, z: 5.05 };
    expect(solids.collide(o, 0.3)).toBe(true);
    const d = Math.hypot(o.x - 10, o.z - 5);
    expect(d).toBeGreaterThan(0.3); // out of the pole, a little past its middle
    expect(d).toBeLessThan(0.4);
    expect((o.z - 5) / (o.x - 10)).toBeGreaterThan(0); // the way it came from, not thrown sideways
  });
});
