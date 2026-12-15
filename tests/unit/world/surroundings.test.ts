import { describe, expect, it } from 'vitest';
import { type Around, Surroundings, WATER_NEAR_M, WATER_REACH_M } from '#world/surroundings';

// a small world laid out by hand: a lake east of x = 200, a wood round (-200, 0), a block of houses round (0, -300) and
// open fields everywhere else
const LAKE_FROM_X = 200;
// a 120 m square pond, 1.4 ha
const POND = [-60, 600, 60, 600, 60, 720, -60, 720];
function woods(): number[] {
  const spots: number[] = [];
  // a tree every 13 m, a little denser than the game's woods, which try one every 110 m² and keep most
  for (let x = -260; x <= -140; x += 13) for (let z = -60; z <= 60; z += 13) spots.push(x, z, 1);
  return spots;
}
function houses(): { p: number[] }[] {
  // 12 m squares, one every 20 m: a third of the ground under roofs, more than a built-up street
  const out: { p: number[] }[] = [];
  for (let x = -60; x <= 60; x += 20)
    for (let z = -360; z <= -240; z += 20) out.push({ p: [x, z, x + 12, z, x + 12, z + 12, x, z + 12] });
  return out;
}

function surroundingsOf() {
  const asked = { count: 0 };
  // the lake, as big as Slättsjön, and a pond far to the south
  const lakes = [{ rings: [[LAKE_FROM_X, -500, 900, -500, 900, 500, LAKE_FROM_X, 500]] }, { rings: [POND] }];
  const lakeAt = (x: number, z: number) => {
    asked.count++;
    if (x >= LAKE_FROM_X) return 0;
    return x >= POND[0] && x <= POND[2] && z >= POND[1] && z <= POND[5] ? 1 : -1;
  };
  return { asked, surroundings: new Surroundings({ lakeAt, lakes, trees: woods(), buildings: houses() }) };
}

const around = (s: Surroundings, x: number, z: number): Around => s.around(x, z, { water: 0, trees: 0, built: 0 });

describe('Surroundings', () => {
  it('hears nothing round you in an open field', () => {
    const { surroundings } = surroundingsOf();
    expect(around(surroundings, 0, 300)).toEqual({ water: 0, trees: 0, built: 0 });
  });

  it('is all forest in the middle of a wood, and all houses in the middle of a block', () => {
    const { surroundings } = surroundingsOf();
    expect(around(surroundings, -200, 0)).toMatchObject({ trees: 1, built: 0, water: 0 });
    expect(around(surroundings, 0, -300)).toMatchObject({ trees: 0, built: 1, water: 0 });
  });

  it('thins out towards the edge of a wood', () => {
    const { surroundings } = surroundingsOf();
    const edge = around(surroundings, -140, 0).trees;
    expect(edge).toBeGreaterThan(0.2);
    expect(edge).toBeLessThan(1);
  });

  it('is all water at the shore and on it, fades with distance, and is gone past its reach', () => {
    const { surroundings } = surroundingsOf();
    expect(around(surroundings, LAKE_FROM_X - WATER_NEAR_M / 2, 0).water).toBe(1);
    expect(around(surroundings, LAKE_FROM_X + 50, 0).water).toBe(1);
    const halfway = around(surroundings, LAKE_FROM_X - (WATER_NEAR_M + WATER_REACH_M) / 2, 0).water;
    expect(halfway).toBeGreaterThan(0.3);
    expect(halfway).toBeLessThan(0.7);
    expect(around(surroundings, LAKE_FROM_X - WATER_REACH_M - 30, 0).water).toBe(0);
  });

  it('hears a small pond as a share of a lake', () => {
    const { surroundings } = surroundingsOf();
    const pond = around(surroundings, 0, 660).water;
    expect(pond).toBeGreaterThan(0.15);
    expect(pond).toBeLessThan(0.35);
  });

  it('asks the world about the lakes once per cell, not every time', () => {
    const { asked, surroundings } = surroundingsOf();
    around(surroundings, 100, 0);
    const first = asked.count;
    expect(first).toBeGreaterThan(0);
    around(surroundings, 100, 0);
    expect(asked.count).toBe(first);
    // a step brings only the cells at the rim of its reach into it
    around(surroundings, 110, 0);
    expect(asked.count - first).toBeLessThan(first / 5);
  });
});
