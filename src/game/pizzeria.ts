// Nya Gondola, the pizzeria by the main road (#133): where `go pizzeria` and `go janne-vegas`, and their modes, stand
// you. Its room is world/pizzeria.ts and render/pizzeria.ts draws it; playing its gaming machines is janne-vegas.ts's
// (#2999), its arcade cabinet comes later (#3002).
import { PIZZERIA_ENTRANCE, PIZZERIA_FACING_IN, pizzeriaPoint, SLOTS_A_FRONT } from '#world/pizzeria';
import { refuse } from './commands';
import { GO_REFUSAL, type GoTarget } from './places';

/** Where in the pizzeria `go` can stand you, facing in: its spot in the room's frame, and its name. */
export const PizzeriaSpot = {
  /** just inside the door, looking in at the machines on the back wall, the counter off to your left */
  ENTRANCE: { ...PIZZERIA_ENTRANCE, name: 'Nya Gondola, the pizzeria by the main road' },
  /** in front of the Janne Vegas by the palm, within E's reach of it, facing its screen */
  SLOTS: { ...SLOTS_A_FRONT, name: 'Janne Vegas in Nya Gondola' },
} as const;
type PizzeriaSpot = (typeof PizzeriaSpot)[keyof typeof PizzeriaSpot];

/** Where `go pizzeria` takes you, or another spot inside. Refused on a ride, which couldn't get out of the room, with
 * what `offFirst` says for that ride. */
export function pizzeriaGoTarget(
  game: { readonly ride: object | null },
  offFirst: () => string,
  spot: PizzeriaSpot = PizzeriaSpot.ENTRANCE,
): GoTarget {
  return () =>
    game.ride
      ? refuse(GO_REFUSAL.IN_CAR, offFirst())
      : { ...pizzeriaPoint(spot.u, spot.v), h: PIZZERIA_FACING_IN, name: spot.name };
}
