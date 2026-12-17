import { describe, expect, it } from 'vitest';
import { VEHICLES } from '#game/render/vehicle-registry';
import { checkPatch } from '#game/sim/sounds/check';
import { bankShifts, engine } from '#game/sim/sounds/engine';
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

  it('makes no node of a sharper bang or a bank timing for an engine that has neither', () => {
    const plain = engine({ ...V8, firing: [...V8.firing] });
    expect(plain.modules).not.toHaveProperty('bang-sharp');
    expect(plain.modules).not.toHaveProperty('bank-shift');
    expect(plain.wires).toContainEqual({ from: 'bang', to: 'bang-lift' });
  });

  it('puts the sharper bang between the bang and its lift, in place of the plain one', () => {
    const sharp = engine({ ...V8, firing: [...V8.firing], sharpness: 16 });
    expect(checkPatch(sharp)).toEqual([]);
    expect(sharp.wires).not.toContainEqual({ from: 'bang', to: 'bang-lift' });
    expect(sharp.wires).toContainEqual({ from: 'bang-sharp', to: 'bang-lift' });
  });

  it('times the banks by bending the firing pattern into the firing ramp', () => {
    const galloping = engine({ ...V8, firing: [...V8.firing], bankTiming: 0.08 });
    expect(checkPatch(galloping)).toEqual([]);
    expect(galloping.wires).toContainEqual({ from: 'bank-hz', to: 'ramp', knob: 'frequency-hz' });
  });

  it('bends the firing so each of a V8’s loud firings lands early and each quiet one late, by the share asked', () => {
    const share = 0.14;
    const { levels, hzPerFiringHz } = bankShifts(V8.firing, share);
    expect(levels).toHaveLength(2 * V8.firing.length);
    // played, a pattern swings ±1 around its mean: the bend in Hz per Hz of firing rate at each half step
    const played = levels.map(l => 2 * l - 1);
    const mean = played.reduce((a, b) => a + b, 0) / played.length;
    const bend = played.map(p => (p - mean) * hzPerFiringHz);
    // each half step is half a firing long, so a bend b gains b / 2 of a firing over it; firing j falls between half
    // steps 2j and 2j + 1, and the first lands at its own offset
    const early = V8.firing.map(v => (v === 1 ? share : -share));
    let gained = early[0];
    for (let j = 1; j < V8.firing.length; j++) {
      gained += (bend[2 * j - 1] + bend[2 * j]) / 2;
      expect(gained).toBeCloseTo(early[j], 9);
    }
  });

  it('refuses a bank timing without a firing pattern to time', () => {
    expect(() => engine({ ...V8, firing: undefined, bankTiming: 0.08 })).toThrow(/needs a firing pattern/);
  });
});

describe('the engines by model', () => {
  it('names only models the vehicle registry has, so a renamed model can’t quietly lose its engine', () => {
    const ids: readonly string[] = VEHICLES.map(v => v.id);
    for (const model of Object.keys(ENGINE_BY_MODEL)) expect(ids, model).toContain(model);
  });
});
