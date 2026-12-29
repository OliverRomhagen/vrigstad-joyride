// Slättsjöbadet's bathers' spots (#2602) on the real map (data/vrigstad.json), as tests/unit/world/slattsjon.test.ts
// builds it: in the pool's wading depth, on dry sand, on the bathing jetty and on the volleyball court.
import { describe, expect, it } from 'vitest';
import { BATHER_SPOTS, BatherKind } from '#game/bathers';
import { BridgeIndex } from '#world/bridges';
import type { WorldData } from '#world/data';
import { Decks } from '#world/decks';
import { Heightfield } from '#world/heightfield';
import { landmarkPoint } from '#world/landmarks';
import { inFrame, pointInPolygon } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import {
  BATHING_JETTY,
  COURT,
  DIVING_JETTY,
  DIVING_JETTY_LADDERS,
  SAND,
  shallows,
  withSlattsjon,
} from '#world/slattsjon';
import { Water } from '#world/water';
import { WaterBodies } from '#world/water-shapes';
import data from '../../../data/vrigstad.json';

const mapped = data as unknown as WorldData;
const D = withSlattsjon(mapped);
const base = new Heightfield(D);
const bodies = new WaterBodies(D, base, { levelsFrom: mapped, shallows });
const ground = new Heightfield(D, { cut: bodies });
const bridges = new BridgeIndex(D, base);
const water = new Water(D, new RoadNetwork(D, ground, bridges), { bodies, ground, decks: bridges });
const decks = new Decks([BATHING_JETTY, DIVING_JETTY], (x, z) => bodies.levelAt(x, z));
const of = (kind: BatherKind) => BATHER_SPOTS.filter(s => s.kind === kind);
const depthAt = (x: number, z: number) => bodies.levelAt(x, z) - ground.heightAt(x, z);
const [, stem, arm] = BATHING_JETTY.planks;

describe("Slättsjöbadet's bathers' spots", () => {
  it('put the waders in the pool inside the L, adults to the knees or the waist, children no deeper', () => {
    for (const s of of(BatherKind.WADING)) {
      const { u, v } = inFrame(BATHING_JETTY, s.x, s.z);
      expect(u).toBeGreaterThan(arm.u0 + 1); // between the arm's far end and the stem
      expect(u).toBeLessThan(stem.u0 - 1);
      expect(v).toBeLessThan(arm.v0 - 0.8); // off the arm's pool side
      expect(water.inWater(s.x, s.z)).toBe(true);
      const d = depthAt(s.x, s.z),
        [shallowest, deepest] = s.child ? [0.15, 0.5] : [0.4, 1];
      expect(d).toBeGreaterThan(shallowest);
      expect(d).toBeLessThan(deepest);
    }
  });

  it('lay each towel on dry sand, with room for someone lying on it', () => {
    for (const s of of(BatherKind.TOWEL)) {
      // from the feet, at the spot, to the head, behind them on their back or ahead on their front
      const k = s.front ? 1 : -1,
        hx = Math.sin(s.h) * k,
        hz = -Math.cos(s.h) * k;
      for (const along of [0, 1, 2])
        for (const across of [-0.5, 0.5]) {
          const x = s.x + hx * along - hz * across,
            z = s.z + hz * along + hx * across;
          expect(pointInPolygon(SAND, x, z)).toBe(true);
          expect(water.inWater(x, z)).toBe(false);
        }
    }
  });

  it('stand one on the bathing jetty, well in from its edges, and nobody on the diving jetty, its head or its ladders', () => {
    expect(of(BatherKind.JETTY).length).toBeGreaterThan(0);
    for (const s of of(BatherKind.JETTY)) {
      for (const [du, dv] of [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ]) {
        const { u, v } = inFrame(BATHING_JETTY, s.x, s.z),
          p = landmarkPoint(BATHING_JETTY, u + du, v + dv);
        expect(decks.onDeck(p.x, p.z)).toBe(true);
      }
    }
    for (const s of BATHER_SPOTS) {
      const { u, v } = inFrame(DIVING_JETTY, s.x, s.z);
      const near = DIVING_JETTY.planks.some(p => u > p.u0 - 3 && u < p.u1 + 3 && v > p.v0 - 3 && v < p.v1 + 3);
      expect(near).toBe(false);
      for (const l of DIVING_JETTY_LADDERS) {
        const at = landmarkPoint(DIVING_JETTY, l.u, l.v);
        expect(Math.hypot(at.x - s.x, at.z - s.z)).toBeGreaterThan(10);
      }
    }
  });

  it('play volleyball across the net, facing each other', () => {
    const [a, b] = of(BatherKind.COURT);
    const ua = inFrame(COURT, a.x, a.z),
      ub = inFrame(COURT, b.x, b.z);
    for (const p of [ua, ub]) {
      expect(Math.abs(p.u)).toBeLessThan(COURT.halfU);
      expect(Math.abs(p.v)).toBeLessThan(COURT.halfV);
    }
    expect(Math.sign(ua.u)).toBe(-Math.sign(ub.u)); // the net runs across the middle
    expect(Math.atan2(b.x - a.x, -(b.z - a.z))).toBeCloseTo(a.h);
    expect(Math.atan2(a.x - b.x, -(a.z - b.z))).toBeCloseTo(b.h);
  });

  it('keep everyone at least a step apart', () => {
    for (const a of BATHER_SPOTS)
      for (const b of BATHER_SPOTS) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.2);
  });
});
