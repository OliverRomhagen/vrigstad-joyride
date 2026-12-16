import { describe, expect, it } from 'vitest';
import { startReel, stepReel } from '#game/sim/hook';

describe('Entrahaken’s reel', () => {
  it('pulls him along the line, at the winch’s speed', () => {
    const reel = startReel({ x: 10, y: 0, z: 0 }),
      him = { x: 0, y: 0, z: 0 };
    expect(stepReel(reel, him, 0.1)).toBeNull();
    expect(him.x).toBeCloseTo(2);
    expect(him.y).toBe(0);
  });

  it('lets go with a hop once he’s there, short of the hook rather than inside what it caught', () => {
    const reel = startReel({ x: 3, y: 4, z: 0 }),
      him = { x: 0, y: 0, z: 0 };
    let up: number | null = null;
    for (let i = 0; i < 60 && up === null; i++) up = stepReel(reel, him, 1 / 60);
    expect(up).toBeGreaterThan(0);
    expect(Math.hypot(3 - him.x, 4 - him.y, him.z)).toBeCloseTo(0.9);
  });

  it('gives up when something holds him back', () => {
    const reel = startReel({ x: 100, y: 0, z: 0 }),
      stuck = () => ({ x: 0, y: 0, z: 0 }); // put back every step, as a wall would
    let up: number | null = null,
      steps = 0;
    while (up === null && steps < 1000) {
      up = stepReel(reel, stuck(), 1 / 60);
      steps++;
    }
    expect(up).toBeGreaterThan(0);
    expect(steps / 60).toBeCloseTo(2.5, 1);
  });
});
