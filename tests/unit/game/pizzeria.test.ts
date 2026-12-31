import { describe, expect, it } from 'vitest';
import { pizzeriaGoTarget } from '#game/pizzeria';
import { GO_REFUSAL, type GoTarget } from '#game/places';
import { PIZZERIA_ENTRANCE, PIZZERIA_FACING_IN, pizzeriaPoint } from '#world/pizzeria';

describe('go pizzeria', () => {
  const spot = (t: GoTarget) => (typeof t === 'function' ? t() : t);
  it('takes you on foot just inside the door, facing into the shop', () => {
    expect(spot(pizzeriaGoTarget({ inCar: false }))).toMatchObject({
      ...pizzeriaPoint(PIZZERIA_ENTRANCE.u, PIZZERIA_ENTRANCE.v),
      h: PIZZERIA_FACING_IN,
    });
  });

  it('refuses in a car, which could not get back out of the room', () => {
    const game = { inCar: true },
      target = pizzeriaGoTarget(game);
    expect(spot(target)).toMatchObject({ ok: false, code: GO_REFUSAL.IN_CAR });
    game.inCar = false; // read as it runs, not when the commands were made
    expect(spot(target)).toMatchObject({ name: 'Nya Gondola, the pizzeria by the main road' });
  });
});
