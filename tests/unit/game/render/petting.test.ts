import { describe, expect, it } from 'vitest';
import { PET_TREAT_LEAD_S, PetMove, type Petting, petBeatS } from '#game/cat-petting';
import type { Cat } from '#game/cats';
import { newPetDrawn, petDrawn } from '#game/render/petting';

const pet = (move: PetMove, t: number): Petting => ({
  cat: {} as Cat,
  move,
  treat: true,
  came: true,
  x: 0,
  z: 0,
  h: 0.7,
  waitS: 1,
  t,
  landed: false,
  line: '',
  lineS: 0,
  afterS: 0,
  nopeBefore: 0,
});

describe('petting a cat, as drawn', () => {
  it('moves the hand from the treat onto the cat without a jump at the beat, whatever the move', () => {
    for (const move of Object.values(PetMove)) {
      const beat = petBeatS({ treat: true }),
        before = petDrawn(pet(move, beat - 1e-4), 1, 0, newPetDrawn()),
        after = petDrawn(pet(move, beat + 1e-4), 1, 0, newPetDrawn());
      expect(before.hand.distanceTo(after.hand), move).toBeLessThan(0.01);
      expect(Math.abs(before.reach - after.reach), move).toBeLessThan(0.01);
    }
  });

  it('puts the treat away as you reach for the cat', () => {
    const held = petDrawn(pet(PetMove.STROKE, PET_TREAT_LEAD_S - 0.01), 1, 0, newPetDrawn()).treat,
      reaching = petDrawn(pet(PetMove.STROKE, PET_TREAT_LEAD_S), 1, 0, newPetDrawn()).treat;
    expect([held, reaching]).toEqual([true, false]);
  });
});
