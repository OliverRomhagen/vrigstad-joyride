// The scaffold up the church tower's west face: where you stand on it, what its railings stop, and its ladder, on
// level ground 100 m up, so every height can be worked out.
import { describe, expect, it } from 'vitest';
import { CHURCH_SCAFFOLD, ChurchScaffold, SCAFFOLD_RAIL_M } from '#world/church-scaffold';
import { CHURCH, landmarkPoint } from '#world/landmarks';

const GROUND = 100;
const scaffold = new ChurchScaffold({ heightAt: () => GROUND });
const S = CHURCH_SCAFFOLD;
const at = (u: number, v: number) => landmarkPoint(CHURCH, u, v);
const mid = at((S.u0 + S.u1) / 2, (S.v0 + S.v1) / 2);

describe('ChurchScaffold', () => {
  it('lays its planks aboveM over the tower’s base, and under the tower’s eaves by a head’s height', () => {
    expect(scaffold.floorY).toBe(GROUND + S.aboveM);
    expect(CHURCH.masses.tower.eaveM - S.aboveM).toBeGreaterThanOrEqual(1.9);
    expect(scaffold.topAt(mid.x, mid.z)).toBe(GROUND + S.aboveM);
  });

  it('stands out west of the tower’s wall, and north of the nave', () => {
    expect(S.u1).toBeLessThan(CHURCH.masses.tower.u0);
    expect(S.v1).toBeLessThan(CHURCH.masses.nave.v0);
  });

  it('has no floor off its planks', () => {
    const off = at(S.u0 - 1, (S.v0 + S.v1) / 2);
    expect(scaffold.topAt(off.x, off.z)).toBe(-Infinity);
  });

  it('keeps you on its planks at the west rail, and lets you over it once your feet are past its top', () => {
    const from = at(S.u0 + 0.2, (S.v0 + S.v1) / 2),
      to = at(S.u0 - 0.2, (S.v0 + S.v1) / 2),
      o = { ...to };
    expect(scaffold.keepOff(o, from.x, from.z, scaffold.floorY)).toBe(true);
    expect(scaffold.topAt(o.x, o.z)).toBe(scaffold.floorY);
    const over = { ...to };
    expect(scaffold.keepOff(over, from.x, from.z, scaffold.floorY + SCAFFOLD_RAIL_M + 0.1)).toBe(false);
  });

  it('leaves the north rail open where the ladder comes up', () => {
    const from = at(S.ladder.u, S.v0 + 0.2),
      to = at(S.ladder.u, S.v0 - 0.2),
      o = { ...to };
    expect(scaffold.keepOff(o, from.x, from.z, scaffold.floorY)).toBe(false);
  });

  it('climbs its ladder from the ground to the planks, facing south up it', () => {
    const [ladder] = scaffold.ladders;
    expect(ladder.y).toBe(GROUND);
    expect(ladder.rise).toBeCloseTo(S.aboveM, 6);
    const top = ladder.landings[ladder.landings.length - 1]!;
    expect(top.t).toBeCloseTo(ladder.rise, 6);
    expect(scaffold.topAt(top.x, top.z)).toBe(scaffold.floorY);
    // facing it is facing along +v, the church's south
    const south = at(0, 1),
      origin = at(0, 0);
    expect(ladder.fx).toBeCloseTo(south.x - origin.x, 6);
    expect(ladder.fz).toBeCloseTo(south.z - origin.z, 6);
  });

  it('sees through its planks only for a line that crosses them', () => {
    expect(scaffold.hides(mid.x, scaffold.floorY - 5, mid.z, mid.x + 0.1, scaffold.floorY + 1, mid.z)).toBe(true);
    expect(scaffold.hides(mid.x, scaffold.floorY + 3, mid.z, mid.x + 0.1, scaffold.floorY + 1, mid.z)).toBe(false);
  });
});
