import { describe, expect, it } from 'vitest';
import { LandUse, PitchSport, PitchSurface, type WorldData } from '#world/data';
import { type Pitch, pitches } from '#world/pitches';
import { pointInPolygon } from '#world/polygon';
import data from '../../../data/vrigstad.json';

const D = data as unknown as WorldData;

/** An axis-aligned or rotated rectangle outline, flat [x, z, ...], CCW in the (x, z) plane. */
function rect(cx: number, cz: number, length: number, width: number, angle = 0): number[] {
  const ux = Math.cos(angle),
    uz = Math.sin(angle),
    vx = -uz,
    vz = ux;
  return [
    [cx - ux * (length / 2) - vx * (width / 2), cz - uz * (length / 2) - vz * (width / 2)],
    [cx + ux * (length / 2) - vx * (width / 2), cz + uz * (length / 2) - vz * (width / 2)],
    [cx + ux * (length / 2) + vx * (width / 2), cz + uz * (length / 2) + vz * (width / 2)],
    [cx - ux * (length / 2) + vx * (width / 2), cz - uz * (length / 2) + vz * (width / 2)],
  ].flat();
}

/** A point's coordinates in a pitch's own frame (m): along the long axis and across it. */
function local(p: Pitch, x: number, z: number) {
  const dx = x - p.centre.x,
    dz = z - p.centre.z;
  return { u: dx * p.along.x + dz * p.along.z, v: dx * p.across.x + dz * p.across.z };
}

/** The world point at local (u, v) in a pitch's frame. */
function at(p: Pitch, u: number, v: number) {
  return {
    x: p.centre.x + u * p.along.x + v * p.across.x,
    z: p.centre.z + u * p.along.z + v * p.across.z,
  };
}

// A rotated 80 x 50 m soccer pitch, a 36 x 20 m clay tennis court, a 17 x 14 m sand boules court, and a bare pitch.
const SOCCER = rect(500, 200, 80, 50, 0.4);
const TENNIS = rect(543, 286, 36, 20);
const BOULES = rect(484, 284, 17, 14);
const BARE = rect(0, 0, 60, 40);
const l = [
  { k: LandUse.RESIDENTIAL, p: rect(100, 100, 20, 20) },
  { k: LandUse.PITCH, p: SOCCER, sp: PitchSport.SOCCER, sf: PitchSurface.GRASS },
  { k: LandUse.PITCH, p: TENNIS, sp: PitchSport.TENNIS, sf: PitchSurface.CLAY },
  { k: LandUse.PITCH, p: BOULES, sp: PitchSport.BOULES, sf: PitchSurface.SAND },
  { k: LandUse.PITCH, p: BARE },
];

describe('pitches (#2530)', () => {
  it('takes every pitch land area with its sport, surface and land index', () => {
    const all = pitches({ l });
    expect(all.map(p => p.index)).toEqual([1, 2, 3, 4]);
    expect(all.map(p => p.sport)).toEqual([PitchSport.SOCCER, PitchSport.TENNIS, PitchSport.BOULES, PitchSport.OTHER]);
    expect(all.map(p => p.surface)).toEqual([
      PitchSurface.GRASS,
      PitchSurface.CLAY,
      PitchSurface.SAND,
      PitchSurface.OTHER,
    ]);
  });

  it('measures the oriented rectangle along the longest edge, not the axis-aligned bounds', () => {
    const [soccer] = pitches({ l });
    expect(soccer.length).toBeCloseTo(80, 6);
    expect(soccer.width).toBeCloseTo(50, 6);
    expect(soccer.centre.x).toBeCloseTo(500, 6);
    expect(soccer.centre.z).toBeCloseTo(200, 6);
    // the long axis lies on the 0.4 rad turn, either way along it
    expect(Math.abs(soccer.along.x * Math.cos(0.4) + soccer.along.z * Math.sin(0.4))).toBeCloseTo(1, 6);
    expect(Math.hypot(soccer.along.x, soccer.along.z)).toBeCloseTo(1, 6);
    expect(Math.hypot(soccer.across.x, soccer.across.z)).toBeCloseTo(1, 6);
    expect(soccer.along.x * soccer.across.x + soccer.along.z * soccer.across.z).toBeCloseTo(0, 6);
    // the bbox is visibly larger than the pitch: the rotated outline is handled, not its bounds
    const xs = SOCCER.filter((_, i) => i % 2 === 0),
      zs = SOCCER.filter((_, i) => i % 2 === 1);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(70);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(70);
  });

  it('lays out a football pitch: lines inside the outline, goals facing in and four corner flags', () => {
    const [p] = pitches({ l });
    const f = p.football!;
    expect(f).not.toBeNull();
    expect(p.tennis).toBeNull();
    expect(p.boules).toBeNull();
    expect(f.lines).toHaveLength(12);
    for (const line of f.lines) {
      expect(line.p.length).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < line.p.length; i += 2)
        expect(pointInPolygon(SOCCER, line.p[i], line.p[i + 1]), `point ${line.p[i]},${line.p[i + 1]}`).toBe(true);
      expect(line.w).toBeGreaterThan(0);
    }
    // the playing rectangle is inset 1 m: 78 x 48
    const s = Math.min(1, 78 / 105, 48 / 68);
    const [halfL, halfW] = [39, 24];
    // boundary corners: a closed rectangle
    const boundary = f.lines.find(line => line.p.length === 10)!;
    expect(boundary).toBeDefined();
    const us = Array.from({ length: 5 }, (_, i) => local(p, boundary.p[2 * i], boundary.p[2 * i + 1]));
    expect(Math.min(...us.map(q => q.u))).toBeCloseTo(-halfL, 6);
    expect(Math.max(...us.map(q => q.u))).toBeCloseTo(halfL, 6);
    expect(Math.min(...us.map(q => q.v))).toBeCloseTo(-halfW, 6);
    expect(Math.max(...us.map(q => q.v))).toBeCloseTo(halfW, 6);
    expect(boundary.p.slice(0, 2)).toEqual(boundary.p.slice(-2));
    // halfway line across the middle
    const halfway = f.lines.find(line => {
      const a = local(p, line.p[0], line.p[1]),
        b = local(p, line.p[2], line.p[3]);
      return (
        Math.abs(a.u) < 1e-6 && Math.abs(b.u) < 1e-6 && Math.abs(a.v + halfW) < 1e-6 && Math.abs(b.v - halfW) < 1e-6
      );
    });
    expect(halfway).toBeDefined();
    // centre circle radius 9.15 scaled, around the middle; centre spot on the middle
    const localLine = (line: { p: number[] }) =>
      Array.from({ length: line.p.length / 2 }, (_, i) => local(p, line.p[2 * i], line.p[2 * i + 1]));
    const radiusFrom = (q: { u: number; v: number }, cu: number, cv: number) => Math.hypot(q.u - cu, q.v - cv);
    const circleOf = (cu: number, cv: number, radius: number) =>
      f.lines.filter(line => {
        const qs = localLine(line);
        return qs.every(q => Math.abs(radiusFrom(q, cu, cv) - radius) < 1e-6);
      });
    expect(circleOf(0, 0, 9.15 * s)).toHaveLength(1);
    // penalty arcs: the same radius round each penalty spot, open (not a closed loop)
    for (const end of [-1, 1]) {
      const spotU = end * (halfL - 11 * s);
      const arcs = circleOf(spotU, 0, 9.15 * s).filter(line => line.p.slice(0, 2).join() !== line.p.slice(-2).join());
      expect(arcs).toHaveLength(1);
      // only the part outfield of the penalty area is drawn
      for (const q of localLine(arcs[0])) expect(q.u * end).toBeLessThan(halfL - 16.5 * s + 1e-6);
      // and its spot is at 11 m scaled in from the goal line
      const spots = f.lines.filter(line => localLine(line).every(q => radiusFrom(q, spotU, 0) < 1));
      expect(spots).toHaveLength(1);
    }
    // the centre spot is on the middle
    expect(f.lines.filter(line => localLine(line).every(q => Math.hypot(q.u, q.v) < 1))).toHaveLength(1);
    // goals on the goal-line centres, facing in
    expect(f.goals).toHaveLength(2);
    const [left, right] = f.goals[0].x < f.goals[1].x ? [f.goals[0], f.goals[1]] : [f.goals[1], f.goals[0]];
    for (const [g, end] of [
      [left, -halfL],
      [right, halfL],
    ] as const) {
      const q = local(p, g.x, g.z);
      expect(q.u).toBeCloseTo(end, 6);
      expect(q.v).toBeCloseTo(0, 6);
      // the direction it faces (sin h, -cos h) points into the pitch, towards the centre
      const fx = Math.sin(g.h),
        fz = -Math.cos(g.h);
      const here = local(p, g.x, g.z),
        ahead = local(p, g.x + fx, g.z + fz);
      expect(Math.sign(ahead.u - here.u)).toBe(-Math.sign(end));
    }
    // four corner flags on the playing rectangle's corners
    expect(f.corners).toHaveLength(4);
    const wanted = [at(p, -halfL, -halfW), at(p, halfL, -halfW), at(p, halfL, halfW), at(p, -halfL, halfW)];
    for (const c of wanted) expect(f.corners.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 1e-6)).toBe(true);
    // the goal's size scales with the pitch
    expect(f.goal.width).toBeCloseTo(7.32 * s, 6);
    expect(f.goal.height).toBeGreaterThan(1);
    expect(f.goal.depth).toBeGreaterThan(0.5);
  });

  it('keeps a small football pitch’s markings inside its outline', () => {
    const small = rect(431, 165, 30, 20);
    const [p] = pitches({ l: [{ k: LandUse.PITCH, p: small, sp: PitchSport.SOCCER, sf: PitchSurface.GRASS }] });
    for (const line of p.football!.lines)
      for (let i = 0; i < line.p.length; i += 2) expect(pointInPolygon(small, line.p[i], line.p[i + 1])).toBe(true);
    const [left, right] = p.football!.goals;
    expect(left).toBeDefined();
    expect(right).toBeDefined();
  });

  it('lays out a tennis court: lines inside the outline, a net across the middle and a fence round it', () => {
    const [, tennis] = pitches({ l });
    const t = tennis.tennis!;
    expect(t).not.toBeNull();
    expect(tennis.football).toBeNull();
    expect(tennis.boules).toBeNull();
    expect(t.lines).toHaveLength(6);
    for (const line of t.lines)
      for (let i = 0; i < line.p.length; i += 2) expect(pointInPolygon(TENNIS, line.p[i], line.p[i + 1])).toBe(true);
    // the doubles court is the full 23.77 x 10.97 m within the outline
    const boundary = t.lines.find(line => line.p.length === 10)!;
    const qs = Array.from({ length: 5 }, (_, i) => local(tennis, boundary.p[2 * i], boundary.p[2 * i + 1]));
    expect(Math.max(...qs.map(q => Math.abs(q.u)))).toBeCloseTo(23.77 / 2, 4);
    expect(Math.max(...qs.map(q => Math.abs(q.v)))).toBeCloseTo(10.97 / 2, 4);
    // net at the middle, across the court, facing along its long axis, longer than the doubles court
    const c = local(tennis, t.net.x, t.net.z);
    expect(Math.abs(c.u)).toBeLessThan(1e-6);
    expect(Math.abs(c.v)).toBeLessThan(1e-6);
    expect(t.net.width).toBeGreaterThan(10.97);
    expect(t.net.height).toBeGreaterThan(0.5);
    const fx = Math.sin(t.net.h),
      fz = -Math.cos(t.net.h);
    const d = local(tennis, t.net.x + fx, t.net.z + fz);
    expect(Math.abs(d.u - c.u)).toBeCloseTo(1, 3);
    // fence is a closed rectangle inside the outline, round the court
    expect(t.fence.p.length).toBe(10);
    expect(t.fence.p.slice(0, 2)).toEqual(t.fence.p.slice(-2));
    expect(t.fence.height).toBeGreaterThan(1);
    for (let i = 0; i < t.fence.p.length; i += 2)
      expect(pointInPolygon(TENNIS, t.fence.p[i], t.fence.p[i + 1])).toBe(true);
  });

  it('lays out a boules court border inside its outline, and no markings for other sports', () => {
    const [, , boules, bare] = pitches({ l });
    expect(boules.boules).not.toBeNull();
    expect(boules.football).toBeNull();
    expect(boules.tennis).toBeNull();
    const b = boules.boules!.border;
    expect(b.p.length).toBe(10);
    expect(b.p.slice(0, 2)).toEqual(b.p.slice(-2));
    expect(b.height).toBeGreaterThan(0);
    for (let i = 0; i < b.p.length; i += 2) expect(pointInPolygon(BOULES, b.p[i], b.p[i + 1])).toBe(true);
    // a bare pitch, basketball and volleyball have a rectangle but no markings
    for (const p of [bare]) {
      expect(p.football).toBeNull();
      expect(p.tennis).toBeNull();
      expect(p.boules).toBeNull();
      expect(p.length).toBeCloseTo(60, 6);
    }
    const [basketball, volleyball] = pitches({
      l: [
        { k: LandUse.PITCH, p: rect(0, 0, 24, 14), sp: PitchSport.BASKETBALL, sf: PitchSurface.ASPHALT },
        { k: LandUse.PITCH, p: rect(100, 0, 16, 8), sp: PitchSport.VOLLEYBALL, sf: PitchSurface.SAND },
      ],
    });
    expect(basketball.sport).toBe(PitchSport.BASKETBALL);
    expect(basketball.surface).toBe(PitchSurface.ASPHALT);
    expect(basketball.football).toBeNull();
    expect(volleyball.football).toBeNull();
  });

  it('is deterministic', () => {
    expect(pitches({ l })).toEqual(pitches({ l }));
  });

  it('sees the real map’s seven pitches, with three football pitches marked and two other sports unmarked', () => {
    const real = pitches(D);
    expect(real).toHaveLength(7);
    expect(real.map(p => p.sport)).toEqual([
      PitchSport.TENNIS,
      PitchSport.SOCCER,
      PitchSport.SOCCER,
      PitchSport.BOULES,
      PitchSport.SOCCER,
      PitchSport.BASKETBALL,
      PitchSport.VOLLEYBALL,
    ]);
    const football = real.filter(p => p.sport === PitchSport.SOCCER);
    expect(
      football.every(p => p.football !== null && p.football.lines.length === 12 && p.football.goals.length === 2),
    ).toBe(true);
    // the three football pitches are rotated: their oriented length is longer than the outline's z-extent
    expect(football.filter(p => p.length > 100)).toHaveLength(2);
    const main = football.find(p => p.length > 100 && p.centre.x < 500)!;
    expect(main.centre.x).toBeCloseTo(481.5, 0);
    expect(main.centre.z).toBeCloseTo(216, 0);
    expect(main.length).toBeGreaterThan(105);
    expect(main.width).toBeGreaterThan(65);
    // every marking of every football pitch lies inside its mapped outline
    for (const p of football)
      for (const line of p.football!.lines)
        for (let i = 0; i < line.p.length; i += 2)
          expect(pointInPolygon(D.l[p.index].p, line.p[i], line.p[i + 1])).toBe(true);
    const tennis = real.find(p => p.sport === PitchSport.TENNIS)!;
    expect(tennis.surface).toBe(PitchSurface.CLAY);
    expect(tennis.tennis?.lines).toHaveLength(6);
    const boules = real.find(p => p.sport === PitchSport.BOULES)!;
    expect(boules.surface).toBe(PitchSurface.SAND);
    expect(boules.boules?.border.p.length).toBe(10);
    for (const p of real.filter(q => q.sport === PitchSport.BASKETBALL || q.sport === PitchSport.VOLLEYBALL)) {
      expect(p.football).toBeNull();
      expect(p.tennis).toBeNull();
      expect(p.boules).toBeNull();
    }
  });
});
