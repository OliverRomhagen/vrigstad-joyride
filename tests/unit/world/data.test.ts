import { describe, expect, it } from 'vitest';
import {
  BuildingKind,
  CrossingKind,
  Kerb,
  LandUse,
  ParkingKind,
  ParkingOrientation,
  PoiKind,
  PoiMatch,
  ROAD_WIDTH_M,
  RoadClass,
  RoadUse,
  SideState,
  StreetParking,
  Surface,
  surfaceOf,
  torgetDistance,
  WaterwayKind,
  type WorldData,
} from '#world/data';
import data from '../../../data/vrigstad.json';

// The pages import the JSON without type checks, so this is what holds tools/process.py to WorldData.
const codes = (kinds: Record<string, number>) => new Set(Object.values(kinds));

describe('data/vrigstad.json', () => {
  it('has a full elevation grid on square cells, with Torget inside the bounds', () => {
    const [x0, z0, x1, z1] = data.bounds;
    expect(data.elev).toHaveLength(data.nx * data.nz);
    expect((x1 - x0) / (data.nx - 1)).toBeCloseTo((z1 - z0) / (data.nz - 1), 9);
    expect(x0 < 0 && z0 < 0 && x1 > 0 && z1 > 0).toBe(true);
  });

  it('uses only the class codes data.ts names', () => {
    const roadClasses = codes(RoadClass);
    for (const r of data.r) expect(roadClasses).toContain(r.c);
    const buildingKinds = codes(BuildingKind);
    for (const b of data.b) expect(buildingKinds).toContain(b.k);
    const waterwayKinds = codes(WaterwayKind);
    for (const w of data.ww) expect(waterwayKinds).toContain(w.k);
    const landUses = codes(LandUse);
    for (const l of data.l) expect(landUses).toContain(l.k);
    for (const l of data.labels) expect(['p', 'w']).toContain(l.k);
  });

  it('keeps points of interest with real kinds and buildings, and the two petrol stations among them', () => {
    const kinds = codes(PoiKind);
    const matches = codes(PoiMatch);
    for (const p of data.poi) {
      expect(kinds).toContain(p.k);
      if ('b' in p) {
        expect(matches).toContain(p.m);
        expect(data.b[p.b as number]).toBeDefined();
      }
    }
    const fuel = data.poi.filter(p => p.k === PoiKind.FUEL);
    expect(fuel.map(p => p.br ?? p.n).sort()).toEqual(['Circle K', 'Qstar Vrigstad']);
    for (const p of fuel) expect(p.b).toBeDefined();
  });

  it('has a width for every road class', () => {
    expect(ROAD_WIDTH_M).toHaveLength(Object.keys(RoadClass).length);
  });

  it('gives every ridge five numbers', () => {
    for (const b of data.b) if ('g' in b) expect(b.g).toHaveLength(5);
  });

  it('uses only the streetscape codes data.ts names', () => {
    // the optional fields are absent from the JSON's inferred type when the snapshot has none, so read it as WorldData
    const w = data as unknown as WorldData;
    const pair = (v: number[] | undefined, kinds: Record<string, number>) => {
      if (!v) return;
      expect(v).toHaveLength(2);
      for (const c of v) expect(codes(kinds)).toContain(c);
    };
    const ids = new Set<string>();
    for (const r of w.r) {
      expect(Number.isInteger(r.i)).toBe(true);
      const id = r.i + ':' + (r.j ?? '');
      expect(ids).not.toContain(id);
      ids.add(id);
      if (r.s !== undefined) expect(codes(RoadUse)).toContain(r.s);
      if (r.sf !== undefined) expect(codes(Surface)).toContain(r.sf);
      if (r.w !== undefined) expect(r.w).toBeGreaterThan(0);
      pair(r.sw, SideState);
      pair(r.ssf, Surface);
      pair(r.pk, StreetParking);
      pair(r.po, ParkingOrientation);
      if (r.sww) for (const v of r.sww) expect(v === 0 || (v >= 0.8 && v <= 6)).toBe(true);
      if (r.br) {
        expect(Object.keys(r.br).every(k => k === 'l' || k === 'cy')).toBe(true);
        if (r.br.l !== undefined) expect(Number.isInteger(r.br.l)).toBe(true);
      }
    }
    // the six mapped bridges (#238), each with its layer
    expect(w.r.filter(r => r.br).map(r => [r.i, r.br?.l, r.br?.cy])).toEqual([
      [48174896, 1, undefined],
      [48401500, 1, 1],
      [48401503, 1, 1],
      [48401511, 1, 1],
      [57834128, 1, undefined],
      [58102458, 1, undefined],
    ]);
    for (const a of w.pa ?? []) {
      expect(codes(ParkingKind)).toContain(a.k);
      if (a.sf !== undefined) expect(codes(Surface)).toContain(a.sf);
      expect(a.p.length).toBeGreaterThanOrEqual(6);
    }
    for (const x of w.x ?? []) {
      expect(codes(CrossingKind)).toContain(x.k);
      if (x.kb !== undefined) expect(codes(Kerb)).toContain(x.kb);
      if (x.r !== undefined) expect(w.r[x.r].p[(x.v ?? -1) * 2]).toBe(x.x);
    }
    for (const k of w.kb ?? []) expect(codes(Kerb)).toContain(k.kb);
    expect((w.t ?? []).length % 2).toBe(0);
  });
});

describe('surfaceOf (#399)', () => {
  it('reads a mapped surface, whatever the class', () => {
    expect(surfaceOf({ c: RoadClass.PRIMARY, sf: Surface.PAVING })).toBe(Surface.PAVING);
    expect(surfaceOf({ c: RoadClass.PATH, sf: Surface.ASPHALT })).toBe(Surface.ASPHALT); // a cycle path
    expect(surfaceOf({ c: RoadClass.STREET, sf: Surface.GRAVEL })).toBe(Surface.GRAVEL);
  });

  it('makes untagged car roads asphalt, tracks gravel and paths unpaved', () => {
    for (const c of [RoadClass.PRIMARY, RoadClass.SECONDARY, RoadClass.STREET, RoadClass.SERVICE])
      expect(surfaceOf({ c })).toBe(Surface.ASPHALT);
    expect(surfaceOf({ c: RoadClass.TRACK })).toBe(Surface.GRAVEL);
    expect(surfaceOf({ c: RoadClass.PATH })).toBe(Surface.UNPAVED);
    expect(surfaceOf({ c: RoadClass.STREET, sf: Surface.UNKNOWN })).toBe(Surface.ASPHALT);
  });
});

describe('torgetDistance', () => {
  it('measures from the Torget label, and is far from everywhere in a world without one', () => {
    const labels = [
      { t: 'Slättsjön', x: 0, z: 0, k: 'w' },
      { t: 'Torget', x: 10, z: -20, k: 'p' },
    ];
    expect(torgetDistance({ labels }, 13, -16)).toBe(5);
    expect(torgetDistance({ labels: [] }, 0, 0)).toBe(Infinity);
  });
});
