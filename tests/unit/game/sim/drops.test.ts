import { describe, expect, it } from 'vitest';
import {
  addDrop,
  ageDrops,
  DROP_BLINK_S,
  DROP_LIFE_S,
  DROP_REACH_M,
  DROP_REACH_UP_M,
  DROPS_MAX,
  DropKind,
  type DropTable,
  dropInReach,
  dropShows,
  type GroundDrop,
  HALMGUBBE_DROPS,
  isLegendary,
  rollDrop,
  VILLAGER_DROPS,
} from '#game/sim/drops';
import { WeaponId } from '#game/sim/weapon-id';
import { makeRnd } from '#world/random';

// a stream that gives these numbers in turn
const rolls =
  (...r: number[]) =>
  () =>
    r.shift() ?? 0;
const ostkaka = { kind: DropKind.HEALTH, item: 'ostkaka', kr: 0, gunKey: '' };

describe('rollDrop', () => {
  const table: DropTable = [
    { kind: DropKind.MONEY, chance: 0.4, minKr: 20, maxKr: 80, stepKr: 10 },
    { kind: DropKind.HEALTH, chance: 0.1 },
  ];

  it('walks the chances in order, and what is left over drops nothing', () => {
    expect(rollDrop(table, rolls(0.39, 0))?.kind).toBe(DropKind.MONEY);
    expect(rollDrop(table, rolls(0.4))?.kind).toBe(DropKind.HEALTH);
    expect(rollDrop(table, rolls(0.49))?.kind).toBe(DropKind.HEALTH);
    expect(rollDrop(table, rolls(0.5))).toBeNull();
  });

  it('gives money in steps from the least to the most', () => {
    expect(rollDrop(table, rolls(0, 0))?.kr).toBe(20);
    expect(rollDrop(table, rolls(0, 0.999))?.kr).toBe(80);
    expect(rollDrop(table, rolls(0, 0.5))?.kr).toBe(50);
  });

  it('gives a village person’s money as modest amounts in tens, and drops something about half the time', () => {
    const rnd = makeRnd(7);
    let money = 0,
      health = 0,
      nothing = 0;
    for (let i = 0; i < 2000; i++) {
      const d = rollDrop(VILLAGER_DROPS, rnd);
      if (!d) nothing++;
      else if (d.kind === DropKind.MONEY) {
        money++;
        expect(d.kr % 10).toBe(0);
        expect(d.kr).toBeGreaterThanOrEqual(20);
        expect(d.kr).toBeLessThanOrEqual(80);
      } else health++;
    }
    expect(money / 2000).toBeCloseTo(0.4, 1);
    expect(health / 2000).toBeCloseTo(0.1, 1);
    expect(nothing / 2000).toBeCloseTo(0.5, 1);
  });

  it('is the same from the same seed', () => {
    const a = makeRnd(42),
      b = makeRnd(42);
    for (let i = 0; i < 50; i++) expect(rollDrop(HALMGUBBE_DROPS, a)).toEqual(rollDrop(HALMGUBBE_DROPS, b));
  });
});

describe('the drops on the ground', () => {
  it('lose the oldest when one more would pass the cap', () => {
    const drops: GroundDrop[] = [];
    for (let i = 0; i < DROPS_MAX + 2; i++) addDrop(drops, ostkaka, i, 0, 0);
    expect(drops).toHaveLength(DROPS_MAX);
    expect(drops[0].x).toBe(2);
  });

  it('go once their life is over, blinking for the last seconds unless motion is calm', () => {
    const drops: GroundDrop[] = [];
    const d = addDrop(drops, ostkaka, 0, 0, 0);
    ageDrops(drops, DROP_LIFE_S - DROP_BLINK_S - 1);
    expect(dropShows(d, false)).toBe(true);
    let hidden = 0;
    for (let i = 0; i < 20; i++) {
      ageDrops(drops, 0.05);
      if (!dropShows(d, false)) hidden++;
      expect(dropShows(d, true)).toBe(true);
    }
    expect(hidden).toBeGreaterThan(0);
    ageDrops(drops, DROP_LIFE_S);
    expect(drops).toHaveLength(0);
  });

  it('are in reach only when you walk over them', () => {
    const drops: GroundDrop[] = [];
    addDrop(drops, ostkaka, 0, 0, 0);
    expect(dropInReach(drops, DROP_REACH_M - 0.05, 0, 0)).toBe(drops[0]);
    expect(dropInReach(drops, DROP_REACH_M + 0.05, 0, 0)).toBeNull();
    expect(dropInReach(drops, 0, DROP_REACH_UP_M + 0.1, 0)).toBeNull(); // on a roof over it
  });

  it('say a gun is legendary only for a gold one', () => {
    expect(isLegendary({ kind: DropKind.WEAPON, item: WeaponId.GULDARTPUFFRA })).toBe(true);
    expect(isLegendary({ kind: DropKind.WEAPON, item: WeaponId.PICKADOLL })).toBe(false);
    expect(isLegendary({ kind: DropKind.HEALTH, item: 'ostkaka' })).toBe(false);
  });
});
