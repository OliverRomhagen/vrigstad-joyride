// A Nordsvensk (North Swedish horse, #97), the paddock's farm horse, from boxes, after the art-director agent's sketch: a
// short, deep, stocky cold-blood, about 1.55 m at the withers, with a heavy neck, feathered fetlocks and a halter of
// orange baler twine, the farm's one bit of colour on it. In four parts that move apart, as the yard dog's are
// (yard-dog.ts): its body, its neck and head on a pivot at the shoulder so it can graze and nod, its tail on a pivot
// that swishes, and four legs on their hips. Plain data: render/horse-meshes.ts draws it. Metres, hooves at y = 0, the
// nose along −z as the dog's.
import { type BoxPart, TaperTo } from '#game/box-part';
import { HorseCoat } from '#game/sim/horses';
import { mirrored } from './body';

/** A coat's colours: its body, its mane and tail, and its lower legs. */
interface CoatColours {
  coat: string;
  mane: string;
  legs: string;
  /** the muzzle, darker than the coat, as the moose's nose */
  muzzle: string;
}

const COATS: Record<HorseCoat, CoatColours> = {
  // a chestnut with a flaxen mane and tail, as so many Nordsvenskar are
  [HorseCoat.FUX]: { coat: '#a4582e', mane: '#e2cf9c', legs: '#87462a', muzzle: '#6b3a22' },
  // a bay: brown, with black mane, tail and lower legs
  [HorseCoat.BRUN]: { coat: '#71472b', mane: '#2e2723', legs: '#2e2723', muzzle: '#2e2723' },
  // a black, a warm near-black that still parts from the ink's outline by its brown
  [HorseCoat.SVART]: { coat: '#3b3531', mane: '#2a2522', legs: '#3b3531', muzzle: '#2a2522' },
};
const TWINE = '#e8762b', // the halter: orange baler twine, as on every Småland farm
  HOOF = '#4a4038',
  EYE = '#1c1a18',
  BLAZE = '#ddd5c6', // the chestnut's white blaze down its face
  MUZZLE_DARK = '#3a302b';

/** Where the neck turns, at the shoulder (m): the neck and head's boxes are measured from it. */
export const HORSE_NECK_AT = { y: 1.15, z: -0.68 } as const;
/** Where the tail hangs from, at the top of the rump (m). */
export const HORSE_TAIL_AT = { y: 1.34, z: 0.94 } as const;
/** Where a rider sits (m): on the flat top of the barrel, a little forward of its middle (the nose is −z). */
export const HORSE_SEAT = { y: 1.51, z: -0.05 } as const;
/** How high the legs' hips are (m): each leg's boxes are measured from it. */
const HORSE_HIP_Y = 0.98;

/** The body: barrel, chest, rump and withers. */
export function horseBodyParts(c: HorseCoat): BoxPart[] {
  const { coat } = COATS[c];
  return [
    [0.64, 0.69, 1.1, 0, 1.165, -0.15, coat], // the barrel, deep: a rider will sit on its flat top, at 1.51 m
    [0.6, 0.62, 0.26, 0, 1.17, -0.78, coat, { to: TaperTo.Z_MINUS, tip: [0.85, 0.8], lean: [0, 0.03, 0] }], // the broad chest, its breast rounded
    // the rump, wider than the barrel (a Nordsvensk's best feature from behind), flush with the back on top, rounding down to the tail
    [0.7, 0.69, 0.55, 0, 1.165, 0.675, coat, { to: TaperTo.Z_PLUS, tip: [0.85, 0.7], lean: [0, -0.036, 0] }],
    // the withers, a low wedge from under the mane that ramps down into the back
    [0.42, 0.12, 0.64, 0, 1.57, -0.48, coat, { to: TaperTo.Z_PLUS, tip: [0.9, 0.25], lean: [0, -0.045, 0] }],
  ];
}

/**
 * The neck and head, measured from HORSE_NECK_AT: they turn together, down to graze and up to look at you. The neck rises
 * forward about 40° and the head hangs from the poll about 23° below level, so one pivot gives a head near vertical at the
 * grass and near level when it watches you. The slants are boxes sheared by their taper, still 12 triangles each.
 */
export function horseNeckParts(c: HorseCoat): BoxPart[] {
  const { coat, mane, muzzle } = COATS[c];
  const up = (tip: readonly [number, number], lean: readonly [number, number, number]) => ({
    to: TaperTo.UP,
    tip,
    lean,
  });
  const parts: BoxPart[] = [
    // the neck: deep where it leaves the chest, rising forward to a thin throatlatch
    [0.38, 0.65, 0.56, 0, 0.275, 0.06, coat, up([0.684, 0.5], [0, 0, -0.65])],
    // the thick mane, from the withers up the crest to the poll, filling the dip in front of the withers
    [0.1, 0.32, 0.23, 0, 0.52, -0.055, mane, up([0.9, 0.61], [0, 0, -0.435])],
    // the head, long and heavy: deep at the cheek, narrowing and dropping towards the nose
    [0.3, 0.4, 0.6, 0, 0.59, -0.76, coat, { to: TaperTo.Z_MINUS, tip: [0.72, 0.65], lean: [0, -0.25, 0] }],
    [0.24, 0.26, 0.14, 0, 0.35, -1.04, muzzle], // the square, soft muzzle, darker
    [0.18, 0.05, 0.02, 0, 0.4, -1.115, MUZZLE_DARK], // the nostrils
    ...mirrored([0.08, 0.2, 0.08, 0.085, 0.8, -0.55, coat, up([0.6, 0.5], [0.02, 0, -0.03])]), // ears, on the poll
    [0.13, 0.12, 0.12, 0, 0.66, -0.65, mane, up([0.7, 0.6], [0, 0, -0.06])], // the forelock, a tuft between the ears
    ...mirrored([0.02, 0.06, 0.07, 0.136, 0.58, -0.74, EYE]),
    // the halter: a noseband round the head, a strap up each cheek behind the eye, one over the poll behind the ears
    [0.255, 0.32, 0.05, 0, 0.42, -0.88, TWINE],
    ...mirrored([0.02, 0.49, 0.035, 0.128, 0.545, -0.86, TWINE, up([1, 1], [0.024, 0, 0.34])]),
    [0.31, 0.06, 0.045, 0, 0.76, -0.49, TWINE],
  ];
  // the blaze, down the face from the forelock to the noseband
  if (c === HorseCoat.FUX)
    parts.push([
      0.07,
      0.02,
      0.155,
      0,
      0.669,
      -0.7775,
      BLAZE,
      { to: TaperTo.Z_MINUS, tip: [1, 1], lean: [0, -0.082, 0] },
    ]);
  return parts;
}

/** The tail, measured from HORSE_TAIL_AT, hanging down behind. */
export function horseTailParts(c: HorseCoat): BoxPart[] {
  const { coat, mane } = COATS[c];
  return [
    [0.12, 0.2, 0.14, 0, -0.04, 0.05, coat], // the dock
    [0.22, 0.85, 0.14, 0, -0.5, 0.1, mane, { to: TaperTo.UP, tip: [0.6, 0.7] }], // the hair, narrow at the dock and full below it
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
        [0.19, 0.22, 0.22, 0, 0.02, 0, coat], // its top, carried up into the body, so a swung leg shows no gap
        hind ? [0.22, 0.44, 0.32, 0, -0.21, 0.02, coat] : [0.2, 0.42, 0.24, 0, -0.21, 0, coat], // the gaskin or forearm
        [0.15, 0.5, 0.17, 0, -0.65, 0, legs], // the cannon
        [0.21, 0.16, 0.22, 0, -0.86, 0, feather], // a chunky boot of feathering round the fetlock, readable at 20 m
        [0.19, 0.08, 0.21, 0, -y + 0.04, -0.01, HOOF],
      ];
    return { boxes, hip: { x, y, z } };
  };
  return [leg(-0.2, -0.6, false), leg(0.2, -0.6, false), leg(-0.2, 0.62, true), leg(0.2, 0.62, true)];
}
