// Animals as style samples, beside the villager drafts: four birds from the bird quest's starting set (#329) and an
// älg, in the same boxes and colour rules as the people, to judge the look as a whole. Not finished models: animals are
// another contributor's work; legs and wings are rigid and nothing flaps. From the art-director agent's design.
// Feet at y = 0 (a duck's waterline), bill or nose to +z, metres.
import * as THREE from 'three';
import type { BoxPart } from '../../../src/game/box-part';
import { boxGeo, paintMat } from '../../../src/game/render/models';
import { BONE, TWINE } from './people-model';

const mirrored = (p: BoxPart): BoxPart[] => [p, [p[0], p[1], p[2], -p[3], p[4], p[5], p[6]]];

export const AnimalId = {
  SKATA: 'skata',
  GRASAND: 'grasand',
  TRANA: 'trana',
  HAVSORN: 'havsorn',
  ALG: 'alg',
  HOFMASTAREN: 'hofmastaren',
} as const;
type AnimalId = (typeof AnimalId)[keyof typeof AnimalId];

interface Animal {
  name: string;
  // birds are drawn bigger than life, so they read by their outline from the chase camera: a real magpie is about 11
  // pixels tall at 20 m
  scale: number;
  lift?: number; // m above the ground, for one in flight
  parts: BoxPart[];
}

// dark plumage is lifted off the ink's colour, and no red anywhere: next to the pink-red gegga it reads as blood
const CROW_BLACK = '#33373f', // the cast's lifted black, as the magpie's
  CROW_GREY = '#9a9c98', // a hooded crow's grey: lighter and cooler than Kaparen's stone camo, so it reads on his cape
  CROW_BILL = '#2b2f36',
  CROW_LEG = '#3a3d44';
const ALG_BODY = '#4d3b2f',
  ALG_DARK = '#3f3128',
  ALG_LEG = '#a39a8a',
  ANTLER = '#c9b48e';

const ANIMALS: Record<AnimalId, Animal> = {
  // Hofmästaren, Kaparen's crow (kaparen.md): a pirate's pet is meant to be a parrot, and the woods' answer is a crow
  // who stands like a head waiter. A hooded crow, whose black hood, wings and tail over a grey body already read as a
  // tailcoat over a waistcoat; at attention, chin up, in the crew's bone-white shirt front, with a bow tie Kaparen tied
  // from the hunting club's baler twine. Smaller than the magpie's scale: he's read against Kaparen, not on his own.
  // No eyes: at this size they're smaller than the chase camera shows. From the art-director agent's design.
  [AnimalId.HOFMASTAREN]: {
    name: 'Hofmästaren',
    scale: 1.1,
    parts: [
      [0.13, 0.16, 0.13, 0, 0.14, 0, CROW_GREY], // the body, upright: taller than deep
      [0.09, 0.1, 0.012, 0, 0.17, 0.071, BONE], // the shirt front, standing proud of the breast
      [0.075, 0.028, 0.014, 0, 0.222, 0.083, TWINE], // the bow tie, of baler twine,
      [0.024, 0.032, 0.014, 0, 0.222, 0.085, '#b85a22'], // its knot, darker
      [0.09, 0.06, 0.09, 0, 0.245, 0.015, CROW_BLACK], // the neck, held straight
      [0.1, 0.1, 0.11, 0, 0.32, 0.025, CROW_BLACK], // the hood
      [0.04, 0.032, 0.06, 0, 0.33, 0.105, CROW_BILL], // the bill, set high on the face,
      [0.022, 0.02, 0.04, 0, 0.338, 0.15, CROW_BILL], // its tip lifted: nose in the air
      ...mirrored([0.025, 0.15, 0.16, 0.0775, 0.165, -0.025, CROW_BLACK]), // folded wings: the tailcoat
      ...mirrored([0.03, 0.12, 0.03, 0.025, 0.075, -0.085, CROW_BLACK]), // the tail straight down, split: the coat's tails
      ...mirrored([0.02, 0.06, 0.02, 0.03, 0.03, 0.005, CROW_LEG]),
      ...mirrored([0.035, 0.012, 0.06, 0.03, 0.006, 0.02, CROW_LEG]),
    ],
  },
  // the village's thief: black and white, a tail longer than itself, and a ring-pull from a kiosk can in its beak
  [AnimalId.SKATA]: {
    name: 'Skata',
    scale: 1.5,
    parts: [
      [0.16, 0.15, 0.26, 0, 0.19, 0, '#33373f'],
      [0.17, 0.1, 0.18, 0, 0.145, 0.03, '#eeeae0'], // the white belly, big enough to read: the white is a magpie's sign
      ...mirrored([0.02, 0.06, 0.14, 0.106, 0.22, -0.01, '#eeeae0']), // white shoulders, outside the folded wings
      ...mirrored([0.025, 0.1, 0.22, 0.09, 0.2, -0.05, '#34415a']), // folded wings, a blue sheen
      [0.11, 0.11, 0.11, 0, 0.3, 0.14, '#33373f'],
      [0.03, 0.03, 0.07, 0, 0.29, 0.225, '#2b2f36'],
      [0.045, 0.006, 0.045, 0, 0.285, 0.265, '#b8bcc0'], // the ring-pull it stole: steel, never gold
      [0.05, 0.025, 0.36, 0, 0.23, -0.3, '#2f4a52'], // the tail, a green-blue sheen
      [0.075, 0.025, 0.1, 0, 0.24, -0.45, '#2f4a52'],
      ...mirrored([0.02, 0.12, 0.02, 0.04, 0.06, 0, '#33373f']),
    ],
  },
  // a drake on Slättsjön, floating low; the black curl on his tail is the drake's own
  [AnimalId.GRASAND]: {
    name: 'Gräsand',
    scale: 1.4,
    parts: [
      [0.26, 0.2, 0.5, 0, 0.04, 0, '#a7a59c'],
      [0.24, 0.16, 0.12, 0, 0.08, 0.22, '#8a6a50'], // the breast: dull brown, never red at the neck
      [0.2, 0.12, 0.12, 0, 0.09, -0.23, '#33373f'],
      [0.16, 0.04, 0.08, 0, 0.12, -0.3, '#e8e4da'],
      [0.03, 0.06, 0.03, 0, 0.18, -0.25, '#33373f'], // the curl up,
      [0.03, 0.03, 0.06, 0, 0.22, -0.22, '#33373f'], // and over
      ...mirrored([0.03, 0.1, 0.3, 0.13, 0.1, -0.03, '#8f8a82']),
      [0.12, 0.025, 0.12, 0, 0.2, 0.22, '#eeeae0'], // the white collar
      [0.1, 0.08, 0.1, 0, 0.25, 0.23, '#2c5e45'],
      [0.12, 0.12, 0.16, 0, 0.33, 0.25, '#2c5e45'],
      [0.07, 0.03, 0.1, 0, 0.31, 0.37, '#d9b84a'],
    ],
  },
  // a grey stilt in the fields, with the dark bustle of feathers drooping over its rump
  [AnimalId.TRANA]: {
    name: 'Trana',
    scale: 1.3,
    parts: [
      ...mirrored([0.03, 0.78, 0.03, 0.06, 0.39, 0, '#3a3d44']),
      ...mirrored([0.05, 0.02, 0.12, 0.06, 0.01, 0.04, '#3a3d44']),
      [0.3, 0.3, 0.6, 0, 0.92, -0.02, '#9aa0a6'],
      ...mirrored([0.04, 0.24, 0.5, 0.16, 0.95, -0.04, '#8f949a']),
      [0.32, 0.2, 0.26, 0, 0.86, -0.34, '#5d6268'], // the bustle, hanging low behind
      [0.09, 0.3, 0.1, 0, 1.18, 0.24, '#9aa0a6'],
      [0.08, 0.26, 0.08, 0, 1.45, 0.27, '#33373f'],
      ...mirrored([0.02, 0.22, 0.05, 0.045, 1.46, 0.27, '#eeeae0']), // the white stripe down the black neck
      [0.09, 0.09, 0.13, 0, 1.62, 0.3, '#33373f'],
      [0.03, 0.03, 0.14, 0, 1.61, 0.43, '#6a6e72'],
    ],
  },
  // the rare one, a flying barn door seen from below: the white wedge tail and the fingered wingtips
  [AnimalId.HAVSORN]: {
    name: 'Havsörn',
    scale: 1.4,
    lift: 2.2,
    parts: [
      [0.3, 0.26, 0.8, 0, 0, 0, '#5b4636'],
      [0.2, 0.2, 0.24, 0, 0.04, 0.48, '#c9b99a'],
      [0.08, 0.1, 0.14, 0, 0, 0.64, '#d6b545'],
      [0.34, 0.05, 0.3, 0, 0, -0.52, '#ece8e0'], // the white wedge tail
      ...mirrored([0.9, 0.06, 0.62, 0.6, 0.04, 0.02, '#5b4636']),
      ...mirrored([0.5, 0.05, 0.5, 1.3, 0.06, 0, '#4a392c']),
      ...mirrored([0.18, 0.03, 0.08, 1.64, 0.07, 0.16, '#3a2e26']), // the fingers
      ...mirrored([0.18, 0.03, 0.08, 1.64, 0.07, 0.04, '#3a2e26']),
      ...mirrored([0.18, 0.03, 0.08, 1.64, 0.07, -0.08, '#3a2e26']),
      ...mirrored([0.08, 0.06, 0.1, 0.08, -0.15, -0.25, '#d6b545']), // feet tucked
    ],
  },
  // a bull, as the range's moose target is shaped (src/game/sim/shooting-range.ts) but alive, a step darker: pale
  // stockings, a bell under the throat, and lopsided palms, the left one smaller with a tine fewer
  [AnimalId.ALG]: {
    name: 'Älg',
    scale: 1,
    parts: [
      [0.75, 0.85, 1.9, 0, 1.45, -0.15, ALG_BODY],
      [0.7, 0.3, 0.7, 0, 1.95, 0.45, ALG_DARK], // the hump over the front legs
      [0.5, 0.55, 0.5, 0, 1.85, 0.95, ALG_DARK],
      [0.38, 0.4, 0.55, 0, 1.8, 1.38, ALG_BODY],
      [0.34, 0.34, 0.32, 0, 1.72, 1.75, ALG_DARK], // the overhanging nose
      [0.12, 0.28, 0.12, 0, 1.45, 1.25, ALG_DARK], // the bell under the throat
      ...mirrored([0.08, 0.18, 0.06, 0.2, 2.08, 1.2, ALG_BODY]),
      ...mirrored([0.35, 0.07, 0.08, 0.3, 2.12, 1.2, ANTLER]),
      [0.4, 0.06, 0.42, 0.62, 2.22, 1.15, ANTLER], // the right palm,
      [0.06, 0.14, 0.06, 0.82, 2.31, 1.3, ANTLER],
      [0.06, 0.14, 0.06, 0.82, 2.31, 1.12, ANTLER],
      [0.06, 0.14, 0.06, 0.78, 2.31, 0.96, ANTLER],
      [0.34, 0.06, 0.36, -0.59, 2.2, 1.17, ANTLER], // the left, smaller,
      [0.06, 0.12, 0.06, -0.76, 2.28, 1.28, ANTLER],
      [0.06, 0.12, 0.06, -0.76, 2.28, 1.08, ANTLER],
      ...mirrored([0.2, 0.5, 0.24, 0.24, 0.85, 0.5, ALG_BODY]),
      ...mirrored([0.2, 0.5, 0.24, 0.24, 0.85, -0.8, ALG_BODY]),
      ...mirrored([0.14, 0.62, 0.16, 0.24, 0.31, 0.5, ALG_LEG]), // pale stockings
      ...mirrored([0.14, 0.62, 0.16, 0.24, 0.31, -0.8, ALG_LEG]),
    ],
  },
};

export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[];

/** An animal's name, for the menu and the caption. */
export const animalName = (id: AnimalId) => ANIMALS[id].name;

/** One animal as one mesh, drawn bigger than life where it says so. */
export function draftAnimal(id: AnimalId): THREE.Group {
  const a = ANIMALS[id],
    g = new THREE.Group(),
    mesh = new THREE.Mesh(boxGeo(a.parts), paintMat);
  mesh.scale.setScalar(a.scale);
  mesh.position.y = a.lift ?? 0;
  g.add(mesh);
  return g;
}
