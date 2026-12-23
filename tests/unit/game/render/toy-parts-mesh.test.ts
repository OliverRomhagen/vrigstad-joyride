import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';
import { fitOf } from '#game/sim/toy-fits';
import { DEFAULT_BUILDS, TOY_PARTS, ToyPartKind, ToySlot, VARIANT_BUILDS } from '#game/sim/toy-parts';
import '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as the look is checked in the game
let render: typeof import('#game/render/toy-parts-mesh');
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  render = await import('#game/render/toy-parts-mesh');
});

const toy = (chassisShadow = true) => {
  const holder = new THREE.Group();
  return { holder, parts: new render.ToyParts(holder, chassisShadow) };
};
const STEP_S = 1 / 60;

describe('ToyParts', () => {
  it('has a look for every part but the buggy, whose car body is its chassis', () => {
    for (const p of TOY_PARTS) expect(!!render.PART_LOOKS[p.id], p.id).toBe(p.id !== 'buggy');
  });

  it('draws each part in its slot at its fit, the body casting a shadow and the parts none', () => {
    const { parts } = toy();
    parts.build(DEFAULT_BUILDS.RC_PLANE);
    const d = parts.drawn;
    expect(d[ToySlot.CHASSIS].meshes).toHaveLength(1);
    expect(d[ToySlot.CHASSIS].meshes[0].castShadow).toBe(true);
    expect(d[ToySlot.MOTOR].spins).toBe(1); // the propeller
    expect(d[ToySlot.MOTOR].at.toArray()).toEqual([...fitOf('trainer', ToySlot.MOTOR)!.at]);
    for (const slot of [ToySlot.MOTOR, ToySlot.LEFT_MOUNT, ToySlot.RIGHT_MOUNT])
      expect(
        d[slot].meshes.every(m => !m.castShadow),
        slot,
      ).toBe(true);
    expect(d[ToySlot.LEFT_MOUNT].at.toArray()).toEqual([...fitOf('trainer', ToySlot.LEFT_MOUNT)!.at]);
    expect(d[ToySlot.RIGHT_MOUNT].meshes).toHaveLength(1);
  });

  it('swaps only the slot whose part changed, onto shared geometry with its ink already baked', () => {
    const { parts } = toy();
    parts.build(DEFAULT_BUILDS.RC_PLANE);
    const body = parts.drawn[ToySlot.CHASSIS].meshes[0],
      prop = parts.drawn[ToySlot.MOTOR].meshes[0];
    parts.build(VARIANT_BUILDS.RACER.build);
    expect(parts.drawn[ToySlot.CHASSIS].meshes[0]).toBe(body);
    const racing = parts.drawn[ToySlot.MOTOR].meshes;
    expect(racing[0]).not.toBe(prop);
    expect(racing[0].geometry).not.toBe(prop.geometry);
    for (const m of racing) expect(m.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
    // another toy with the same part shares its geometry: nothing to free when a part comes off
    const other = toy().parts;
    other.build(VARIANT_BUILDS.RACER.build);
    expect(other.drawn[ToySlot.MOTOR].meshes[0].geometry).toBe(racing[0].geometry);
  });

  it('frees what the renderer holds for a part that comes off, and keeps its shared geometry', () => {
    const { parts } = toy();
    parts.build(DEFAULT_BUILDS.RC_PLANE);
    const old = [...parts.drawn[ToySlot.MOTOR].meshes],
      freed = vi.fn(),
      geoFreed = vi.fn(),
      body = vi.fn();
    for (const m of old) {
      m.addEventListener('dispose', freed);
      m.geometry.addEventListener('dispose', geoFreed);
    }
    parts.drawn[ToySlot.CHASSIS].meshes[0].addEventListener('dispose', body);
    parts.build(VARIANT_BUILDS.RACER.build);
    expect(freed).toHaveBeenCalledTimes(old.length);
    expect(geoFreed).not.toHaveBeenCalled();
    expect(body).not.toHaveBeenCalled(); // the body's slot didn't change
  });

  it('empties a mount whose gun comes off, and the mounts a chassis hasn’t got', () => {
    const { parts } = toy();
    parts.build(DEFAULT_BUILDS.RC_PLANE);
    parts.build(VARIANT_BUILDS.UNARMED.build);
    expect(parts.drawn[ToySlot.LEFT_MOUNT].meshes).toHaveLength(0);
    parts.build(VARIANT_BUILDS.GLIDER.build);
    expect(parts.drawn[ToySlot.RIGHT_MOUNT].meshes).toHaveLength(0);
    // the glider's propeller stands on its pylon, raised over its fit
    const fit = fitOf('glider', ToySlot.MOTOR)!;
    expect(parts.drawn[ToySlot.MOTOR].at.y).toBeCloseTo(fit.at[1] + fit.stand!.heightM);
    expect(parts.drawn[ToySlot.MOTOR].meshes).toHaveLength(2); // the can on its stand, one mesh, and the blades
  });

  it('turns a buggy’s propeller round to push, on a guarded stand, and leaves its body to the car', () => {
    const { parts } = toy(false);
    parts.build(VARIANT_BUILDS.FAN_BUGGY.build);
    expect(parts.drawn[ToySlot.CHASSIS].meshes).toHaveLength(0);
    const motor = parts.drawn[ToySlot.MOTOR];
    expect(motor.meshes).toHaveLength(2); // the can on its guarded stand, and the blades
    expect(motor.meshes[0].parent!.rotation.y).toBeCloseTo(Math.PI);
    parts.build(DEFAULT_BUILDS.RC_CAR); // the can motor: on the deck, no stand
    expect(parts.drawn[ToySlot.MOTOR].meshes).toHaveLength(1);
    expect(parts.drawn[ToySlot.MOTOR].at.y).toBeCloseTo(fitOf('buggy', ToySlot.MOTOR)!.at[1]);
  });

  it('turns the helicopter’s two rotors opposite ways, and rests them', () => {
    const { parts } = toy();
    parts.build(DEFAULT_BUILDS.RC_HELI);
    const motor = parts.drawn[ToySlot.MOTOR];
    expect(motor.spins).toBe(2);
    const [lower, upper] = motor.meshes.slice(1),
      before = [lower.rotation.z, upper.rotation.z];
    parts.update(1, STEP_S);
    expect(Math.sign(lower.rotation.z - before[0])).toBe(-Math.sign(upper.rotation.z - before[1]));
    parts.rest(Math.PI / 2);
    expect(lower.rotation.z).toBeCloseTo(Math.PI / 2);
  });

  it('stands every propeller high enough over its fit that its blades, and its guard, clear the body under them', () => {
    for (const chassis of TOY_PARTS.filter(p => p.kind === ToyPartKind.CHASSIS)) {
      const fit = fitOf(chassis.id, ToySlot.MOTOR);
      if (!fit?.stand) continue;
      for (const motor of TOY_PARTS.filter(p => p.kind === ToyPartKind.MOTOR)) {
        const spin = render.PART_LOOKS[motor.id]?.spins?.find(s => s.axis === render.SpinAxis.Z);
        if (!spin) continue;
        const { parts } = toy();
        parts.build({ [ToySlot.CHASSIS]: chassis.id, [ToySlot.MOTOR]: motor.id });
        const axisY = parts.drawn[ToySlot.MOTOR].at.y,
          lowestY = axisY - spin.reachM - (fit.stand.guarded ? render.GUARD_GAP_M + render.BAR_M / 2 : 0); // the guard's bottom bar's underside
        expect(lowestY, `${motor.id} on ${chassis.id}`).toBeGreaterThanOrEqual(fit.at[1] - fit.stand.footM - 1e-9);
        expect(axisY, `${motor.id} on ${chassis.id}`).toBeGreaterThanOrEqual(fit.at[1] + fit.stand.heightM - 1e-9);
      }
    }
  });

  it('draws nothing again for the same build', () => {
    const { parts } = toy();
    parts.build(DEFAULT_BUILDS.RC_PLANE);
    const prop = parts.drawn[ToySlot.MOTOR].meshes[0];
    parts.build({ ...DEFAULT_BUILDS.RC_PLANE });
    expect(parts.drawn[ToySlot.MOTOR].meshes[0]).toBe(prop);
  });
});
