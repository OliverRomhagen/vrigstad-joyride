import { describe, expect, it } from 'vitest';
import { VEHICLES } from '#game/render/vehicle-registry';
import { checkPatch } from '#game/sim/sounds/check';
import { engine } from '#game/sim/sounds/engine';
import { ENGINE_BY_MODEL } from '#game/sim/sounds/library';

// a V8 as the Impala's, small enough to read here
const V8 = {
  idleHz: 32,
  topHz: 130,
  roughness: 0.08,
  brightHz: 800,
  cylinders: 8,
  firing: [1, 0.72, 0.72, 1, 0.72, 1, 1, 0.72],
} as const;

describe('the engine recipe', () => {
  it('builds a playable copy for other cars, without the kick the car you drive has', () => {
    const passing = engine({ ...V8, firing: [...V8.firing], passing: true });
    expect(checkPatch(passing)).toEqual([]);
    expect(passing.modules).not.toHaveProperty('kick');
  });

  it('refuses a firing pattern that isn’t one step a cylinder', () => {
    expect(() => engine({ ...V8, firing: [1, 0.7, 0.7, 1] })).toThrow(/4 steps for 8 cylinders/);
  });
});

describe('the engines by model', () => {
  it('names only models the vehicle registry has, so a renamed model can’t quietly lose its engine', () => {
    const ids: readonly string[] = VEHICLES.map(v => v.id);
    for (const model of Object.keys(ENGINE_BY_MODEL)) expect(ids, model).toContain(model);
  });
});
