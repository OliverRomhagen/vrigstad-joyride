// EPA-gänget as a crew (#704): the tall one, the girl and the DJ in their gang EPA, hanging in the car park behind
// Hemköp by Torget and cruising a lap of the middle of the village at the EPA-traktor's 30 km/h. Plain data.
import { EPA_GANG, EPA_GREEN, EpaGangId } from '#game/cast/epa-gang';
import { PART_SLOTS } from './car-part-types';
import type { CrewDef } from './crews';
import { DECALS } from './paint-jobs';
import { BASS_BOX_OPTIONS } from './parts/bass-box';
import { DICE_COLOURS } from './parts/epa-dice';
import { LGF_OPTIONS } from './parts/epa-lgf';
import { EXHAUSTS } from './parts/exhaust';
import { NEON_IDS } from './parts/neon';
import { RIM_FINISHES } from './parts/rims';
import { STICKER_IDS } from './parts/sticker';
import { TINT_OPTIONS } from './parts/tint';
import { specFor } from './vehicle-spec';

/** The gang EPA: a Duett in the gang's green with rally stripes, its neon green too, the LGF sign a blinking LED, fuzzy
 * dice, black rims, twin pipes and dark glass, all from Plåt-Pelle's shelves, so the garage could build the same; and on
 * its bed the bass box playing EPA-dunk, which he doesn't sell yet (sim/parts/bass-box.ts). */
const GANG_EPA = {
  type: 'epa',
  color: EPA_GREEN,
  decal: DECALS.STRIPES,
  parts: {
    [PART_SLOTS.NEON]: NEON_IDS.GREEN,
    [PART_SLOTS.LGF]: LGF_OPTIONS.LED,
    [PART_SLOTS.DICE]: DICE_COLOURS.WHITE,
    [PART_SLOTS.RIMS]: RIM_FINISHES.BLACK,
    [PART_SLOTS.EXHAUST]: EXHAUSTS.TWIN,
    [PART_SLOTS.TINT]: TINT_OPTIONS.DARK,
    [PART_SLOTS.STICKER]: STICKER_IDS.RAGGARE,
    [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG,
  },
} as const satisfies CrewDef['ride'];

/** Where they hang: the car park's east bay behind Hemköp, which the service road from Växjövägen enters at its south-west
 * corner and the one to Korpral Gräns Väg leaves at its north-east, so the lap drives through it. */
const SPOT_LEG = 7;

export const EPA_CREW: CrewDef = {
  id: 'epa-ganget',
  name: 'EPA-gänget',
  colour: EPA_GREEN,
  members: [EPA_GANG[EpaGangId.EPA], EPA_GANG[EpaGangId.EPA_GIRL], EPA_GANG[EpaGangId.EPA_SHORT]],
  gunner: 2, // the DJ, at the bass box's handlebar
  ride: GANG_EPA,
  // from Torget north on Växjövägen, east through the car park, south down Korpral Gräns Väg and back west along
  // Ägostigen: about 440 m, a minute at 30 km/h (points from data/vrigstad.json's roads)
  lap: [
    [6, 1],
    [13, 12],
    [16, 20],
    [18, 27],
    [18, 33],
    [28, 34],
    [67, 37],
    [80, 45], // the spot
    [92, 52],
    [101, 57],
    [135, 60],
    [143, -68],
    [130, -62],
    [107, -53],
    [104, -52],
    [31, -20],
    [24, -15],
    [16, -9],
  ],
  spotLeg: SPOT_LEG,
  cruiseMs: specFor(GANG_EPA.type).max, // the EPA-traktor's 30 km/h, its top speed
  hangS: [40, 90],
  laps: 2,
  parkAlongMaxM: 25, // the spot's leg and the next, behind Hemköp: further on it would stand in a lane of the road
};
