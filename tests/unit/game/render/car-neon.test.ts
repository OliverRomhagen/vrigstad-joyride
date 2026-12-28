import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHOWROOM_LAYER } from '#game/render/camera-rig';
import type { RenderedCar } from '#game/render/car-meshes';
import { CarNeon, NEON_MAX, neonColour, neonPulse, neonStrength } from '#game/render/car-neon';
import { NEON_IDS } from '#game/sim/parts/neon';

const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as never;
const GROUND_M = 2;
const car = (x: number, z: number, neon?: string, neonOff = false) => {
  const mesh = new THREE.Object3D();
  mesh.position.set(x, GROUND_M, z);
  return {
    x,
    z,
    h: 0,
    type: 'volvo',
    T: { lengthM: 4.8, widthM: 1.8 },
    mesh,
    parts: neon ? { neon } : {},
    neonOff,
    hp: 100,
  } as unknown as RenderedCar;
};
const make = (calm = true) => {
  const scene = new THREE.Scene();
  return { scene, neon: new CarNeon({ scene, doc, groundAt: () => GROUND_M, calm: () => calm }) };
};

describe('neon strength and colour', () => {
  it('is faint by day, stronger at night and never past 1', () => {
    expect(neonStrength(0)).toBeGreaterThan(0);
    expect(neonStrength(0)).toBeLessThan(0.2); // a playtest found more too strong
    expect(neonStrength(1)).toBeCloseTo(0.7);
    expect(neonStrength(0.5)).toBeGreaterThan(neonStrength(0));
    expect(neonStrength(3)).toBeCloseTo(neonStrength(1));
  });

  it('breathes only when motion is allowed', () => {
    expect(neonPulse(1.3, true)).toBe(1);
    const swing = [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8].map(t => neonPulse(t, false));
    expect(Math.min(...swing)).toBeLessThan(1);
    expect(Math.max(...swing)).toBeGreaterThan(1);
    expect(Math.max(...swing.map(s => Math.abs(s - 1)))).toBeLessThan(0.15);
  });

  it('has a colour for each option and none for stock', () => {
    for (const id of Object.values(NEON_IDS)) expect(neonColour(id)).toBeInstanceOf(THREE.Color);
    expect(neonColour(undefined)).toBeUndefined();
    expect(neonColour('nope')).toBeUndefined();
  });
});

describe('CarNeon (#455)', () => {
  it('draws one strip per car that wears neon, in one mesh, and nothing for the rest', () => {
    const { scene, neon } = make();
    neon.update([car(0, 0, 'blue'), car(5, 5), car(10, 0, 'pink')], 1, { x: 0, z: 0 }, 0);
    expect(neon.count).toBe(2);
    const mesh = scene.getObjectByName('car-neon') as THREE.Mesh;
    expect(mesh.visible).toBe(true);
    expect(mesh.renderOrder).toBeGreaterThan(3);
    neon.update([car(5, 5)], 1, { x: 0, z: 0 }, 0);
    expect(neon.count).toBe(0);
    expect(mesh.visible).toBe(false);
  });

  it('lays every corner on the ground, and skips cars far from the camera', () => {
    const { scene, neon } = make();
    neon.update([car(0, 0, 'green'), car(900, 0, 'green')], 0, { x: 0, z: 0 }, 0);
    expect(neon.count).toBe(1);
    const pos = (scene.getObjectByName('car-neon') as THREE.Mesh).geometry.getAttribute('position');
    for (let v = 0; v < 20; v++) expect(pos.getY(v)).toBeCloseTo(2.05, 4);
  });

  it('is brighter in the dark than by day', () => {
    const { scene, neon } = make();
    const colourAt = () => (scene.getObjectByName('car-neon') as THREE.Mesh).geometry.getAttribute('color').getZ(0);
    neon.update([car(0, 0, 'blue')], 0, { x: 0, z: 0 }, 0);
    const day = colourAt();
    neon.update([car(0, 0, 'blue')], 1, { x: 0, z: 0 }, 0);
    expect(colourAt()).toBeGreaterThan(day);
  });

  it('fades and spreads under a car in the air, and is gone a couple of metres up (#1978)', () => {
    const { scene, neon } = make(),
      c = car(0, 0, 'blue'),
      pool = () => {
        neon.update([c], 1, { x: 0, z: 0 }, 0);
        const g = (scene.getObjectByName('car-neon') as THREE.Mesh).geometry;
        return { glow: g.getAttribute('color').getZ(0), side: Math.abs(g.getAttribute('position').getX(0)) };
      },
      landed = pool();
    c.mesh.position.y = GROUND_M + 1;
    const up = pool();
    expect(up.glow).toBeCloseTo(landed.glow / 2);
    expect(up.side).toBeGreaterThan(landed.side);
    c.mesh.position.y = GROUND_M + 2.1;
    neon.update([c], 1, { x: 0, z: 0 }, 0);
    expect(neon.count).toBe(0);
    c.mesh.position.y = GROUND_M - 0.55; // sunk in water: no brighter than on the ground
    expect(pool()).toEqual(landed);
  });

  it('draws only the car on the lift in the garage, on the showroom layer', () => {
    const { scene, neon } = make();
    const lift = car(0, 0, 'pink');
    neon.update([lift, car(3, 0, 'blue')], 0, { x: 0, z: 0 }, 0, lift);
    expect(neon.count).toBe(1);
    expect((scene.getObjectByName('car-neon') as THREE.Mesh).layers.isEnabled(SHOWROOM_LAYER)).toBe(true);
  });

  it('glows the same on the lift at noon and at night, lit by the room, not the day (#1878)', () => {
    const { scene, neon } = make();
    const lift = car(0, 0, 'blue'),
      colourAt = (dark: number, onLift: RenderedCar | null) => {
        neon.update([lift], dark, { x: 0, z: 0 }, 0, onLift);
        return (scene.getObjectByName('car-neon') as THREE.Mesh).geometry.getAttribute('color').getZ(0);
      };
    expect(colourAt(1, lift)).toBeCloseTo(colourAt(0, lift));
    expect(colourAt(0, lift)).toBeGreaterThan(colourAt(0, null)); // brighter than on the road by day
  });

  it('draws no pool for a car whose neon is switched off, but shows it on the lift while trying it on', () => {
    const { neon } = make();
    const off = car(0, 0, 'blue', true);
    neon.update([off, car(3, 0, 'pink')], 1, { x: 0, z: 0 }, 0);
    expect(neon.count).toBe(1);
    neon.update([off], 1, { x: 0, z: 0 }, 0, off);
    expect(neon.count).toBe(1);
  });

  it('stops at its cap', () => {
    const { neon } = make();
    neon.update(
      Array.from({ length: NEON_MAX + 10 }, (_, i) => car(i, 0, 'blue')),
      1,
      { x: 0, z: 0 },
      0,
    );
    expect(neon.count).toBe(NEON_MAX);
  });
});
