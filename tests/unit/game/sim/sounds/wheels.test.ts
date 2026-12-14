import { describe, expect, it } from 'vitest';
import { wheelTurns } from '#game/sim/sounds/wheels';

// the flat tyre's thump maps GAME_INPUT.WHEEL from 1 Hz to 20 Hz (wheels.ts)
const thumpHz = (share: number) => 1 + share * 19;
const turnsPerS = (speedMs: number) => speedMs / (2 * Math.PI * 0.32);

describe('wheelTurns', () => {
  it('thumps once a turn of the wheel, from one turn a second up', () => {
    for (const speed of [2.5, 5, 10, 30]) expect(thumpHz(wheelTurns(speed))).toBeCloseTo(turnsPerS(speed));
  });

  it('holds at its lowest below one turn a second, and at its highest from 20, either way round', () => {
    expect(wheelTurns(1)).toBe(0);
    expect(wheelTurns(-10)).toBe(wheelTurns(10));
    expect(wheelTurns(60)).toBe(1);
  });
});
