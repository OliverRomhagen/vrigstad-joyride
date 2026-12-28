import { describe, expect, it } from 'vitest';
import { type BoxPart, TaperTo } from '#game/box-part';
import { allParts, type CastPerson, castParts } from '#game/cast/body';
import { EPA_GANG } from '#game/cast/epa-gang';
import { KIOSK_KEEPER_IN_GAME, KIOSK_KEEPER_NIGHT, kioskKeeper } from '#game/cast/kiosk-keeper';
import { DRAGEN, DRAGEN_AT_CAMP_SAT, DRAUGR, knallen, knallenAtCamp } from '#game/cast/knallen';
import { MOOSE_PARTS } from '#game/cast/moose';
import { PLAT_PELLE, PLAT_PELLE_WALKING, PLAT_PELLE_WORKING } from '#game/cast/plat-pelle';
import { CAT_COATS, catParts } from '#game/cat-coats';
import { dogLegs, dogParts } from '#game/yard-dog';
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
  for (const coat of CAT_COATS) it(`the ${coat.id} cat`, () => expect(flushFaces(catParts(coat))).toEqual([]));
  it('the yard dog', () => expect(flushFaces(dogParts())).toEqual([]));
  // each leg is its own mesh, swinging on its hip, so its boxes are checked against each other
  it('the yard dog’s legs', () => expect(dogLegs().flatMap(leg => flushFaces(leg.boxes))).toEqual([]));

  it('finds the flush faces the tall EPA’s collar and face had', () => {
    const collar: BoxPart = [0.42, 0.12, 0.26, 0, 1.46, 0.03, '#25272b'],
      head: BoxPart = [0.25, 0.26, 0.24, 0, 1.58, 0.04, '#e2b796'];
    expect(flushFaces([collar, head])).toHaveLength(1);
    const movedBack: BoxPart = [collar[0], collar[1], collar[2], collar[3], collar[4], 0.025, collar[6]];
    expect(flushFaces([movedBack, head])).toEqual([]);
  });

  it('counts a 0.5 mm gap as flush, and a 1 mm gap as apart', () => {
    // the old spinner's gap: a smaller box 0.5 mm shallower than the one it sits in, so their front faces are 0.5 mm
    // apart, and their back faces too
    const face: BoxPart = [0.1, 0.1, 0.012, 0, 0.5, 0, '#c9a24a'],
      halfMm: BoxPart = [0.06, 0.06, 0.011, 0, 0.5, 0, '#222222'],
      oneMm: BoxPart = [0.06, 0.06, 0.01, 0, 0.5, 0, '#222222'];
    expect(flushFaces([face, halfMm]).map(found => found.slice(0, 2))).toEqual(['z-', 'z+']);
    expect(flushFaces([face, oneMm])).toEqual([]);
  });

  describe('sees a tapered part as drawn', () => {
    // a block, and a narrower post standing in it that tapers upwards, its sides flush with the block's at its foot
    const block: BoxPart = [0.1, 0.11, 0.1, 0, 0.445, 0, '#c9a24a'];

    it('ignores a slanted side that leaves the other face too soon to show', () => {
      // 2 cm deep, its sides slanting in 2.5 cm over its 20 cm: under 0.8 mm apart for only 6.4 mm, 1.28 cm²
      const post: BoxPart = [0.1, 0.2, 0.02, 0, 0.5, 0, '#222222', { to: TaperTo.UP, tip: [0.5, 1] }];
      expect(flushFaces([block, post])).toEqual([]);
    });

    it('finds the band of a slanted side under 0.8 mm off a flat face', () => {
      // a post leaning out 1 cm over its 20 cm, its side reaching the cap's for its top 1.6 cm: 9.6 cm², which the
      // plain box, 1 cm inside the cap's side, never comes near
      const post: BoxPart = [
          0.08,
          0.2,
          0.06,
          0,
          0.5,
          0,
          '#222222',
          { to: TaperTo.UP, tip: [1, 1], lean: [0.01, 0, 0] },
        ],
        cap: BoxPart = [0.1, 0.1, 0.1, 0, 0.6, 0, '#c9a24a'];
      expect(flushFaces([cap, post]).map(found => found.slice(0, 2))).toEqual(['x+']);
    });

    it('finds a tip face where its lean puts it', () => {
      // a 4 cm post whose top leans 5 cm east, flush with the top of a block beside it that the plain box doesn't reach
      const post: BoxPart = [
          0.04,
          0.1,
          0.04,
          0,
          0.5,
          0,
          '#222222',
          { to: TaperTo.UP, tip: [1, 1], lean: [0.05, 0, 0] },
        ],
        beside: BoxPart = [0.04, 0.1, 0.06, 0.07, 0.5, 0, '#c9a24a'];
      expect(flushFaces([post, beside]).map(found => found.slice(0, 2))).toEqual(['y+']);
    });

    it('sees a flush face past a tapered part in front of it', () => {
      // a plate set flush in the block's front, and in front of both a box tapering to a 2.5 cm point at their faces:
      // its plain box would hide the plate's face, the drawn one hides little of it
      const plate: BoxPart = [0.06, 0.06, 0.1, 0, 0.5, 0, '#222222'],
        point: BoxPart = [0.1, 0.1, 0.1, 0, 0.5, 0.101, '#3a6b35', { to: TaperTo.Z_MINUS, tip: [0.25, 0.25] }];
      expect(flushFaces([block, plate, point]).map(found => found.slice(0, 2))).toContain('z+');
    });
  });
});
