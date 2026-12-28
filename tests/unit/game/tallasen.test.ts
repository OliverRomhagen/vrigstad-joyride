import { describe, expect, it } from 'vitest';
import { gatewayById } from '#game/sim/gateways';
import {
  TALLASEN_ENTRANCE,
  TALLASEN_RAIL,
  TALLASEN_SCOREBOARD,
  TALLASEN_SIGN,
  TALLASEN_SPECTATOR_BENCH,
  TALLASEN_TEAM_BENCH,
  type TallasenLayout,
  TallasenPropKind,
  tallasenBuildings,
  tallasenLayout,
  tallasenProps,
  tallasenSite,
  tallasenSolids,
  tallasenSpecs,
} from '#game/sim/tallasen';
import type { WorldData } from '#world/data';
import { pointInPolygon, polygonArea } from '#world/polygon';
import data from '../../../data/vrigstad.json';

const D = data as unknown as WorldData;

/** A point (x, z) in a layout's pitch frame: along the pitch and across it (m). */
function local(layout: TallasenLayout, x: number, z: number) {
  const { centre, along, across } = layout.pitch,
    dx = x - centre.x,
    dz = z - centre.z;
  return { u: dx * along.x + dz * along.z, v: dx * across.x + dz * across.z };
}

/** The four corners of a rectangle in world metres, turned by three's rotation.y. */
function corners(x: number, z: number, widthM: number, depthM: number, rotationY: number) {
  const c = Math.cos(rotationY),
    s = Math.sin(rotationY),
    out: { x: number; z: number }[] = [];
  for (const [lx, lz] of [
    [-widthM / 2, -depthM / 2],
    [widthM / 2, -depthM / 2],
    [widthM / 2, depthM / 2],
    [-widthM / 2, depthM / 2],
  ])
    out.push({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
  return out;
}

/** The pitch-frame u range (m) of a rail panel. */
function panelU(layout: TallasenLayout, p: { x: number; z: number; rotationY: number; lengthM: number }) {
  const c = Math.cos(p.rotationY),
    s = Math.sin(p.rotationY),
    half = p.lengthM / 2;
  const a = local(layout, p.x - c * half, p.z + s * half),
    b = local(layout, p.x + c * half, p.z - s * half);
  return { a, b, u0: Math.min(a.u, b.u), u1: Math.max(a.u, b.u) };
}

describe('Tallåsen building guards (#2530)', () => {
  it('picks 136/137/138 on the real data', () => {
    const warnings: string[] = [];
    const found = tallasenBuildings(D, m => warnings.push(m));
    expect(found).toEqual({ clubhouse: 136, changing: 137, store: 138 });
    expect(warnings).toEqual([]);
  });

  it('skips a building that has been renumbered or moved', () => {
    const warnings: string[] = [];
    const moved = {
      ...D,
      b: D.b.map((b, i) => (i === 136 ? { ...b, p: [0, 0, 4, 0, 4, 4, 0, 4] } : b)),
    };
    const found = tallasenBuildings(moved, m => warnings.push(m));
    expect(found).toEqual({ clubhouse: null, changing: 137, store: 138 });
    expect(warnings.some(m => m.includes('136'))).toBe(true);
  });

  it('skips every building when the data has none of them', () => {
    const warnings: string[] = [];
    const found = tallasenBuildings({ ...D, b: [] }, m => warnings.push(m));
    expect(found).toEqual({ clubhouse: null, changing: null, store: null });
    expect(warnings.length).toBe(3);
  });
});

describe('Tallåsen layout (#2530)', () => {
  const layout = tallasenLayout(D)!;

  it('is anchored to the main pitch and deterministic', () => {
    expect(layout).not.toBeNull();
    expect(layout.pitch.index).toBe(44);
    expect(tallasenLayout(D)).toEqual(layout);
    expect(tallasenSolids(layout)).toEqual(tallasenSolids(tallasenLayout(D)!));
    expect(tallasenProps(layout)).toEqual(tallasenProps(tallasenLayout(D)!));
  });

  it('puts the entrance on the main side nearest the clubhouse, facing in', () => {
    const clubhouse = D.b[136]!,
      c = cornerCentre(clubhouse.p),
      club = local(layout, c.x, c.z);
    expect(Math.sign(club.v)).toBe(layout.pitch.mainSide);
    const entrance = local(layout, layout.entrance.x, layout.entrance.z);
    expect(Math.abs(entrance.v)).toBeCloseTo(layout.pitch.railHalfWidthM, 5);
    expect(Math.abs(entrance.u)).toBeLessThan(layout.pitch.railHalfLengthM);
    const fx = Math.sin(layout.entrance.h),
      fz = -Math.cos(layout.entrance.h);
    expect(
      fx * (layout.pitch.centre.x - layout.entrance.x) + fz * (layout.pitch.centre.z - layout.entrance.z),
    ).toBeGreaterThan(0);
    // the go spot is in from the gap, facing the pitch: far enough that the camera, 6.2 m behind you on foot
    // (render/camera-rig.ts), stands inside the rail, not in the clubhouse a few metres outside it
    const spot = local(layout, layout.spot.x, layout.spot.z);
    expect(spot.u).toBeCloseTo(entrance.u, 5);
    expect(layout.pitch.railHalfWidthM - Math.abs(spot.v)).toBeGreaterThan(6.2);
    expect(Math.hypot(layout.spot.x - layout.entrance.x, layout.spot.z - layout.entrance.z)).toBeGreaterThan(1.6);
  });

  it('places both goals on the goal lines of the main pitch', () => {
    expect(layout.goals).toHaveLength(2);
    const solids = tallasenSolids(layout);
    for (const goal of layout.goals) {
      const dx = goal.x - goal.anchorX,
        dz = goal.z - goal.anchorZ,
        fx = Math.sin(goal.h),
        fz = -Math.cos(goal.h);
      expect(dx * fx + dz * fz).toBeCloseTo(-goal.depthM / 2, 5);
      expect(Math.abs(dx * -fz + dz * fx)).toBeLessThan(1e-6); // behind the goal-line middle
      // the goal's rectangle reaches from the goal line outward, centred across the pitch
      const cs = corners(goal.x, goal.z, goal.widthM, goal.depthM, goal.rotationY).map(c => local(layout, c.x, c.z));
      const us = cs.map(c => Math.abs(c.u)),
        vs = cs.map(c => c.v);
      const goalLine = Math.min(...us),
        expected = Math.max(
          ...layout.goals.map(g => Math.hypot(g.anchorX - layout.pitch.centre.x, g.anchorZ - layout.pitch.centre.z)),
        );
      expect(goalLine).toBeCloseTo(expected, 5);
      expect(Math.max(...us)).toBeCloseTo(expected + goal.depthM, 5);
      expect(Math.min(...vs)).toBeCloseTo(-goal.widthM / 2, 5);
      expect(Math.max(...vs)).toBeCloseTo(goal.widthM / 2, 5);
      // a solid matches the goal's footprint
      const area = goal.widthM * goal.depthM;
      expect(
        solids.some(p => {
          const centre = cornerCentre(p),
            c = local(layout, centre.x, centre.z);
          return (
            Math.abs(polygonArea(p) - area) < 1e-6 &&
            Math.hypot(centre.x - goal.x, centre.z - goal.z) < 1e-6 &&
            Math.abs(c.v) < 1e-6
          );
        }),
      ).toBe(true);
    }
  });

  it('puts the benches, scoreboard and sign outside the touchlines', () => {
    const outsidePlayingRect = (x: number, z: number, w: number, d: number, rot: number) => {
      for (const c of corners(x, z, w, d, rot)) {
        const p = local(layout, c.x, c.z);
        expect(Math.abs(p.u) < layout.pitch.halfLengthM && Math.abs(p.v) < layout.pitch.halfWidthM).toBe(false);
      }
    };
    expect(layout.teamBenches).toHaveLength(2);
    for (const b of layout.teamBenches) {
      outsidePlayingRect(b.x, b.z, b.lengthM, b.depthM, b.rotationY);
      const c = local(layout, b.x, b.z);
      expect(Math.sign(c.v)).toBe(layout.pitch.mainSide);
      expect(Math.abs(c.v)).toBeGreaterThan(layout.pitch.halfWidthM);
      expect(Math.abs(c.v)).toBeLessThan(layout.pitch.railHalfWidthM);
    }
    expect(layout.spectatorBenches).toHaveLength(4);
    for (const b of layout.spectatorBenches) {
      outsidePlayingRect(b.x, b.z, b.lengthM, b.depthM, b.rotationY);
      const c = local(layout, b.x, b.z);
      expect(Math.sign(c.v)).toBe(layout.pitch.mainSide);
      expect(Math.abs(c.v)).toBeGreaterThan(layout.pitch.railHalfWidthM);
    }
    expect(layout.scoreboard).toBeTruthy();
    outsidePlayingRect(
      layout.scoreboard.x,
      layout.scoreboard.z,
      layout.scoreboard.widthM,
      layout.scoreboard.depthM,
      layout.scoreboard.rotationY,
    );
    outsidePlayingRect(layout.sign.x, layout.sign.z, layout.sign.widthM, layout.sign.depthM, layout.sign.rotationY);
  });

  it('builds a rail ring with a gap at the entrance', () => {
    expect(layout.railPanels.length).toBeGreaterThan(100);
    expect(layout.railPanels.every(p => p.lengthM <= TALLASEN_RAIL.PANEL_MAX_M + 1e-6)).toBe(true);
    const entrance = local(layout, layout.entrance.x, layout.entrance.z),
      gap0 = entrance.u - TALLASEN_ENTRANCE.GAP_M / 2,
      gap1 = entrance.u + TALLASEN_ENTRANCE.GAP_M / 2,
      rW = layout.pitch.railHalfWidthM,
      rL = layout.pitch.railHalfLengthM;
    let left = false,
      right = false,
      opposite = 0,
      ends = 0;
    for (const p of layout.railPanels) {
      const { a, b, u0, u1 } = panelU(layout, p);
      // a panel's ends sit on the ring
      for (const e of [a, b]) {
        const onSide = Math.abs(Math.abs(e.v) - rW) < 0.05;
        const onEnd = Math.abs(Math.abs(e.u) - rL) < 0.05;
        expect(onSide || onEnd).toBe(true);
      }
      if (Math.abs(a.v - layout.pitch.mainSide * rW) < 0.05 && Math.abs(b.v - layout.pitch.mainSide * rW) < 0.05) {
        // main side: no panel crosses the entrance gap
        expect(u1 <= gap0 + 1e-6 || u0 >= gap1 - 1e-6).toBe(true);
        if (Math.abs(u1 - gap0) < 1e-6) left = true;
        if (Math.abs(u0 - gap1) < 1e-6) right = true;
      } else if (Math.abs(a.v + layout.pitch.mainSide * rW) < 0.05) opposite++;
      else ends++;
    }
    expect(left).toBe(true);
    expect(right).toBe(true);
    expect(opposite).toBeGreaterThan(0);
    expect(ends).toBeGreaterThan(0);
    expect(layout.railPosts.length).toBeGreaterThan(layout.railPanels.length);
  });

  it('returns valid solid polygons for the goals, benches, boards and rail', () => {
    const solids = tallasenSolids(layout);
    expect(solids).toHaveLength(15);
    for (const p of solids) {
      expect(p.length).toBeGreaterThanOrEqual(6);
      expect(p.length % 2).toBe(0);
      expect(p.every(Number.isFinite)).toBe(true);
      expect(polygonArea(p)).toBeGreaterThan(0);
    }
  });

  it('lists every prop once with its box and mass', () => {
    const props = tallasenProps(layout),
      byKind = (kind: TallasenPropKind) => props.filter(p => p.kind === kind);
    expect(byKind(TallasenPropKind.GOAL)).toHaveLength(2);
    expect(byKind(TallasenPropKind.TEAM_BENCH)).toHaveLength(2);
    expect(byKind(TallasenPropKind.SPECTATOR_BENCH)).toHaveLength(4);
    expect(byKind(TallasenPropKind.SCOREBOARD)).toHaveLength(1);
    expect(byKind(TallasenPropKind.ENTRANCE_SIGN)).toHaveLength(1);
    expect(byKind(TallasenPropKind.RAIL_PANEL)).toHaveLength(layout.railPanels.length);
    for (const p of props) {
      expect(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.rotationY)).toBe(true);
      expect(p.widthM).toBeGreaterThan(0);
      expect(p.depthM).toBeGreaterThan(0);
      expect(p.heightM).toBeGreaterThan(0);
      expect(p.massKg).toBeGreaterThan(0);
    }
    for (const p of byKind(TallasenPropKind.RAIL_PANEL))
      expect(p.widthM).toBeLessThanOrEqual(TALLASEN_RAIL.PANEL_MAX_M + 1e-6);
    expect(byKind(TallasenPropKind.GOAL).map(p => p.massKg)).toEqual([60, 60]);
    expect(byKind(TallasenPropKind.TEAM_BENCH).map(p => p.massKg)).toEqual([
      TALLASEN_TEAM_BENCH.MASS_KG,
      TALLASEN_TEAM_BENCH.MASS_KG,
    ]);
    expect(byKind(TallasenPropKind.SPECTATOR_BENCH).every(p => p.massKg === TALLASEN_SPECTATOR_BENCH.MASS_KG)).toBe(
      true,
    );
    expect(byKind(TallasenPropKind.SCOREBOARD)[0]!.massKg).toBe(TALLASEN_SCOREBOARD.MASS_KG);
    expect(byKind(TallasenPropKind.ENTRANCE_SIGN)[0]!.massKg).toBe(TALLASEN_SIGN.MASS_KG);
    expect(byKind(TallasenPropKind.RAIL_PANEL).every(p => p.massKg === TALLASEN_RAIL.PANEL_MASS_KG)).toBe(true);
  });
});

describe('Tallåsen for the physics world and the gateway (#2530)', () => {
  const layout = tallasenLayout(D)!;

  it('stands every prop on the ground under its middle, in the same order', () => {
    const props = tallasenProps(layout),
      specs = tallasenSpecs(props, (x, z) => x + z);
    expect(specs).toHaveLength(props.length);
    specs.forEach((s, i) => {
      expect(s.baseY).toBe(props[i]!.x + props[i]!.z);
      expect(s.massKg).toBe(props[i]!.massKg);
      expect(s.widthM).toBe(props[i]!.widthM);
      expect('kind' in s).toBe(false);
    });
  });

  it('puts the gateway at the gap in the rail, facing in', () => {
    const s = tallasenSite(layout);
    expect(s.gateway).toBe(gatewayById('tallasen'));
    expect(s.gateway.lines).toBe('macro tallasen');
    expect(s).toMatchObject(layout.entrance);
  });

  it('keeps every solid clear of the buildings and of the other pitches', () => {
    const others = D.l.filter((l, i) => l.k === 6 && i !== layout.pitch.index).map(l => l.p);
    for (const p of tallasenSolids(layout))
      for (let i = 0; i < p.length; i += 2) {
        for (const b of D.b) expect(pointInPolygon(b.p, p[i]!, p[i + 1]!)).toBe(false);
        for (const o of others) expect(pointInPolygon(o, p[i]!, p[i + 1]!)).toBe(false);
      }
  });
});

/** The vertex centre of a flat [x, z, ...] polygon. */
function cornerCentre(p: number[]) {
  let x = 0,
    z = 0;
  for (let i = 0; i < p.length; i += 2) {
    x += p[i]!;
    z += p[i + 1]!;
  }
  return { x: x / (p.length / 2), z: z / (p.length / 2) };
}
