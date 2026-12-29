import { describe, expect, it } from 'vitest';
import { type Line, pickLine, quoted } from '#game/dialogue/lines';
import * as pools from '#game/dialogue/pedestrians';

const all: Line[] = Object.values(pools).flat();

describe("the pedestrians' lines", () => {
  it('each have an id of their own, kebab-case with dots between levels', () => {
    expect(new Set(all.map(l => l.id)).size).toBe(all.length);
    for (const l of all) expect(l.id).toMatch(/^pedestrian(\.[a-z0-9]+(-[a-z0-9]+)*)+$/);
  });

  it('are written without speech marks, which the bubble and the toast add', () => {
    for (const l of all) expect(l.sv).not.toMatch(/["”“]/);
  });

  it('fit a small bubble', () => {
    for (const l of all) expect(l.sv.length, l.id).toBeLessThanOrEqual(90);
  });

  it('give small talk enough to go round', () => {
    expect(pools.CHAT_LINES.length).toBeGreaterThanOrEqual(12);
  });
});

describe('picking a line', () => {
  it('reads the roll across the whole pool, the last line included', () => {
    const pool = pools.SHOVE_LINES;
    expect(pickLine(() => 0, pool)).toBe(pool[0]);
    expect(pickLine(() => 0.999, pool)).toBe(pool[pool.length - 1]);
    expect(pickLine(() => 1, pool)).toBe(pool[pool.length - 1]); // a roll of exactly 1 doesn't fall off the end
  });

  it('is shown in Swedish speech marks in a toast', () => {
    expect(quoted({ id: 'x', sv: 'Där fick du!' })).toBe('”Där fick du!”');
  });
});
