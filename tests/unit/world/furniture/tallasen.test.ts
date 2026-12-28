// What stands round Tallåsen's pitches (#2530), on the real map.
import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { ROAD_WIDTH_M, RoadClass, type WorldData } from '#world/data';
import { FURNITURE } from '#world/furniture/definitions';
import { type FurniturePlacement, lampEmitters } from '#world/furniture/placement';
import { COURT_FENCE, COURT_GATE, RAIL_GAPS, tallasenFurniture } from '#world/furniture/tallasen';
import { CLUB_BOOTH, CLUB_DECK, CLUB_GATE, landmarkPoint, withLandmarks } from '#world/landmarks';
import { segmentDistance } from '#world/polygon';
import {
  A_PLAN,
  A_RAIL,
  B_PLAN,
  C_PLAN,
  type PitchFrame,
  pitchPoint,
  STREET_FENCE,
  TENNIS_COURT,
} from '#world/tallasen';
import raw from '../../../../data/vrigstad.json';
import { makeWorld } from '../fixture';

const data = withLandmarks(raw as unknown as WorldData),
  items = tallasenFurniture(data),
  byId = (id: string) => items.find(p => p.id === `ovr:tallasen-${id}`)!;
/** the world point `ahead` m in front of an item and `side` m to its side */
const from = ({ x, z, rotationY: r }: FurniturePlacement, side: number, ahead: number) => ({
  x: x + side * Math.cos(r) + ahead * Math.sin(r),
  z: z - side * Math.sin(r) + ahead * Math.cos(r),
});
/** spots all over an item's footprint, no more than about 0.3 m apart */
const spots = (p: FurniturePlacement) => {
  const { widthM: w, depthM: d } = FURNITURE[p.kind],
    n = Math.ceil(w / 0.3),
    m = Math.ceil(d / 0.3);
  return Array.from({ length: (n + 1) * (m + 1) }, (_, i) =>
    from(p, w * ((i % (n + 1)) / n - 0.5), d * (Math.floor(i / (n + 1)) / m - 0.5)),
  );
};
const inFrame = ({ x, z, angle }: PitchFrame, p: { x: number; z: number }) => ({
  u: (p.x - x) * Math.cos(angle) + (p.z - z) * Math.sin(angle),
  v: (p.z - z) * Math.cos(angle) - (p.x - x) * Math.sin(angle),
});

describe('tallasenFurniture', () => {
  it('puts nothing in a world without the ground, and gives everything an id of its own', () => {
    expect(tallasenFurniture(makeWorld())).toEqual([]);
    expect(new Set(items.map(p => p.id)).size).toBe(items.length);
  });

  it('centres a goal on each goal line, its mouth on the line and facing the pitch', () => {
    for (const [name, f] of [
      ['a', A_PLAN],
      ['b', B_PLAN],
      ['c', C_PLAN],
    ] as const)
      for (const [end, sign] of [
        ['north', -1],
        ['south', 1],
      ] as const) {
        const goal = byId(`${name}-goal-${end}`),
          front = FURNITURE[goal.kind].solids![0].z, // a post's middle
          mouth = from(goal, 0, front),
          line = pitchPoint(f, 0, (sign * f.lengthM) / 2);
        expect(Math.hypot(mouth.x - line.x, mouth.z - line.z)).toBeLessThan(0.01);
        const ahead = from(goal, 0, 10);
        expect(Math.hypot(ahead.x - f.x, ahead.z - f.z)).toBeLessThan(f.lengthM / 2);
      }
  });

  it('runs the rail all round the A-plan but for its gaps', () => {
    const rail = items.filter(p => p.kind === 'pitch-rail').map(p => inFrame(A_PLAN, p));
    const covered = (u: number, v: number) =>
      rail.some(r =>
        Math.abs(Math.abs(r.u) - A_RAIL.u) < 0.01
          ? Math.abs(u - r.u) < 0.01 && Math.abs(v - r.v) <= 1.501
          : Math.abs(v - r.v) < 0.01 && Math.abs(u - r.u) <= 1.501,
      );
    const isOpen = (gaps: readonly (readonly [number, number])[], s: number) => gaps.some(([a, b]) => s > a && s < b);
    for (let s = -A_RAIL.v + 0.25; s < A_RAIL.v; s += 0.5) {
      expect(covered(-A_RAIL.u, s)).toBe(!isOpen(RAIL_GAPS.west, s));
      expect(covered(A_RAIL.u, s)).toBe(!isOpen(RAIL_GAPS.east, s));
    }
    for (let s = -A_RAIL.u + 0.25; s < A_RAIL.u; s += 0.5) {
      expect(covered(s, -A_RAIL.v)).toBe(!isOpen(RAIL_GAPS.north, s));
      expect(covered(s, A_RAIL.v)).toBe(!isOpen(RAIL_GAPS.south, s));
    }
  });

  it('fences the tennis court inside its clay, with its net across the middle and no goals on it', () => {
    const court = (p: FurniturePlacement) => {
      const { u, v } = inFrame(TENNIS_COURT, p);
      return Math.abs(u) <= TENNIS_COURT.widthM / 2 && Math.abs(v) <= TENNIS_COURT.lengthM / 2;
    };
    expect(items.filter(p => p.kind === 'tennis-net')).toEqual([byId('court-net')]);
    expect(inFrame(TENNIS_COURT, byId('court-net'))).toEqual({ u: expect.closeTo(0), v: expect.closeTo(0) });
    const fence = items.filter(p => p.kind === 'court-fence' && p.modelId === FURNITURE['court-fence'].modelId); // not the street's chain-link
    expect(fence.length).toBeGreaterThan(30);
    for (const p of fence) {
      const { u, v } = inFrame(TENNIS_COURT, p);
      const onSide = Math.abs(Math.abs(u) - COURT_FENCE.u) < 0.01 && Math.abs(v) < COURT_FENCE.v,
        onEnd = Math.abs(Math.abs(v) - COURT_FENCE.v) < 0.01 && Math.abs(u) < COURT_FENCE.u;
      expect(onSide || onEnd, p.id).toBe(true);
      expect(court(p)).toBe(true);
    }
    expect(items.filter(p => p.kind === 'small-goal' || p.kind === 'football-goal').filter(court)).toEqual([]);
    // the way in: one panel fewer in the south side than in the north
    const panelsIn = (side: string) => fence.filter(p => p.id.includes(`court-${side}-`)).length;
    expect(panelsIn('south')).toBe(panelsIn('north') - 1);
  });

  it('closes the tennis court all round but for its gate', () => {
    const { u, v } = COURT_FENCE;
    const fence = items
      .filter(p => p.kind === 'court-fence' && p.modelId === FURNITURE['court-fence'].modelId)
      .map(p => inFrame(TENNIS_COURT, p));
    const covered = (pu: number, pv: number) =>
      fence.some(f =>
        Math.abs(Math.abs(f.u) - u) < 0.01
          ? Math.abs(pu - f.u) < 0.01 && Math.abs(pv - f.v) <= 1.501
          : Math.abs(pv - f.v) < 0.01 && Math.abs(pu - f.u) <= 1.501,
      );
    const isOpen = (s: number) => COURT_GATE.some(([a, b]) => s > a && s < b);
    expect(COURT_GATE.length).toBeGreaterThan(0);
    // every point of a gate is open and every point outside one closed, so a gate whose edges miss the joins fails
    for (let s = -u + 0.25; s < u; s += 0.5) {
      expect(covered(s, v), `south at ${s}`).toBe(!isOpen(s));
      expect(covered(s, -v), `north at ${s}`).toBe(true);
    }
    for (let s = -v + 0.25; s < v; s += 0.5) {
      expect(covered(-u, s), `west at ${s}`).toBe(true);
      expect(covered(u, s), `east at ${s}`).toBe(true);
    }
  });

  it('leaves the entrance on Industrigatan open in the chain-link, and lines the path with lit lamps and benches', () => {
    const fence = items.filter(p => p.modelId === 'chain-link').map(p => inFrame(STREET_FENCE, p));
    expect(Math.max(...fence.filter(p => p.u < 0).map(p => p.u))).toBeCloseTo(-STREET_FENCE.widthM / 2 - 1.5);
    expect(Math.min(...fence.filter(p => p.u > 0).map(p => p.u))).toBeCloseTo(STREET_FENCE.widthM / 2 + 1.5);
    // the opening holds the gate and the booth and no more: no gap a car fits through beside them
    const westPost = inFrame(STREET_FENCE, landmarkPoint(CLUB_DECK, CLUB_GATE.u0, CLUB_BOOTH.v0)),
      boothEast = inFrame(STREET_FENCE, landmarkPoint(CLUB_DECK, CLUB_BOOTH.u1, CLUB_BOOTH.v0));
    expect(westPost.u - -STREET_FENCE.widthM / 2).toBeLessThan(1);
    expect(westPost.u).toBeGreaterThan(-STREET_FENCE.widthM / 2);
    expect(STREET_FENCE.widthM / 2 - boothEast.u).toBeLessThan(1);
    expect(boothEast.u).toBeLessThan(STREET_FENCE.widthM / 2);
    expect(lampEmitters(items)).toHaveLength(2);
    for (const p of items.filter(p => p.kind === 'bench')) {
      const at = inFrame(A_PLAN, p),
        ahead = inFrame(A_PLAN, from(p, 0, 1));
      expect(at.u).toBeLessThan(-A_RAIL.u);
      expect(ahead.u).toBeGreaterThan(at.u); // facing the pitch
    }
  });

  it('stands clear of itself, the buildings and the roads', () => {
    const buildings = new BuildingIndex(data),
      all = items.map(p => ({ p, at: spots(p) }));
    for (const [i, { p, at }] of all.entries()) {
      for (const q of all.slice(i + 1)) {
        if (Math.hypot(p.x - q.p.x, p.z - q.p.z) > 14) continue;
        if ([p, q.p].every(o => o.kind === 'pitch-rail' || o.kind === 'rail-post')) continue; // the pipes meet on the end posts
        // panels in a row share an end, and the shelters stand in the rail's line
        const d = FURNITURE[q.p.kind];
        const inside = at.some(o => {
          const dx = o.x - q.p.x,
            dz = o.z - q.p.z,
            c = Math.cos(q.p.rotationY),
            s = Math.sin(q.p.rotationY);
          return Math.abs(dx * c - dz * s) < d.widthM / 2 - 0.05 && Math.abs(dx * s + dz * c) < d.depthM / 2 - 0.05;
        });
        expect(inside, `${p.id} in ${q.p.id}`).toBe(false);
      }
      expect(
        at.some(o => buildings.collide({ ...o }, 0.1)),
        p.id,
      ).toBe(false);
      for (const r of data.r) {
        if (r.c > RoadClass.TRACK) continue;
        for (let k = 2; k < r.p.length; k += 2)
          expect(segmentDistance(p.x, p.z, r.p[k - 2], r.p[k - 1], r.p[k], r.p[k + 1]), p.id).toBeGreaterThan(
            ROAD_WIDTH_M[r.c] / 2,
          );
      }
    }
  });
});
