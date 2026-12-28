import { describe, expect, it } from 'vitest';
import { raiseYourNoises, SPRINT_FROM_MS, type YouHeard } from '#game/sim/player-noises';
import { NoiseSource, Noises, newHeardNoise } from '#game/sim/senses';

const you = (over: Partial<YouHeard>): YouHeard => ({ x: 0, z: 0, onFoot: true, speed: 0, honking: false, ...over });

describe('raiseYourNoises', () => {
  it('is heard running on foot, and not walking, nor inside or in a car', () => {
    const heardOf = (over: Partial<YouHeard>) => {
      const noises = new Noises();
      raiseYourNoises(noises, you(over));
      return noises.count;
    };
    expect(heardOf({ speed: SPRINT_FROM_MS + 1 })).toBe(1);
    expect(heardOf({ speed: SPRINT_FROM_MS - 1 })).toBe(0);
    expect(heardOf({ speed: SPRINT_FROM_MS + 1, onFoot: false })).toBe(0);
  });

  it('keeps a run as one noise, which follows you', () => {
    const noises = new Noises();
    for (let i = 0; i < 60; i++) {
      raiseYourNoises(noises, you({ x: i * 0.1, speed: 6 }));
      noises.step(1 / 60);
    }
    expect(noises.count).toBe(1);
    const heard = newHeardNoise();
    expect(noises.clearestHeard(5, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.x).toBeCloseTo(5.9);
  });

  it('honks in a car', () => {
    const noises = new Noises();
    raiseYourNoises(noises, you({ onFoot: false, honking: true }));
    const heard = newHeardNoise();
    expect(noises.clearestHeard(35, 0, 1, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.kind).toBe('horn');
  });
});
