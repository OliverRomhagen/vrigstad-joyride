import { describe, expect, it } from 'vitest';
import {
  damageFighter,
  FIGHTER,
  fighterHpLossOf,
  hpLossOf,
  isUtslagen,
  letGetUp,
  newFighter,
  stepFighter,
  Team,
} from '#game/sim/fighter';
import { WeaponId } from '#game/sim/weapon-id';

const run = (f: ReturnType<typeof newFighter>, s: number, dt = 1 / 60) => {
  for (let t = 0; t < s - 1e-9; t += dt) stepFighter(f, dt);
};

describe('fighter', () => {
  it('gets up from a downing for good once let, as from any hit, and stays down no longer', () => {
    const f = newFighter(Team.TARGETS, 100, true);
    damageFighter(f, 100);
    expect(f.outS).toBe(Infinity);
    letGetUp(f);
    run(f, FIGHTER.UTSLAGEN_S + 0.1);
    expect(f).toMatchObject({ hp: 100, outS: 0, staysDown: false });
    damageFighter(f, 100);
    expect(f.outS).toBe(FIGHTER.UTSLAGEN_S);
  });

  it('starts whole and standing', () => {
    const f = newFighter(Team.TARGETS, 100);
    expect(f).toMatchObject({ hp: 100, hpMax: 100, outS: 0, flinchS: 0 });
    expect(isUtslagen(f)).toBe(false);
  });

  it('takes health by the push a hit carries, more on the head', () => {
    expect(hpLossOf(40)).toBe(10); // the Pickadoll's gegga
    expect(hpLossOf(200)).toBe(50); // the Älgstudsare
    expect(hpLossOf(40, true)).toBe(15); // a headshot by push: half again a body hit
    expect(hpLossOf(-5)).toBe(0);
  });

  it('takes a gun’s own health per hit, whatever its push, so a shooter’s counts down a Halmgubbe', () => {
    const downIn = (weapon: WeaponId, isHead: boolean) => Math.ceil(100 / fighterHpLossOf(weapon, 1, 1, isHead));
    expect([downIn(WeaponId.KPISTEN, false), downIn(WeaponId.KPISTEN, true)]).toEqual([4, 2]); // was 17 and 11, by its push
    expect([downIn(WeaponId.PICKADOLL, false), downIn(WeaponId.PICKADOLL, true)]).toEqual([5, 3]);
    expect([downIn(WeaponId.ALGSTUDSARE, false), downIn(WeaponId.ALGSTUDSARE, true)]).toEqual([2, 1]);
    expect(Math.ceil(150 / fighterHpLossOf(WeaponId.ALGSTUDSARE, 1, 1, true))).toBe(1); // still one on Hard
    expect(fighterHpLossOf(WeaponId.KPISTEN, 24.5, 0.5)).toBe(12.5); // a shard's share, or a shot sized down, takes its part
    expect(fighterHpLossOf(WeaponId.GRANAT, 40, 1)).toBe(hpLossOf(40)); // a gun not in the table: by its push
  });

  it('flinches at a hit that leaves health, and is floored by the one that takes the last of it', () => {
    const f = newFighter(Team.TARGETS, 100);
    expect(damageFighter(f, 60)).toBe(false);
    expect(f.hp).toBe(40);
    expect(f.flinchS).toBe(FIGHTER.FLINCH_S);
    expect(damageFighter(f, 60)).toBe(true);
    expect(f.hp).toBe(0);
    expect(isUtslagen(f)).toBe(true);
  });

  it('takes no hits while utslagen, nor a hit of nothing', () => {
    const f = newFighter(Team.TARGETS, 100);
    damageFighter(f, 100);
    expect(damageFighter(f, 50)).toBe(false);
    expect(f.outS).toBe(FIGHTER.UTSLAGEN_S);
    const g = newFighter(Team.TARGETS, 100);
    expect(damageFighter(g, 0)).toBe(false);
    expect(g.flinchS).toBe(0);
  });

  it('gets up whole once its time utslagen is over, and not before', () => {
    const f = newFighter(Team.TARGETS, 100);
    damageFighter(f, 100);
    run(f, FIGHTER.UTSLAGEN_S - 0.1);
    expect(isUtslagen(f)).toBe(true);
    expect(f.hp).toBe(0);
    run(f, 0.2);
    expect(isUtslagen(f)).toBe(false);
    expect(f.hp).toBe(100);
  });

  it('keeps its health between hits: no regeneration', () => {
    const f = newFighter(Team.TARGETS, 100);
    damageFighter(f, 30);
    run(f, 10);
    expect(f.hp).toBe(70);
    expect(f.flinchS).toBe(0);
  });
});
