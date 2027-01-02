import { describe, expect, it } from 'vitest';
import { PET_MOVE_S, PET_SPOT_M, PET_TREAT_LEAD_S, PetMove, petBeatS } from '#game/cat-petting';
import { type CatColony, CatState } from '#game/cats';
import { colony, petNow } from './cat-colony';

const STEP_S = 1 / 30;

// pets the cat, calling it off and trying again until the roll gives `move`: the cat back where it started each time,
// its good pets too, which a bad roll called off resets
function petFor(t: ReturnType<typeof colony>, move: PetMove) {
  const pets = t.cat.pets;
  for (let i = 0; i < 400; i++) {
    t.cat.nope = 0;
    t.c.pet(t.cat);
    if (t.c.petting?.move === move) return t.c.petting;
    t.c.endPet();
    t.cat.pets = pets;
    t.cat.state = CatState.SIT;
    t.cat.x = 1;
    t.cat.z = 0;
  }
  throw new Error('never rolled ' + move);
}

// steps until the pet is over, or `s` seconds; how long it took (s)
function stepPet(c: CatColony, p: { x: number; z: number }, s = 10) {
  let t = 0;
  while (c.petting && t < s) {
    c.update(p, STEP_S);
    t += STEP_S;
  }
  return t;
}

describe('petting a cat, played out', () => {
  it('the cat comes to you and stands facing you; nothing happens until your hand gets there', () => {
    const t = colony(),
      p = petFor(t, PetMove.STROKE);
    expect(t.cat.state).toBe(CatState.PET);
    for (let i = 0; i < 45 && !p.came; i++) t.c.update(t.player, STEP_S); // 1.5 s: PET_COME_MOST_S, the longest it can take
    expect(p.came).toBe(true);
    expect(Math.hypot(t.cat.x, t.cat.z)).toBeLessThan(PET_SPOT_M + 0.1);
    expect(t.toasts).toEqual([]);
    expect(t.landed).toEqual([]);
    stepPet(t.c, t.player);
    expect(t.toasts.length).toBe(1);
    expect(t.landed).toEqual([{ cat: t.cat, ready: false }]);
    expect(t.cat.state).toBe(CatState.SIT);
  });

  it("starts no pet past E's reach, as from your own cat's menu, which stays open further off", () => {
    const t = colony();
    t.cat.nope = 0;
    t.cat.x = 2.5;
    expect(t.c.pet(t.cat)).toBe(false); // so the menu can say why
    expect(t.c.petting).toBe(null);
    expect(t.cat.state).toBe(CatState.SIT);
    expect(t.toasts).toEqual([]);
  });

  it('lasts the reach and its move once the cat has come', () => {
    const t = colony(),
      p = petFor(t, PetMove.HEAD_SCRATCH);
    while (!p.came) t.c.update(t.player, STEP_S);
    const took = stepPet(t.c, t.player);
    expect(took).toBeCloseTo(petBeatS(p) + PET_MOVE_S[PetMove.HEAD_SCRATCH], 1);
  });

  it('a good pet called off before the beat: no toast, the treat kept, and the cat can be petted again', () => {
    const t = colony();
    t.pockets.treats = 1;
    t.cat.nope = 0;
    const p = petFor(t, PetMove.STROKE);
    expect(p.treat).toBe(true);
    t.c.update(t.player, STEP_S);
    t.c.endPet();
    expect(t.toasts).toEqual([]);
    expect(t.pockets.treats).toBe(1);
    expect(t.cat.state).toBe(CatState.SIT);
    expect(t.cat.nope).toBe(0);
  });

  it('a swipe called off before the beat still counts: no scratch, but the good pets start over and it waits', () => {
    const t = colony();
    t.cat.pets = 2;
    petFor(t, PetMove.SWIPED);
    t.c.update(t.player, STEP_S);
    t.c.endPet();
    expect(t.toasts).toEqual([]);
    expect(t.cat.pets).toBe(0);
    expect(t.cat.nope).toBeGreaterThan(4); // a step and E again can't roll it away
  });

  it('waits a while after a pet, counted from its end', () => {
    const t = colony(),
      p = petFor(t, PetMove.STROKE);
    while (t.c.petting) t.c.update(t.player, STEP_S);
    expect(p.landed).toBe(true);
    expect(t.cat.nope).toBeGreaterThan(2.9);
  });

  it('a stray can be petted while your own cat is at home', () => {
    const t = colony();
    t.c.home = true;
    petFor(t, PetMove.STROKE);
    stepPet(t.c, t.player);
    expect(t.landed).toEqual([{ cat: t.cat, ready: false }]);
  });

  it('three good pets in a row, played out, make a stray ready to come home with you', () => {
    const t = colony();
    for (let i = 0; i < 3; i++) {
      petFor(t, PetMove.STROKE);
      stepPet(t.c, t.player);
    }
    expect(t.landed.map(l => l.ready)).toEqual([false, false, true]);
  });

  it('scared off under your hand, in a hug, the pet ends and the cat is put down', () => {
    const t = colony();
    while (!petNow(t.c, t.cat)) t.cat.nope = 0;
    t.c.adopt(t.cat);
    const p = petFor(t, PetMove.HUG);
    while (!p.landed) t.c.update(t.player, STEP_S);
    t.drive.cars.push({ type: 'volvo', x: 4, z: 0, h: 0, v: 8 });
    for (let i = 0; i < 5; i++) t.c.update(t.player, STEP_S);
    expect(t.c.petting).toBe(null);
  });

  it('ends when you and the cat are too far apart', () => {
    const t = colony();
    petFor(t, PetMove.STROKE);
    t.player.x = -5;
    t.c.update(t.player, STEP_S);
    expect(t.c.petting).toBe(null);
  });

  it('with a treat, you hold it out first, and it is taken as your hand gets there', () => {
    const t = colony();
    t.pockets.treats = 1;
    const p = petFor(t, PetMove.STROKE);
    while (!p.came) t.c.update(t.player, STEP_S);
    expect(petBeatS(p)).toBeGreaterThanOrEqual(PET_TREAT_LEAD_S);
    while (!p.landed) {
      expect(t.pockets.treats).toBe(1);
      t.c.update(t.player, STEP_S);
    }
    expect(t.pockets.treats).toBe(0);
    expect(t.toasts.at(-1)).toContain('godisbit');
  });

  it('a bolting cat stays under your hand until the beat, then runs from you', () => {
    const t = colony(),
      p = petFor(t, PetMove.BOLTED);
    while (!p.landed) {
      expect(t.cat.state).toBe(CatState.PET);
      t.c.update(t.player, STEP_S);
    }
    expect(t.cat.state).toBe(CatState.FLEE);
    expect(Math.sin(t.cat.want)).toBeGreaterThan(0); // east, away from you
  });

  it('a stray is never hugged; your own cat now and then is', () => {
    const t = colony(),
      strays = new Set<PetMove>();
    for (let i = 0; i < 60; i++) {
      t.cat.nope = 0;
      t.c.pet(t.cat);
      strays.add(t.c.petting!.move);
      t.c.endPet();
      t.cat.state = CatState.SIT;
    }
    expect(strays.has(PetMove.HUG)).toBe(false);
    expect(strays.has(PetMove.STROKE) && strays.has(PetMove.HEAD_SCRATCH)).toBe(true);
    while (!petNow(t.c, t.cat)) t.cat.nope = 0;
    t.c.adopt(t.cat);
    expect(petFor(t, PetMove.HUG).cat).toBe(t.cat);
  });

  it('a car speeding by scares it off mid-pet, and nothing happens', () => {
    const t = colony();
    petFor(t, PetMove.STROKE);
    t.drive.cars.push({ type: 'volvo', x: 4, z: 0, h: 0, v: 8 });
    for (let i = 0; i < 5; i++) t.c.update(t.player, STEP_S);
    expect(t.c.petting).toBe(null);
    expect(t.toasts).toEqual([]);
  });

  it('on the move, it all happens at once, as before', () => {
    const t = colony();
    t.player.speed = 1;
    t.c.pet(t.cat);
    expect(t.c.petting).toBe(null);
    expect(t.toasts.length).toBe(1);
    expect(t.landed.length).toBe(1);
  });
});
