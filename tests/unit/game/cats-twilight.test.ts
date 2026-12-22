import { describe, expect, it } from 'vitest';
import { CatState, twilightOf } from '#game/cats';
import { colony, run } from './cat-colony';

const DUSK = 0.5; // the street lamps' dark at the twilight's peak
const STEP_S = 1 / 30;

/** A stray whose timer has just run out in `state`, at darkness `dark`, stepped once: what it picked next, and how many rolls that took. */
function nextPick(state: CatState, dark: number, owned = false) {
  const t = colony();
  t.sky.dark = dark;
  t.cat.state = state;
  t.cat.t = STEP_S / 2;
  t.cat.owned = owned;
  if (owned) t.c.owned = t.cat;
  const colonyRnd = t.c as unknown as { rnd: () => number };
  const roll = colonyRnd.rnd;
  let rolls = 0;
  colonyRnd.rnd = () => {
    rolls++;
    return roll();
  };
  t.c.update({ x: 0, z: 0 }, STEP_S);
  return { state: t.cat.state, t: t.cat.t, rolls };
}

describe('twilightOf', () => {
  it('is 0 by full day and full night and 1 at half dark', () => {
    expect(twilightOf(0)).toBe(0);
    expect(twilightOf(1)).toBe(0);
    expect(twilightOf(0.5)).toBe(1);
    expect(twilightOf(0.25)).toBeCloseTo(0.75);
  });
});

describe('strays at dawn and dusk', () => {
  it('walk half as long again at the twilight', () => {
    const day = nextPick(CatState.SIT, 0),
      dusk = nextPick(CatState.SIT, DUSK);
    expect(day.state).toBe(CatState.WALK);
    expect(dusk.state).toBe(CatState.WALK);
    expect(dusk.t).toBeCloseTo(day.t * 1.5, 6);
  });

  it('sit half as long at the twilight', () => {
    const day = nextPick(CatState.WALK, 0),
      dusk = nextPick(CatState.WALK, DUSK);
    expect(day.state).toBe(CatState.SIT);
    expect(dusk.state).toBe(CatState.SIT);
    expect(dusk.t).toBeCloseTo(day.t * 0.5, 6);
  });

  it('sit as long as by day after a flee: only a wander ends in a shorter sit', () => {
    const day = nextPick(CatState.FLEE, 0),
      dusk = nextPick(CatState.FLEE, DUSK);
    expect(day.state).toBe(CatState.SIT);
    expect(dusk.state).toBe(CatState.SIT);
    expect(dusk.t).toBe(day.t);
  });

  it('cover clearly more ground over two minutes at the twilight', () => {
    const walked = (dark: number) => {
      const t = colony();
      t.sky.dark = dark;
      t.cat.t = 0.2;
      let path = 0,
        { x, z } = t.cat;
      for (let i = 0; i < 120 * 30; i++) {
        t.c.update({ x: 0, z: 0 }, STEP_S);
        path += Math.hypot(t.cat.x - x, t.cat.z - z);
        ({ x, z } = t.cat);
      }
      return path;
    };
    const day = walked(0);
    expect(day).toBeGreaterThan(0);
    expect(walked(DUSK)).toBeGreaterThan(day * 1.5);
  });

  it('roll the cats’ stream the same number of times per pick, day or twilight', () => {
    for (const state of [CatState.SIT, CatState.WALK]) {
      const day = nextPick(state, 0);
      expect(day.rolls).toBeGreaterThan(0);
      expect(nextPick(state, DUSK).rolls).toBe(day.rolls);
      expect(nextPick(state, 1).rolls).toBe(day.rolls);
    }
  });

  it('walk a little faster at the twilight', () => {
    const walked = (dark: number) => {
      const t = colony();
      t.sky.dark = dark;
      Object.assign(t.cat, { state: CatState.WALK, t: 10, h: Math.PI / 2, want: Math.PI / 2 });
      run(t.c, { x: 0, z: 0 }, 1);
      return Math.hypot(t.cat.x - 1, t.cat.z);
    };
    expect(walked(DUSK)).toBeCloseTo(walked(0) * 1.1, 6);
  });

  it('do exactly the same by full day and full night', () => {
    const after = (dark: number) => {
      const t = colony();
      t.sky.dark = dark;
      t.cat.t = 0.2;
      run(t.c, { x: 0, z: 0 }, 60);
      const { x, z, h, state, t: left } = t.cat;
      return { x, z, h, state, left };
    };
    expect(after(1)).toEqual(after(0));
  });

  it('leave your own cat’s habits alone', () => {
    const day = nextPick(CatState.WALK, 0, true),
      dusk = nextPick(CatState.WALK, DUSK, true);
    expect(dusk.state).toBe(day.state);
    expect(dusk.t).toBe(day.t);
  });
});
