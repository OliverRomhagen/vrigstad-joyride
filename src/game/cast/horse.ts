// A Nordsvensk (North Swedish horse, #97), the paddock's farm horse, from boxes, after the art-director agent's sketch: a
// short, deep, stocky cold-blood, about 1.55 m at the withers, with a heavy neck, feathered fetlocks and a halter of
// orange baler twine, the farm's one bit of colour on it. In four parts that move apart, as the yard dog's are
// (yard-dog.ts): its body, its neck and head on a pivot at the shoulder so it can graze and nod, its tail on a pivot
// that swishes, and four legs on their hips. Plain data: render/horse-meshes.ts draws it. Metres, hooves at y = 0, the
// nose along −z as the dog's.
import type { BoxPart } from '#game/box-part';
import { HorseCoat } from '#game/sim/horses';
import { mirrored } from './body';

/** A coat's colours: its body, its mane and tail, and its lower legs. */
interface CoatColours {
  coat: string;
  mane: string;
  legs: string;
}

const COATS: Record<HorseCoat, CoatColours> = {
  // a chestnut with a flaxen mane and tail, as so many Nordsvenskar are
  [HorseCoat.FUX]: { coat: '#a4582e', mane: '#e2cf9c', legs: '#a4582e' },
  // a bay: brown, with black mane, tail and lower legs
  [HorseCoat.BRUN]: { coat: '#71472b', mane: '#2e2723', legs: '#2e2723' },
  // a black, kept off the ink's black so its shape still reads (as the cast's refined() keeps a colour)
  [HorseCoat.SVART]: { coat: '#3b3531', mane: '#2a2522', legs: '#3b3531' },
};
const TWINE = '#e8762b', // the halter: orange baler twine, as on every Småland farm
  HOOF = '#4a4038',
  EYE = '#1c1a18',
  BLAZE = '#ece6da', // the chestnut's white blaze down its face
  MUZZLE_DARK = '#3a302b';

/** Where the neck turns, at the shoulder (m): the neck and head's boxes are measured from it. */
export const HORSE_NECK_AT = { y: 1.15, z: -0.68 } as const;
/** Where the tail hangs from, at the top of the rump (m). */
export const HORSE_TAIL_AT = { y: 1.45, z: 0.9 } as const;
/** How high the legs' hips are (m): each leg's boxes are measured from it. */
export const HORSE_HIP_Y = 0.98;

/** The body: barrel, chest, rump and withers. */
export function horseBodyParts(c: HorseCoat): BoxPart[] {
  const { coat } = COATS[c];
  return [
    [0.64, 0.62, 1.45, 0, 1.2, 0.05, coat], // the barrel, deep and round: a rider will sit on its top, at 1.51 m
    [0.56, 0.6, 0.26, 0, 1.2, -0.78, coat], // the chest, in front of the forelegs
    [0.62, 0.42, 0.4, 0, 1.36, 0.72, coat], // the rump, the croup a little higher than the back
    [0.26, 0.1, 0.45, 0, 1.55, -0.42, coat], // the withers
  ];
}

/** The neck and head, measured from HORSE_NECK_AT: they turn together, down to graze and up to look at you. */
export function horseNeckParts(c: HorseCoat): BoxPart[] {
  const { coat, mane } = COATS[c];
  const parts: BoxPart[] = [
    [0.34, 0.46, 0.44, 0, 0.18, -0.1, coat], // the neck's heavy base
    [0.28, 0.42, 0.36, 0, 0.5, -0.3, coat], // and its top, forward
    [0.08, 0.6, 0.09, 0, 0.42, -0.06, mane], // the mane along the crest
    [0.25, 0.27, 0.5, 0, 0.66, -0.62, coat], // the head
    [0.21, 0.22, 0.22, 0, 0.6, -0.95, coat], // the muzzle
    [0.19, 0.06, 0.06, 0, 0.53, -1.04, MUZZLE_DARK], // the nostrils' dark
    ...mirrored([0.06, 0.15, 0.06, 0.08, 0.87, -0.46, coat]), // ears, up
    [0.12, 0.04, 0.16, 0, 0.815, -0.52, mane], // the forelock, lying on the forehead
    ...mirrored([0.02, 0.05, 0.06, 0.13, 0.7, -0.66, EYE]),
    // the halter: a noseband round the muzzle, a strap up each cheek and one behind the ears
    [0.23, 0.05, 0.24, 0, 0.63, -0.93, TWINE],
    ...mirrored([0.02, 0.27, 0.03, 0.13, 0.66, -0.62, TWINE]),
    [0.27, 0.03, 0.04, 0, 0.79, -0.4, TWINE],
  ];
  if (c === HorseCoat.FUX) parts.push([0.07, 0.01, 0.4, 0, 0.7955, -0.7, BLAZE]); // the blaze, on the face's front
  return parts;
}

/** The tail, measured from HORSE_TAIL_AT, hanging down behind. */
export function horseTailParts(c: HorseCoat): BoxPart[] {
  const { coat, mane } = COATS[c];
  return [
    [0.12, 0.2, 0.14, 0, -0.04, 0.05, coat], // the dock
    [0.17, 0.82, 0.12, 0, -0.5, 0.11, mane], // the hair, to the hocks
  ];
}

/** One leg: its boxes, measured from its hip, and where the hip is on the body. */
export interface HorseLeg {
  boxes: BoxPart[];
  hip: { x: number; y: number; z: number };
}

/**
 * Its four legs, each its own part so it can swing as the horse walks: front left (−x, as it faces −z), front right, hind
 * left and hind right, in the order a gait lists its legs (render/four-legged-gait.ts). Feathered at the fetlock, as a
 * cold-blood is.
 */
export function horseLegs(c: HorseCoat): HorseLeg[] {
  const { coat, legs, mane } = COATS[c],
    feather = c === HorseCoat.FUX ? mane : legs;
  const leg = (x: number, z: number, hind: boolean): HorseLeg => {
    const y = HORSE_HIP_Y,
      boxes: BoxPart[] = [
        [0.17, 0.22, 0.22, 0, 0.02, 0, coat], // its top, carried up into the body, so a swung leg shows no gap
        hind ? [0.19, 0.42, 0.3, 0, -0.21, 0.02, coat] : [0.17, 0.42, 0.22, 0, -0.21, 0, coat], // the gaskin or forearm
        [0.13, 0.5, 0.15, 0, -0.65, 0, legs], // the cannon
        [0.17, 0.12, 0.18, 0, -0.86, 0, feather], // the feathering round the fetlock
        [0.16, 0.07, 0.19, 0, -y + 0.035, -0.01, HOOF],
      ];
    return { boxes, hip: { x, y, z } };
  };
  return [leg(-0.19, -0.6, false), leg(0.19, -0.6, false), leg(-0.19, 0.62, true), leg(0.19, 0.62, true)];
}
