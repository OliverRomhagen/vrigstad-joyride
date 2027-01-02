// Nya Gondola, the pizzeria by the main road (#133): where `go pizzeria`, and the `pizzeria` mode, stands you. Its room is
// world/pizzeria.ts and render/pizzeria.ts draws it; playing its arcade cabinet and gaming machines comes later (#3002, #2999).
import { PIZZERIA_ENTRANCE, PIZZERIA_FACING_IN, pizzeriaPoint } from '#world/pizzeria';
import { refuse } from './commands';
import { GO_REFUSAL, type GoTarget } from './places';

/** Where `go pizzeria` takes you: just inside the door, looking in at the machines on the back wall, the counter off to
 * your left. Refused on a ride, which couldn't get out of the room, with what `offFirst` says for that ride. */
export function pizzeriaGoTarget(game: { readonly ride: object | null }, offFirst: () => string): GoTarget {
  return () =>
    game.ride
      ? refuse(GO_REFUSAL.IN_CAR, offFirst())
      : {
          ...pizzeriaPoint(PIZZERIA_ENTRANCE.u, PIZZERIA_ENTRANCE.v),
          h: PIZZERIA_FACING_IN,
          name: 'Nya Gondola, the pizzeria by the main road',
        };
}
