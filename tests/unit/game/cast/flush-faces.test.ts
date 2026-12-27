import { describe, expect, it } from 'vitest';
import type { BoxPart } from '#game/box-part';
import { allParts, type CastPerson, castParts } from '#game/cast/body';
import { EPA_GANG } from '#game/cast/epa-gang';
import { KIOSK_KEEPER_IN_GAME, KIOSK_KEEPER_NIGHT, kioskKeeper } from '#game/cast/kiosk-keeper';
import { DRAGEN, DRAGEN_AT_CAMP_SAT, DRAUGR, knallen, knallenAtCamp } from '#game/cast/knallen';
import { MOOSE_PARTS } from '#game/cast/moose';
import { PLAT_PELLE, PLAT_PELLE_WALKING, PLAT_PELLE_WORKING } from '#game/cast/plat-pelle';
import { dogParts } from '#game/yard-dog';
import { flushFaces } from '../flush-faces';

// The rule and the reason are in ../flush-faces.ts: two boxes' faces flush in different colours flicker (z-fighting).

const people: Record<string, CastPerson> = {
  ...Object.fromEntries(Object.entries(EPA_GANG).map(([id, p]) => [`EPA-gänget ${id}`, p])),
  'the kiosk keeper': kioskKeeper(),
  'the kiosk keeper armed': kioskKeeper(true),
  Knallen: knallen(),
  'Knallen armed': knallen(true),
  'Knallen at his camp': knallenAtCamp(),
  'the kiosk keeper in the game': KIOSK_KEEPER_IN_GAME,
  'the kiosk keeper at night': KIOSK_KEEPER_NIGHT,
  Dragen: DRAGEN,
  'Dragen sat at the camp': DRAGEN_AT_CAMP_SAT,
  Draugr: DRAUGR,
  'Plåt-Pelle': PLAT_PELLE,
  'Plåt-Pelle working': PLAT_PELLE_WORKING,
  'Plåt-Pelle walking': PLAT_PELLE_WALKING,
};

describe('no two faces of a model lie flush in different colours', () => {
  for (const [name, person] of Object.entries(people))
    it(name, () => expect(flushFaces(allParts(castParts(person)))).toEqual([]));
  it('the moose', () => expect(flushFaces(MOOSE_PARTS)).toEqual([]));
  it('the yard dog', () => expect(flushFaces(dogParts())).toEqual([]));

  it('finds the flush faces the tall EPA’s collar and face had', () => {
    const collar: BoxPart = [0.42, 0.12, 0.26, 0, 1.46, 0.03, '#25272b'],
      head: BoxPart = [0.25, 0.26, 0.24, 0, 1.58, 0.04, '#e2b796'];
    expect(flushFaces([collar, head])).toHaveLength(1);
    const movedBack: BoxPart = [collar[0], collar[1], collar[2], collar[3], collar[4], 0.025, collar[6]];
    expect(flushFaces([movedBack, head])).toEqual([]);
  });
});
