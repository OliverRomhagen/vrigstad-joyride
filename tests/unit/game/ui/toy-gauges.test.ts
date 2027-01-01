import { describe, expect, it } from 'vitest';
import { altimeterScale, ToyGauges } from '#game/ui/toy-gauges.svelte';

const reach = (toyX: number, heightM: number, ceilingM: number) => ({
  x: 0,
  z: 0,
  rangeM: 350,
  fadeM: 280,
  toyX,
  toyZ: 0,
  heightM,
  ceilingM,
});

describe('the RC toy gauges', () => {
  it('show the distance against the range and the height against the ceiling, in whole metres', () => {
    const g = new ToyGauges();
    g.update(reach(120.4, 61.6, 140));
    expect([g.shown, g.distM, g.rangeM, g.heightM, g.ceilingM, g.fading, g.nearCeiling]).toEqual([
      true,
      120,
      350,
      62,
      140,
      false,
      false,
    ]);
  });

  it('go amber past where the signal breaks up, and near the ceiling', () => {
    const g = new ToyGauges();
    g.update(reach(300, 130, 140));
    expect([g.fading, g.nearCeiling]).toEqual([true, true]);
  });

  it('show no height for the car, which has no ceiling, and hide with no toy steered', () => {
    const g = new ToyGauges();
    g.update(reach(10, 0, 0));
    expect([g.ceilingM, g.nearCeiling]).toEqual([0, false]);
    g.update(null);
    expect(g.shown).toBe(false);
  });
});

describe('the RC altimeter', () => {
  it('numbers its scale at even steps, to a step past the ceiling', () => {
    expect(altimeterScale(120)).toEqual({ topM: 150, stepM: 50 });
    expect(altimeterScale(60)).toEqual({ topM: 80, stepM: 20 });
    expect(altimeterScale(212)).toEqual({ topM: 300, stepM: 100 });
  });

  it('shows only with its setting on, and only for a toy that flies', () => {
    const g = new ToyGauges();
    g.update(reach(10, 30, 120));
    expect(g.altimeter).toBe(false);
    g.update(reach(10, 30, 120), true);
    expect(g.altimeter).toBe(true);
    g.update(reach(10, 0, 0), true);
    expect(g.altimeter).toBe(false);
  });
});
