// A playable character's own body (?character=conny, ?character=lillebror): boxes in colours of their own, on the box person's
// joints (BOX_PERSON in person-body.ts), so they walk, emote and ride the motocross bike as it does: the poses and the
// bike's riding pose (bike-rider.ts) are measured on those joints. Kaparen's (#1486) is built the same way by hand; one
// builder for every drafted body is #1537.
import * as THREE from 'three';
import { type BoxPart, turnedTaper, withTaper } from '#game/box-part';
import { INK_FLAG } from './ink-flag';
import { blob, blobParts, boxGeo, type Person, paintMat } from './models';
import { BOX_PERSON, BodyPartName, partOf } from './person-body';

/** A body's boxes, facing -z: the body from the ground, an arm from its shoulder and a leg from its hip, on the box
 * person's pivots. Both arms are the same boxes, and both legs. */
export interface OwnBody {
  body: BoxPart[];
  arm: BoxPart[];
  leg: BoxPart[];
}

const pivotOf = (name: BodyPartName) => partOf(BOX_PERSON, name).pivot;
// from the drafts' facing (+z) to the game's (-z), and from the ground to the part's pivot, which it swings about
const turned = (boxes: readonly BoxPart[], pivotY: number): BoxPart[] =>
  boxes.map(([sx, sy, sz, x, y, z, c, taper]) =>
    withTaper([sx, sy, sz, -x, y - pivotY, -z, c], taper && turnedTaper(taper)),
  );

/** A body drawn as the drafts are, facing +z with every box from the ground, turned and moved onto the pivots. */
export const fromDraft = (body: readonly BoxPart[], arm: readonly BoxPart[], leg: readonly BoxPart[]): OwnBody => ({
  body: turned(body, 0),
  arm: turned(arm, pivotOf(BodyPartName.LEFT_ARM)[1]),
  leg: turned(leg, pivotOf(BodyPartName.LEFT_LEG)[1]),
});

/** A body as the player's model: a body, and arms and legs that swing from the box person's pivots, as personParts gives
 * the box person. Built once, for the player only, so nothing here is cached. */
export function ownBodyParts(own: OwnBody, castsShadow: boolean): Person {
  const mesh = (geo: THREE.BufferGeometry, name: BodyPartName | null) => {
      const m = new THREE.Mesh(geo, paintMat);
      if (name) m.position.set(...pivotOf(name));
      m.castShadow = castsShadow;
      return m;
    },
    legGeo = boxGeo(own.leg),
    armGeo = boxGeo(own.arm);
  const g = new THREE.Group() as Person,
    body = mesh(boxGeo(own.body), null),
    legs = [BodyPartName.LEFT_LEG, BodyPartName.RIGHT_LEG].map(n => mesh(legGeo, n)),
    arms = [BodyPartName.LEFT_ARM, BodyPartName.RIGHT_ARM].map(n => mesh(armGeo, n));
  g.add(body, ...legs, ...arms);
  g.body = body;
  g.legs = legs;
  g.arms = arms;
  g.blob = blob(g, blobParts.personBlobM, blobParts.personBlobM);
  g.userData[INK_FLAG] = true; // inked in the toon style, as personParts' people are
  return g;
}
