// Skroten's pair, Plåt-Pelle and his yard dog Bulten, as the game draws them today beside a draft of each, from the
// art-director agent's review. Pelle is built by the cast's builder, as the game will draw him
// (src/game/cast/plat-pelle.ts), and Bulten loses the goat (shorter legs, a bigger head and nose, no chin beard), shows his red collar and wears a nut
// as his tag ("bulten" is the bolt). Red is their household colour, on his cap and its collar and nobody else, and the
// owner's beard is the grey of his dog's. Bulten isn't a person, so his boxes stay here, painted with the cast's grime.
// Nothing here is in the game yet.
// Facing +z, feet at y = 0, metres, as every draft here; the game's own face −z, so they're turned.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BoxPart } from '../../../src/game/box-part';
import { mirrored, refined } from '../../../src/game/cast/body';
import { GREY_BEARD, PELLE_RED, PLAT_PELLE } from '../../../src/game/cast/plat-pelle';
import { castMesh, paintGrime } from '../../../src/game/render/cast-mesh';
import { boxGeo, paintMat } from '../../../src/game/render/models';
import { platPelle } from '../../../src/game/render/skroten';
import { DOG_TAIL_AT, dogParts, dogTailParts } from '../../../src/game/yard-dog';

export const SkrotenId = {
  PELLE_NOW: 'pelle-now',
  PELLE: 'pelle',
  BULTEN_NOW: 'bulten-now',
  BULTEN: 'bulten',
} as const;
type SkrotenId = (typeof SkrotenId)[keyof typeof SkrotenId];

const BRASS = '#a8843f';
// a yard dog's dirt: mud up his legs to the belly, and a coat that wanders more than a person's clothes
const BULTEN_GRIME = { mudM: 0.3, mud: 0.5, wear: 0.2 };

/** The draft Bulten, nose to −z as dogParts: legs 6 cm shorter, so everything above them is 6 cm lower. */
function bultenParts(): BoxPart[] {
  const coat = '#6f6b65',
    dark = '#45423e',
    rust = '#7b6650';
  return [
    [0.26, 0.24, 0.6, 0, 0.36, 0, coat], // body
    [0.27, 0.05, 0.42, 0, 0.495, 0.03, dark], // a darker back
    [0.1, 0.05, 0.08, -0.05, 0.535, -0.16, dark], // ragged tufts, at uneven heights
    [0.08, 0.06, 0.07, 0.06, 0.54, -0.02, coat],
    [0.11, 0.045, 0.09, -0.03, 0.53, 0.13, dark],
    [0.07, 0.05, 0.06, 0.04, 0.525, 0.25, coat],
    [0.03, 0.08, 0.14, -0.14, 0.27, -0.05, coat], // the shaggy belly fringe
    [0.03, 0.07, 0.12, 0.14, 0.26, 0.1, coat],
    [0.03, 0.06, 0.1, -0.14, 0.28, 0.2, dark],
    [0.2, 0.17, 0.06, 0, 0.32, -0.31, GREY_BEARD], // shaggy chest
    [0.12, 0.08, 0.05, 0.02, 0.23, -0.3, GREY_BEARD],
    ...mirrored([0.08, 0.26, 0.08, 0.085, 0.13, -0.22, coat]), // front legs, 0.26 m, not 0.32
    ...mirrored([0.09, 0.26, 0.09, 0.085, 0.13, 0.22, coat]), // hind legs
    [0.1, 0.1, 0.1, -0.085, 0.09, -0.22, rust], // the dirty leg furnishings, as before
    [0.1, 0.12, 0.1, 0.085, 0.08, -0.22, rust],
    [0.11, 0.09, 0.11, -0.085, 0.1, 0.22, rust],
    [0.11, 0.11, 0.11, 0.085, 0.09, 0.22, rust],
    ...mirrored([0.1, 0.03, 0.11, 0.085, 0.015, -0.24, GREY_BEARD]), // big front paws
    [0.27, 0.07, 0.14, 0, 0.47, -0.29, PELLE_RED], // the collar, wider than his head and below his jaw: seen all round
    [0.07, 0.06, 0.02, 0, 0.455, -0.37, BRASS], // a brass nut for a tag,
    [0.025, 0.025, 0.005, 0, 0.455, -0.382, '#2e2e2e'], // its hole
    [0.25, 0.23, 0.22, 0, 0.6, -0.4, coat], // head, bigger
    [0.08, 0.06, 0.06, 0.03, 0.735, -0.37, dark], // a scruffy tuft on top
    [0.16, 0.1, 0.12, 0, 0.55, -0.56, coat], // muzzle, shorter and wider
    [0.19, 0.07, 0.09, 0, 0.5, -0.56, GREY_BEARD], // whiskers out to the sides, wider than long: no goat's beard
    [0.07, 0.05, 0.04, 0, 0.585, -0.635, '#141414'], // a big black nose, the clearest "dog"
    ...mirrored([0.03, 0.03, 0.01, 0.06, 0.64, -0.515, '#141414']), // eyes
    [0.08, 0.04, 0.04, -0.065, 0.675, -0.515, GREY_BEARD], // bushy brows
    [0.08, 0.04, 0.04, 0.07, 0.68, -0.515, GREY_BEARD],
    [0.04, 0.15, 0.08, -0.14, 0.58, -0.38, dark], // the left ear flopped, the right half up and folded over
    [0.07, 0.07, 0.03, 0.09, 0.745, -0.36, dark],
    [0.07, 0.03, 0.06, 0.11, 0.775, -0.39, dark],
  ];
}

const TAIL_UP_RAD = 0.5; // held up calm, as render/yard-dog-mesh.ts draws him

// a dog with his tail up on its pivot, which the game turns to wag; `finished` refines and grimes him as the cast's
// builder does a person. He is grimed whole, his tail where it sits, so the mud line and side shade go by the dog's
// heights, not the tail's own, and the colours are then copied back to the body and the tail.
function dog(parts: BoxPart[], tailY: number, finished = false): THREE.Group {
  const shape = (p: BoxPart[]) => boxGeo(finished ? p.map(refined) : p),
    bodyGeo = shape(parts),
    tailGeo = shape(dogTailParts()),
    tailPose = new THREE.Matrix4().compose(
      new THREE.Vector3(0, tailY, DOG_TAIL_AT.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(-TAIL_UP_RAD, 0, 0)),
      new THREE.Vector3(1, 1, 1),
    );
  if (finished) {
    const whole = mergeGeometries([bodyGeo, tailGeo.clone().applyMatrix4(tailPose)]),
      painted = whole.attributes.color.array,
      split = bodyGeo.attributes.color.array.length;
    paintGrime(whole, BULTEN_GRIME, SkrotenId.BULTEN.length); // the seed as castMesh picks it, by the id's length
    bodyGeo.attributes.color.array.set(painted.subarray(0, split));
    tailGeo.attributes.color.array.set(painted.subarray(split));
    whole.dispose();
  }
  const body = new THREE.Mesh(bodyGeo, paintMat),
    tail = new THREE.Mesh(tailGeo, paintMat);
  tail.position.set(0, tailY, DOG_TAIL_AT.z);
  tail.rotation.x = -TAIL_UP_RAD;
  body.add(tail);
  return facingCamera(body);
}

// the game's models face −z; the drafts face +z
function facingCamera(model: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  model.rotation.y = Math.PI;
  g.add(model);
  return g;
}

const MODELS: Record<SkrotenId, { name: string; build: () => THREE.Group }> = {
  [SkrotenId.PELLE_NOW]: { name: 'Plåt-Pelle today', build: () => facingCamera(platPelle()) },
  [SkrotenId.PELLE]: {
    name: 'Plåt-Pelle · draft',
    build: () => {
      const g = new THREE.Group();
      g.add(castMesh(PLAT_PELLE)); // the builder's people already face +z
      return g;
    },
  },
  [SkrotenId.BULTEN_NOW]: { name: 'Bulten today', build: () => dog(dogParts(), DOG_TAIL_AT.y) },
  [SkrotenId.BULTEN]: { name: 'Bulten · draft', build: () => dog(bultenParts(), DOG_TAIL_AT.y - 0.06, true) },
};

export const SKROTEN_IDS = Object.keys(MODELS) as SkrotenId[];

/** A model's name, for the menu and the caption. */
export const skrotenName = (id: SkrotenId) => MODELS[id].name;

/** One of Skroten's pair, today's or the draft, facing +z. */
export const draftSkroten = (id: SkrotenId): THREE.Group => MODELS[id].build();
