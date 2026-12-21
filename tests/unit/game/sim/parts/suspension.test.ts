import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CarMode } from '#game/cars';
import { hopIfFitted } from '#game/hop';
import { BodyMotion } from '#game/render/body-motion';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { partsFor, shelfFor } from '#game/sim/car-parts';
import {
  HOP_PEAK_M,
  HOP_S,
  hasHydraulics,
  hopShape,
  RIDE_OFFSET_M,
  rideOffsetM,
  SUSPENSION,
  SUSPENSION_OPTIONS,
} from '#game/sim/parts/suspension';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';

describe('the suspension shelf', () => {
  it('is on the catalogue and fits the Volvo and the Saab only', () => {
    expect(shelfFor(PART_SLOTS.SUSPENSION)).toBe(SUSPENSION);
    expect(partsFor('volvo')).toContain(SUSPENSION);
    expect(partsFor('saab')).toContain(SUSPENSION);
    for (const t of ['epa', 'traktor', 'polis', 'crosser'] as const) expect(partsFor(t)).not.toContain(SUSPENSION);
  });
  it('offers lowered and hydraulics, each with a drop', () => {
    expect(SUSPENSION.options.map(o => o.id)).toEqual([SUSPENSION_OPTIONS.LOWERED, SUSPENSION_OPTIONS.HYDRAULICS]);
    expect(rideOffsetM({})).toBe(0);
    expect(rideOffsetM(undefined)).toBe(0);
    expect(rideOffsetM({ suspension: 'lowered' })).toBe(RIDE_OFFSET_M.lowered);
    expect(rideOffsetM({ suspension: 'hydraulics' })).toBe(RIDE_OFFSET_M.hydraulics);
    expect(RIDE_OFFSET_M.lowered).toBeLessThan(RIDE_OFFSET_M.hydraulics); // hydraulics sit lowered a little
    expect(RIDE_OFFSET_M.hydraulics).toBeLessThan(0);
  });
  it('knows hydraulics from lowering', () => {
    expect(hasHydraulics({ suspension: 'hydraulics' })).toBe(true);
    expect(hasHydraulics({ suspension: 'lowered' })).toBe(false);
    expect(hasHydraulics({})).toBe(false);
  });
});

describe('the hop curve', () => {
  it('starts and ends at rest', () => {
    expect(hopShape(0)).toBe(0);
    expect(hopShape(-1)).toBe(0);
    expect(hopShape(HOP_S)).toBe(0);
    expect(hopShape(HOP_S + 1)).toBe(0);
    expect(hopShape(HOP_S - 1e-6)).toBeLessThan(1e-3);
  });
  it('peaks at 1 in the first arc, then bounces lower and never goes below rest', () => {
    let top = 0,
      topAt = 0;
    for (let t = 0; t < HOP_S; t += 0.001) {
      const v = hopShape(t);
      expect(v).toBeGreaterThanOrEqual(0);
      if (v > top) {
        top = v;
        topAt = t;
      }
    }
    expect(top).toBeCloseTo(1, 2);
    expect(topAt).toBeCloseTo(0.0825, 1);
    expect(hopShape(0.3)).toBeLessThan(hopShape(0.1)); // second arc
    expect(hopShape(0.5)).toBeLessThan(hopShape(0.3));
    expect(HOP_PEAK_M * top).toBeCloseTo(HOP_PEAK_M, 1);
  });
});

describe('BodyMotion with hydraulics', () => {
  const dt = 1 / 60;
  const setup = () => {
    const car = { mesh: new THREE.Group(), mode: CarMode.PLAYER as CarMode, x: 0, z: 0, h: 0, vh: 0, v: 0 },
      node = new THREE.Group(),
      motion = new BodyMotion(() => 0);
    motion.add(car, VEHICLE_SPECS.volvo.suspension, node);
    motion.update(car, dt);
    return { car, node, motion };
  };
  it('sits lower by the ride offset, wheels untouched, and back at stock', () => {
    const { car, node, motion } = setup();
    motion.setRide(car, RIDE_OFFSET_M.lowered);
    expect(node.position.y).toBeCloseTo(RIDE_OFFSET_M.lowered);
    motion.update(car, dt);
    expect(node.position.y).toBeCloseTo(RIDE_OFFSET_M.lowered);
    motion.setRide(car, 0);
    expect(node.position.y).toBe(0);
  });
  it('hops, alternating nose and tail, and settles level at the ride height', () => {
    const { car, node, motion } = setup();
    motion.setRide(car, RIDE_OFFSET_M.hydraulics);
    motion.hop(car);
    let top = -Infinity,
      pitchSign = 0;
    for (let t = 0; t < HOP_S + 0.1; t += dt) {
      motion.update(car, dt);
      top = Math.max(top, node.position.y);
      if (!pitchSign && node.rotation.x) pitchSign = Math.sign(node.rotation.x);
    }
    expect(top).toBeGreaterThan(RIDE_OFFSET_M.hydraulics + HOP_PEAK_M * 0.8);
    expect(node.position.y).toBeCloseTo(RIDE_OFFSET_M.hydraulics);
    expect(node.rotation.x).toBe(0);
    motion.hop(car);
    motion.update(car, dt * 6);
    expect(Math.sign(node.rotation.x)).toBe(-pitchSign);
  });
});

describe('the hop control', () => {
  it('is ignored in a car without hydraulics, or on foot', () => {
    const hops: object[] = [];
    expect(hopIfFitted({ parts: {} }, c => hops.push(c))).toBe(false);
    expect(hopIfFitted({ parts: { suspension: 'lowered' } }, c => hops.push(c))).toBe(false);
    expect(hopIfFitted(null, c => hops.push(c))).toBe(false);
    expect(hops).toHaveLength(0);
  });
  it('hops a car with hydraulics', () => {
    const car = { parts: { suspension: 'hydraulics' } },
      hops: object[] = [];
    expect(hopIfFitted(car, c => hops.push(c))).toBe(true);
    expect(hops).toEqual([car]);
  });
});
