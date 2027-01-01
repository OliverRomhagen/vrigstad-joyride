import { describe, expect, it } from 'vitest';
import { ImpactSound } from '#game/audio/impact-sound';
import type { WorldPoint } from '#game/audio/place';
import { IMPACT } from '#game/sim/sounds/impacts';
import { GAME_INPUT } from '#game/sim/sounds/kinds';

function impactsOf(cars: { x: number; z: number; v: number }[] = []) {
  const played: { id: string; hardness: number; at: WorldPoint }[] = [];
  let nowS = 0;
  const player = {
    play(id: string, shares: Partial<Record<string, number>> = {}, at?: Readonly<WorldPoint>) {
      played.push({
        id,
        hardness: shares[GAME_INPUT.IMPACT] ?? -1,
        at: { ...(at as WorldPoint) },
      });
      return null;
    },
  };
  // ground that rises to the east, so a height says where it was asked for
  const sound = new ImpactSound(
    player,
    x => x / 10,
    () => nowS,
    () => cars,
  );
  return {
    played,
    sound,
    wait: (s: number) => {
      nowS += s;
    },
  };
}

/** where a car at the origin touches a wall ahead of it */
const NOSE = { x: 0, z: -2.4 };

describe('ImpactSound', () => {
  it('hears two cars meeting once, where they touched, though each reports it', () => {
    const { played, sound } = impactsOf();
    const a = { x: 0, z: 0, v: 10 },
      b = { x: 4, z: 2, v: 0 };
    sound.crash(a, b, 15, { x: 2, z: 1 });
    sound.crash(b, a, 15, { x: 2.1, z: 1 });
    expect(played).toHaveLength(1);
    expect(played[0]).toMatchObject({ id: 'crash', at: { x: 2, z: 1, y: expect.closeTo(0.8, 6) } });
    expect(played[0].hardness).toBeCloseTo(13 / 28);
  });

  it('breaks glass in a crash only when it cracked a car’s glass', () => {
    const { played, sound, wait } = impactsOf();
    const car = { x: 0, z: 0, v: 20 };
    sound.crash(car, null, 25, NOSE);
    wait(1);
    sound.crash(car, null, 25, NOSE, true);
    expect(played.map(p => p.id)).toEqual(['crash', 'crash-glass']);
  });

  it('breaks an RC car as a toy, not a car, whichever of the two is the toy', () => {
    const { played, sound, wait } = impactsOf();
    const toy = { x: 0, z: 0, v: 6, T: { toy: true as const } },
      car = { x: 3, z: 0, v: 10 };
    sound.crash(toy, null, 6, NOSE);
    wait(1);
    sound.crash(car, toy, 12, { x: 1, z: 0 });
    expect(played.map(p => p.id)).toEqual(['crash-toy', 'crash-toy']);
    expect(played[0].hardness).toBeCloseTo(0.5); // as hard as a toy can break from 12 m/s
    expect(played[1].hardness).toBe(1);
  });

  it('breaks a flying toy where it hit, and splashes one into the water', () => {
    const { played, sound } = impactsOf();
    sound.toyBroke(5, 3, 1, 9, false);
    sound.toyBroke(6, 0, 1, 3, true);
    expect(played).toEqual([
      { id: 'crash-toy', hardness: 0.75, at: { x: 5, y: 3, z: 1 } },
      { id: 'splash-toy', hardness: 0.25, at: { x: 6, y: 0, z: 1 } },
    ]);
  });

  it('keeps a car scraping along a wall from crashing every step', () => {
    const { played, sound, wait } = impactsOf();
    const car = { x: 0, z: 0, v: 5 };
    for (let i = 0; i < 20; i++) {
      sound.crash(car, null, 4, NOSE);
      wait(1 / 60);
    }
    expect(played).toHaveLength(1);
  });

  it('thumps a person knocked down, harder the faster the car', () => {
    const { played, sound } = impactsOf();
    sound.knockDown(10, 0, 8);
    sound.knockDown(10, 0, 20);
    expect(played.map(p => p.id)).toEqual(['knock-down', 'knock-down']);
    expect(played[1].hardness).toBeGreaterThan(played[0].hardness);
  });

  it('knocks a prop over as hard as the fastest car near it', () => {
    const { played, sound } = impactsOf([
      { x: 0, z: 0, v: -10 },
      { x: 50, z: 0, v: 30 },
    ]);
    sound.propDown(IMPACT.TIN, 1, 1);
    expect(played[0]).toMatchObject({ id: 'prop-tin', hardness: 0.5 });
  });

  it("bursts a pane's glass where it stood, as hard as it is told", () => {
    const { played, sound } = impactsOf();
    sound.paneBroke(3, 1.2, -4, 0.7);
    expect(played[0]).toMatchObject({ id: 'prop-glass', hardness: 0.7, at: { x: 3, y: 1.2, z: -4 } });
  });
});
