// The items you wear (docs/plans/powers.md, sim/items.ts), drawn on whatever body wears them: Raketen on the back,
// Dojorna on the feet, Armbandet on the left wrist (the right holds a gun). Each is a few boxes on the posed part it sits
// on, so it swings with that part, and each tier adds a part that names its move, never only a colour. Placed from the
// size of the part under it (its back, its sole, its wrist), so it fits the box person, Conny's pear and lillebror alike.
// Made once, at page start, before the first frame: the toon style bakes ink edges the first time it draws a mesh.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { Item, type Worn } from '#game/sim/items';
import { BONE } from './kaparen-body'; // the bone white of Kaparen's crew: their skulls, on his cape and on the bracelet
import { boxGeo, type Person, paintMat } from './models';
import { ELBOW_M } from './person-body';
import { NEON } from './sneaker-tracks';

/** Marks an item's mesh, so a copy of the player (player-copy.ts) keeps it where it drops a gun in a hand. */
export const WORN_FLAG = 'wornItem';

// Raggarna's rocket: a gas bottle with a raggarbil's tailpipe for a nozzle, in the cream their people and guns share
const CREAM = '#d6ccb0',
  SOOT = '#3a332b',
  BRASS = '#a8843a',
  CHROME = '#b9bcbf',
  BUMPER = '#c9ccce',
  STRAP = '#1b1b1b',
  FOX = '#b5562a', // the fox on Conny's back, which the bottle covers, carried on as a tail on its valve
  FOX_TIP = '#f2f0ea';
// EPA-gänget's sneakers: chunky, a neon sole, and the slow-vehicle triangle every EPA-traktor carries, on the heel
const SHOE = '#dedbd0',
  DIRT = '#9a958a',
  COLLAR = '#1d1f22',
  GLOW = '#9dff8a', // the top tier's sole, as bright as the afterimage it leaves
  SIGN = '#e0502a',
  SIGN_RIM = '#b8321e';
// Kaparen's crew's cuff: black leather and their skull
const CUFF = '#2b2c2e',
  EYES = '#1b1b1b',
  SHIMMER = '#dfe9ee'; // the shimmer's pale, in the skull's eyes at the top tier

/**
 * The rocket's boxes, from the middle of the body's back (z out behind it, y from the ground): the bottle, its valve and
 * pipe, a strap and the fox's tail; fins for the hover at tier 2, a bumper strip for the slam at 3.
 */
function rocket(tier: number): BoxPart[] {
  return [
    [0.22, 0.5, 0.22, 0, 1.15, 0.12, CREAM],
    [0.225, 0.08, 0.225, 0, 0.93, 0.12, SOOT], // soot at its foot
    [0.1, 0.07, 0.1, 0, 1.435, 0.12, BRASS],
    [0.1, 0.16, 0.1, 0, 0.82, 0.12, CHROME], // the tailpipe, pointing down
    [0.42, 0.05, 0.02, 0, 1.2, 0.005, STRAP],
    [0.07, 0.07, 0.26, 0, 1.44, 0.25, FOX], // tied to the valve, trailing behind
    [0.06, 0.06, 0.06, 0, 1.44, 0.4, FOX_TIP],
    ...(tier >= 2
      ? ([
          [0.03, 0.22, 0.14, 0.125, 1.0, 0.12, CREAM],
          [0.03, 0.22, 0.14, -0.125, 1.0, 0.12, CREAM],
        ] satisfies BoxPart[])
      : []),
    ...(tier >= 3 ? ([[0.28, 0.05, 0.26, 0, 0.95, 0.12, BUMPER]] satisfies BoxPart[]) : []),
  ];
}

/** A sneaker's boxes, from the sole under a leg (y up from it, -z forward): a collar for the wall run at tier 2, a sole
 * as bright as the afterimage at 3. */
function sneaker(tier: number): BoxPart[] {
  return [
    [0.26, 0.15, 0.37, 0, 0.075, -0.05, SHOE],
    [0.262, 0.05, 0.08, 0, 0.03, -0.2, DIRT], // a scuffed toe
    [0.265, 0.035, 0.375, 0, 0.0175, -0.05, tier >= 3 ? GLOW : NEON],
    [0.1, 0.09, 0.01, 0, 0.085, 0.14, SIGN], // the slow-vehicle triangle, where the chase camera sees heels
    [0.06, 0.05, 0.012, 0, 0.085, 0.143, SIGN_RIM],
    ...(tier >= 2 ? ([[0.24, 0.1, 0.25, 0, 0.2, 0, COLLAR]] satisfies BoxPart[]) : []),
  ];
}

/** The cuff's boxes, from the bottom of the left arm (y up, -x its outer side): narrow at tier 1, the crew's skull from
 * tier 2, and its eyes the shimmer's pale at 3. */
function cuff(tier: number): BoxPart[] {
  if (tier < 2) return [[0.19, 0.09, 0.21, 0, 0.13, 0, CUFF]];
  const out = -0.1, // the cuff's outer face, and a skull on it
    eyes = tier >= 3 ? SHIMMER : EYES;
  return [
    [0.19, 0.13, 0.21, 0, 0.13, 0, CUFF],
    [0.012, 0.06, 0.06, out, 0.145, 0, BONE],
    [0.012, 0.025, 0.04, out, 0.105, 0, BONE], // its jaw
    [0.014, 0.016, 0.016, out - 0.002, 0.15, -0.015, eyes],
    [0.014, 0.016, 0.016, out - 0.002, 0.15, 0.015, eyes],
  ];
}

const boundsOf = (mesh: THREE.Mesh) => {
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox as THREE.Box3;
};

// the bottle's height above the ground (m): the back is measured here, not at a hood or a mullet hanging lower or higher
const BACK_FROM_M = 0.8,
  BACK_TO_M = 1.45;
/** How far behind its middle a body's back is, at the bottle's height (m): the deepest corner of a box there. */
function backOf(body: THREE.Mesh) {
  const at = body.geometry.attributes.position;
  let back = 0;
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i);
    if (y >= BACK_FROM_M && y <= BACK_TO_M) back = Math.max(back, at.getZ(i));
  }
  return back || boundsOf(body).max.z;
}

/** The items a body wears, as meshes on its parts. */
export class WornItems {
  private readonly rocket: THREE.Mesh | null = null;
  private readonly sneakers: THREE.Mesh[] = [];
  private readonly cuff: THREE.Mesh | null = null;

  constructor(
    private readonly person: Person,
    worn: Readonly<Worn>,
    castsShadow: boolean,
  ) {
    const mesh = (boxes: BoxPart[], on: THREE.Object3D) => {
      const m = new THREE.Mesh(boxGeo(boxes), paintMat);
      m.userData[WORN_FLAG] = true;
      on.add(m);
      return m;
    };
    if (worn[Item.RAKETEN] > 0) {
      this.rocket = mesh(rocket(worn[Item.RAKETEN]), person.body);
      this.rocket.castShadow = castsShadow; // the small ones leave theirs to the blob
    }
    if (worn[Item.DOJORNA] > 0) {
      const geo = boxGeo(sneaker(worn[Item.DOJORNA]));
      for (const leg of person.legs) {
        const m = new THREE.Mesh(geo, paintMat);
        m.userData[WORN_FLAG] = true;
        leg.add(m);
        this.sneakers.push(m);
      }
    }
    // the left arm, or the body where the arms are merged into it, at its left shoulder's height
    if (worn[Item.ARMBANDET] > 0) this.cuff = mesh(cuff(worn[Item.ARMBANDET]), person.hands?.[0] ?? person.body);
    this.place();
  }

  /** Places each item on its part as the part is now: again after the look builder gives the body a new shape. */
  place() {
    const { person } = this;
    if (this.rocket) this.rocket.position.set(0, 0, backOf(person.body));
    for (const [i, m] of this.sneakers.entries()) m.position.set(0, boundsOf(person.legs[i]).min.y, 0);
    if (this.cuff) {
      const forearm = person.forearms?.[0];
      if (forearm)
        this.cuff.position.set(0, boundsOf(forearm).min.y - ELBOW_M, 0); // in the hand's frame, the arm's own
      else this.cuff.position.set(-0.33, 0.82, 0); // a body with merged arms: its left wrist, from the box person's
    }
  }
}
