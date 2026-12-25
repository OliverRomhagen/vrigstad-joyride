// The gardens on the real map (data/vrigstad.json): inside their own plots, off everything people walk and drive on,
// and the same whatever order the plots come in.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STOOP_W_M } from '#world/building-doors';
import { BuildingIndex } from '#world/buildings';
import { ROAD_WIDTH_M, type WorldData } from '#world/data';
import { frontDoors } from '#world/furniture/homes';
import { houseFronts } from '#world/furniture/houses';
import { BedKind, type FlowerBed, type GardenInput, placeGardens, shrubRadiusM } from '#world/gardens';
import { Heightfield } from '#world/heightfield';
import { GardenMeshes } from '#world/mesh/garden-meshes';
import { layoutPlots, propertyLineM } from '#world/plots';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { classifyStreetscape, sideSpecOf } from '#world/streetscape-rules';
import { VEGETATION_PALETTE } from '#world/vegetation-palette';
import data from '../../../data/vrigstad.json';

const D = data as unknown as WorldData;
const heightfield = new Heightfield(D);
const roads = new RoadNetwork(D, heightfield);
const buildings = new BuildingIndex(D);
const sides = classifyStreetscape(D, roads, buildings);
const plots = layoutPlots({
  data: D,
  roads,
  buildings,
  fronts: houseFronts(D, roads, () => true),
  frontEdgeM: (ri, side) => propertyLineM(sideSpecOf(sides[ri], side), roads.lines[ri].c),
});
const input: GardenInput = {
  data: D,
  roads,
  heightfield,
  buildings,
  plots,
  profileOf: ri => sides[ri].profile,
  trees: [],
  furniture: [],
  shops: new Set(),
};
const layout = placeGardens(input);
const plotOf = new Map(plots.map(p => [p.key, p]));
const doors = frontDoors(input);

/** the corners of a bed, and a shrub's middle and four points round its edge */
const cornersOf = (b: FlowerBed) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, d]) => {
    const [l, w] = [(u * b.lengthM) / 2, (d * b.depthM) / 2];
    return [b.x + b.tx * l - b.tz * w, b.z + b.tz * l + b.tx * w] as const;
  });
const items = [
  ...layout.beds.map(b => ({ id: b.id, points: [[b.x, b.z] as const, ...cornersOf(b)] })),
  ...layout.shrubs.map(s => {
    const r = shrubRadiusM(s);
    const at = [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ].map(([dx, dz]) => [s.x + dx, s.z + dz] as const);
    return { id: s.id, points: at };
  }),
].map(o => {
  const plot = plotOf.get(o.id.split(':')[2]);
  if (!plot) throw new Error(`no plot for ${o.id}`);
  return { ...o, plot };
});
const offending = (bad: (x: number, z: number, plot: (typeof plots)[number]) => boolean) =>
  items.filter(o => o.points.some(([x, z]) => bad(x, z, o.plot))).map(o => o.id);

describe('the gardens on the real map', () => {
  it('gives most houses a garden, of every style, with at most seven things in it', () => {
    const { traditional, suburban, rural, minimal } = layout.gardens;
    expect(Math.min(traditional, suburban, rural, minimal)).toBeGreaterThan(0);
    expect(traditional + suburban + rural + minimal).toBeGreaterThan(plots.length / 2);
    const perPlot = new Map<string, number>();
    for (const { plot } of items) perPlot.set(plot.key, (perPlot.get(plot.key) ?? 0) + 1);
    expect(Math.max(...perPlot.values())).toBeLessThanOrEqual(7);
    expect(new Set(layout.beds.map(b => b.kind))).toEqual(new Set(Object.values(BedKind)));
  });

  it("keeps every plant on its own house's plot, out of every building", () => {
    expect(offending((x, z, plot) => !pointInPolygon(plot.outline, x, z))).toEqual([]);
    expect(offending((x, z) => buildings.collide({ x, z }, 0))).toEqual([]);
  });

  it('keeps driveways, roads and the doors clear', () => {
    const near = (x: number, z: number, p: readonly number[], r: number) => {
      for (let i = 2; i < p.length; i += 2)
        if (segmentDistance(x, z, p[i - 2], p[i - 1], p[i], p[i + 1]) < r) return true;
      return false;
    };
    const drives = plots.flatMap(p => (p.driveway ? [p.driveway] : []));
    expect(offending((x, z) => drives.some(d => near(x, z, d.p, d.widthM / 2)))).toEqual([]);
    const onRoad = (x: number, z: number) => {
      let on = false;
      roads.forEachSegmentNear(x, z, ROAD_WIDTH_M[0], (ax, az, bx, bz, ri) => {
        if (segmentDistance(x, z, ax, az, bx, bz) < ROAD_WIDTH_M[roads.lines[ri].c] / 2) on = true;
      });
      return on;
    };
    expect(offending(onRoad)).toEqual([]);
    // the stoop and a step out from it
    expect(
      offending((x, z, plot) => {
        const d = doors.get(plot.house);
        if (!d) return true;
        const out = (x - d.x) * d.nx + (z - d.z) * d.nz;
        const along = Math.abs((x - d.x) * d.nz - (z - d.z) * d.nx);
        return out > 0 && out < 1.5 && along < STOOP_W_M / 2 - 0.05;
      }),
    ).toEqual([]);
  });

  it('is the same whatever order the plots come in, and leaves shops and kept-clear places alone', () => {
    const ids = (l: typeof layout) => [...l.shrubs, ...l.beds].map(o => `${o.id} ${o.x} ${o.z}`).sort();
    expect(ids(placeGardens({ ...input, plots: [...plots].reverse() }))).toEqual(ids(layout));
    expect(ids(placeGardens({ ...input, shops: new Set(plots.map(p => p.house)) }))).toEqual([]);
    const { x, z } = layout.shrubs[0];
    const kept = placeGardens({ ...input, exclusions: [{ x, z, r: 6 }] });
    expect([...kept.shrubs, ...kept.beds].filter(o => Math.hypot(o.x - x, o.z - z) < 6)).toEqual([]);
  });

  it('keeps off the trees it is given', () => {
    const { x, z } = layout.shrubs[0];
    const kept = placeGardens({ ...input, trees: [x, z, 1] });
    expect(kept.shrubs.filter(s => Math.hypot(s.x - x, s.z - z) < shrubRadiusM(s))).toEqual([]);
  });

  it('keeps clear of a wild shrub out to its edge', () => {
    const { x, z } = layout.shrubs[0];
    const kept = placeGardens({ ...input, wildShrubs: [{ x, z, r: 1.4 }] });
    expect(kept.shrubs.filter(s => Math.hypot(s.x - x, s.z - z) < 1.4 + shrubRadiusM(s))).toEqual([]);
    const bedCorners = kept.beds.flatMap(b => cornersOf(b));
    expect(bedCorners.filter(([bx, bz]) => Math.hypot(bx - x, bz - z) < 1.4)).toEqual([]);
  });

  it("turns a straight bed's edging straight out, along its whole length", () => {
    const bed: FlowerBed = {
      id: 'b',
      kind: BedKind.WALL,
      x: 0,
      z: 0,
      tx: 1,
      tz: 0,
      lengthM: 4,
      depthM: 0.7,
      accent: 0,
    };
    const draw = new GardenMeshes(
      { shrubs: [], beds: [bed] },
      { groundAt: () => 0, colour: t => new THREE.Color(VEGETATION_PALETTE[t]), reachM: 50 },
    );
    const [mesh] = draw.meshes;
    const [pos, nor] = ['position', 'normal'].map(a => mesh.geometry.getAttribute(a));
    let front = 0;
    for (let i = 0; i < nor.count; i++) {
      if (nor.getY(i) !== 0) continue; // only the rim's sides stand upright
      const [x, z] = [pos.getX(i) + mesh.position.x, pos.getZ(i) + mesh.position.z];
      const [nx, nz] = [nor.getX(i), nor.getZ(i)];
      expect(Math.max(Math.abs(nx), Math.abs(nz))).toBeCloseTo(1);
      expect(nx * x + nz * z).toBeGreaterThan(0);
      if (nz > 0.9) front++;
    }
    expect(front).toBe(18); // three pieces of two triangles
    draw.dispose();
  });

  it('draws finite meshes within 150 000 triangles, and hides the ones out of reach', () => {
    const groundAt = (px: number, pz: number) => heightfield.heightAt(px, pz);
    const draw = new GardenMeshes(layout, {
      groundAt,
      colour: t => new THREE.Color(VEGETATION_PALETTE[t]),
      reachM: 50,
    });
    expect(draw.triangles).toBeGreaterThan(0);
    expect(draw.triangles).toBeLessThan(150_000);
    for (const m of draw.meshes)
      for (const a of ['position', 'normal', 'color'])
        expect((m.geometry.getAttribute(a).array as Float32Array).every(Number.isFinite)).toBe(true);
    const b = layout.beds[0];
    draw.update(b.x, b.z);
    const visible = draw.meshes.filter(m => m.visible).length;
    expect(visible).toBeGreaterThan(0);
    expect(visible).toBeLessThan(draw.meshes.length);
    draw.update(1e5, 1e5);
    expect(draw.meshes.some(m => m.visible)).toBe(false);
    draw.dispose();
  });
});
