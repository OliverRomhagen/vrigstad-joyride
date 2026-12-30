import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type GlimmerStyle, Glimmers, glimmerAt, glimmerTiming } from '#game/render/glimmer';
import { makeRnd } from '#world/random';

const style: GlimmerStyle = { flashS: 0.25, meanGapS: 8, sizeM: 0.5, peak: 1, dayOnly: true };
// a canvas with no 2D context: the sparkle is left blank, which is all a test needs
const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => null }) } as unknown as Pick<
  Document,
  'createElement'
>;

describe('glimmer timing', () => {
  const timing = { gapS: 8, atS: 3 };

  it('is dark between flashes and brightest mid-flash', () => {
    expect(glimmerAt(2.9, timing, style)).toBe(0);
    expect(glimmerAt(3 + 0.125, timing, style)).toBeCloseTo(1);
    expect(glimmerAt(3 + 0.3, timing, style)).toBe(0);
    expect(glimmerAt(7, timing, style)).toBe(0);
  });

  it('flashes again a gap later, and before its moment too', () => {
    expect(glimmerAt(3 + 8 + 0.125, timing, style)).toBeCloseTo(1);
    expect(glimmerAt(3 - 8 + 0.125, timing, style)).toBeCloseTo(1);
  });

  it('tops out at the style’s peak', () => {
    expect(glimmerAt(3.125, timing, { ...style, peak: 0.4 })).toBeCloseTo(0.4);
  });

  it('rolls each spot a gap within a quarter of the mean and a moment within it, the same from the same seed', () => {
    const a = makeRnd(7),
      b = makeRnd(7);
    for (let i = 0; i < 50; i++) {
      const t = glimmerTiming(a, style);
      expect(t.gapS).toBeGreaterThanOrEqual(6);
      expect(t.gapS).toBeLessThanOrEqual(10);
      expect(t.atS).toBeGreaterThanOrEqual(0);
      expect(t.atS).toBeLessThan(t.gapS);
      expect(glimmerTiming(b, style)).toEqual(t);
    }
  });
});

describe('Glimmers', () => {
  const make = (light: { calm: boolean; sun: boolean }, dayOnly = true) => {
    const scene = new THREE.Scene();
    const g = new Glimmers({
      parent: scene,
      doc,
      style: { ...style, dayOnly },
      capacity: 4,
      seed: 3,
      calm: () => light.calm,
      sunUp: () => light.sun,
    });
    g.place([0, 1, 0, 5, 1, 5], [0, 2], 2, 1);
    return { scene, g };
  };

  it('glimmers by day, in one draw', () => {
    const { scene, g } = make({ calm: false, sun: true });
    g.draw(1, new THREE.Quaternion());
    expect(g.shown).toBe(true);
    expect(scene.children).toHaveLength(1);
  });

  it('stays dark at night for a day-only style, and glimmers at night for one that isn’t', () => {
    const night = { calm: false, sun: false };
    const day = make(night);
    day.g.draw(1, new THREE.Quaternion());
    expect(day.g.shown).toBe(false);
    const any = make(night, false);
    any.g.draw(1, new THREE.Quaternion());
    expect(any.g.shown).toBe(true);
  });

  it('never glimmers for someone who asked for less motion', () => {
    const { g } = make({ calm: true, sun: true }, false);
    g.draw(1, new THREE.Quaternion());
    expect(g.shown).toBe(false);
  });

  it('leaves its parent when disposed', () => {
    const { scene, g } = make({ calm: false, sun: true });
    g.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
