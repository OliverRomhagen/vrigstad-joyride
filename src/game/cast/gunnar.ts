// Galne Gunnar, chairman of Svinseryds Skyttegille (a made-up guild, grundat 1949), as the game builds him (#1520, #2677):
// he keeps the shooting range's pavilion as the arena's gateway (sim/gateways.ts) and goes home to the club's cottage at
// night (gillet-host.ts). Moved in from the drafts
// (docs/plans/npc-drafts/galne-gunnar.md and people-model.ts), whose workbench takes him from here. From the
// art-director agent's design. Gillesblå, the 1949 banner's velvet, is his colour and nobody else's: an indigo between
// the police's blue (only ever with its lime checks) and the pensioners' lilac, darker than the gegga's blue and purple
// so a splat still shows on it. He wears it only on the banner, the ledger and his soles. The Halmgubbe's own straw
// means his members wherever it shows. No gun anywhere on him: the only shooting man in the village with nothing to
// shoot. Plain data: render/cast-mesh.ts draws him. Metres, feet at y = 0, the face along +z.
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { type CastPerson, mirrored, SKIN_SHADE } from './body';

// his colour, the banner's velvet: on the banner, the ledger and his soles, nobody else's
const GILLESBLA = '#4d4a9c';
const CANVAS = '#9c9580', // the shooting jacket, greyer than the straw and Knallen's ochre
  CANVAS_HEM = '#7f7966',
  PAD_LEATHER = '#5a3f2c',
  HEMVARN_WOOL = '#5d625a', // trousers and cap: the bit of hemvärn about him, with no green and no camouflage
  STRAW = '#d8b45a', // the Halmgubbe's straw (src/game/arena.ts)
  GAVEL = '#7a5234',
  WOOD = '#a8784a',
  BRASS = '#a8843f',
  STEEL = '#b8bcc0',
  CREAM = '#efe9dc';

/** What his right arm does: the gavel at his side, the gavel up to bang, or reaching out for a gun handed to him. */
export const GunnarPose = { AT_REST: 'at-rest', GAVEL_UP: 'gavel-up', HOLDING: 'holding' } as const;
export type GunnarPose = (typeof GunnarPose)[keyof typeof GunnarPose];

// the gavel arm: the guild's real gavel went missing in 1974, so this one is a kubbe on a broom handle, with one brass
// band, big enough to read in his raised hand from 20 m
const RIGHT_ARMS: Record<GunnarPose, BoxPart[]> = {
  [GunnarPose.AT_REST]: [
    [0.12, 0.44, 0.14, -0.3, 1.16, 0, CANVAS],
    [0.13, 0.1, 0.15, -0.3, 1.04, -0.02, PAD_LEATHER], // the elbow pad
    [0.1, 0.11, 0.08, -0.3, 0.92, 0.02, SKIN_SHADE],
    [0.035, 0.3, 0.035, -0.3, 0.79, 0.05, WOOD], // the broom handle,
    [0.11, 0.11, 0.22, -0.3, 0.65, 0.05, GAVEL], // the kubbe, long side along z
    [0.115, 0.115, 0.03, -0.3, 0.65, 0.05, BRASS],
  ],
  // the gavel up, about to bang ("Dunk! Mötet ä öppnat."); with the banner on his left, from behind he's a U
  [GunnarPose.GAVEL_UP]: [
    [0.12, 0.44, 0.14, -0.3, 1.62, 0.03, CANVAS],
    [0.13, 0.1, 0.15, -0.3, 1.47, -0.03, PAD_LEATHER],
    [0.1, 0.11, 0.08, -0.3, 1.89, 0.05, SKIN_SHADE],
    [0.035, 0.28, 0.035, -0.3, 2.04, 0.05, WOOD],
    [0.11, 0.11, 0.22, -0.3, 2.2, 0.05, GAVEL],
    [0.115, 0.115, 0.03, -0.3, 2.2, 0.05, BRASS],
  ],
  // a gun handed to him: the gavel set aside, the right arm reaching forward as the left does for the ledger
  [GunnarPose.HOLDING]: [
    [0.12, 0.26, 0.14, -0.3, 1.27, 0.01, CANVAS],
    [0.13, 0.1, 0.15, -0.3, 1.13, -0.01, PAD_LEATHER],
    [0.1, 0.1, 0.24, -0.3, 1.1, 0.12, CANVAS],
    [0.1, 0.11, 0.08, -0.3, 1.1, 0.26, SKIN_SHADE],
  ],
};
/** Where his right hand is in the holding pose, for a gun put in it (m). */
export const GUNNAR_HOLD_HAND: [x: number, y: number, z: number] = [-0.3, 1.1, 0.26];

const HEAD: BoxPart = [0.27, 0.29, 0.27, 0, 1.575, 0.01, SKIN];

// 1.80 m to his cap and 2.33 m to his banner's top: a narrow upright man, chest out as on parade, the guild's square
// banner off-centre over his left shoulder and a båtmössa nobody else wears. The ledger of members on his left arm, the
// gavel in his right, straw out of his collar where the chase camera sees it.
const BODY: BoxPart[] = [
  [0.38, 0.1, 0.24, 0, 0.87, 0, HEMVARN_WOOL],
  [0.46, 0.48, 0.28, 0, 1.16, 0, CANVAS], // the shooting jacket,
  [0.47, 0.04, 0.29, 0, 0.94, 0, CANVAS_HEM],
  [0.2, 0.06, 0.3, -0.15, 1.42, 0, PAD_LEATHER], // its pad over the right shoulder, where the butt goes,
  [0.14, 0.24, 0.02, -0.12, 1.28, 0.145, PAD_LEATHER], // and down his front
  ...[BRASS, STEEL, '#8a5a34'].map((c, i): BoxPart => [0.05, 0.06, 0.012, 0.07 + i * 0.05, 1.33, 0.146, c]), // skyttemärken
  ...mirrored([0.06, 0.1, 0.04, 0.09, 1.45, -0.15, STRAW]), // straw out of his collar: he stuffs the members
  [0.1, 0.05, 0.1, 0, 1.415, 0, SKIN],
  HEAD,
  [0.2, 0.05, 0.04, 0, 1.51, 0.145, '#d9d4c8'], // a walrus moustache
  [0.28, 0.2, 0.04, 0, 1.61, -0.13, '#c9c6bf'], // cropped grey hair at the back, under the cap
  [0.15, 0.08, 0.3, 0, 1.76, 0, HEMVARN_WOOL], // the båtmössa, long front to back
  // the guild's banner, on a pole from his belt up past his left shoulder, the cloth hung from the crossbar
  [0.045, 0.93, 0.045, 0.16, 1.335, -0.16, WOOD], // ends where the cloth starts, clear of the target's gold
  [0.46, 0.03, 0.03, 0.16, 2.23, -0.16, WOOD],
  [0.4, 0.42, 0.02, 0.16, 2.01, -0.16, GILLESBLA],
  // the guild's target in rings, square as the old paper ones, through the cloth so both sides show it
  [0.26, 0.26, 0.026, 0.16, 2.0, -0.16, CREAM],
  [0.18, 0.18, 0.03, 0.16, 2.0, -0.16, GILLESBLA],
  [0.1, 0.1, 0.034, 0.16, 2.0, -0.16, CREAM],
  [0.04, 0.04, 0.038, 0.16, 2.0, -0.16, BRASS], // the gold in the middle
  [0.06, 0.08, 0.06, 0.16, 2.29, -0.16, BRASS], // the finial
  // the left arm, the ledger of members held to his chest
  [0.12, 0.26, 0.14, 0.3, 1.27, 0.01, CANVAS],
  [0.13, 0.1, 0.15, 0.3, 1.13, -0.01, PAD_LEATHER],
  [0.1, 0.1, 0.22, 0.27, 1.1, 0.13, CANVAS],
  [0.1, 0.11, 0.08, 0.2, 1.12, 0.2, SKIN_SHADE],
  [0.22, 0.3, 0.05, 0.08, 1.1, 0.17, GILLESBLA], // the ledger,
  [0.01, 0.28, 0.04, 0.195, 1.1, 0.17, CREAM], // its pages
];

/** Galne Gunnar in a pose: the gavel at his side unless he bangs it, or holds a gun he's handed. */
export function gunnar(pose: GunnarPose = GunnarPose.AT_REST): CastPerson {
  return {
    id: 'gunnar',
    body: {
      hipY: 0.84,
      legX: 0.1,
      leg: [
        [0.15, 0.72, 0.17, 0, -0.36, 0, HEMVARN_WOOL],
        [0.16, 0.13, 0.28, 0, -0.775, 0.04, '#3a3532'], // boots
      ],
      body: [...BODY, ...RIGHT_ARMS[pose]],
    },
    head: HEAD,
    // bushy grey brows, the warm smile under the moustache: a live visitor is the best thing that's happened in years
    face: { brow: '#d9d4c8', browH: 0.045, browW: 0.3 },
    grime: { mudM: 0.2, mud: 0.3, wear: 0.1 }, // the range's sand on his boots, the jacket worn since the 60s
    sole: GILLESBLA,
  };
}
