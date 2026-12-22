// A drafted person (#game/cast/body.ts) as one mesh, with wear and dirt painted into its vertex colours: the builder
// the game and the drafts' workbench share (#1520).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKIN, SKIN_DARK } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { allParts, type CastPerson, castParts, type Grime, SKIN_DARK_SHADE, SKIN_SHADE } from '#game/cast/body';
import { col } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import { boxGeo, cached, geoCache, paintMat } from './models';

// ---------- grime, painted into the vertex colours ----------
// Wear and dirt, painted once when a person is built, as the weapon drafts' workshop does (#868): no texture, no
// shader of our own, so it draws the same in WebGL and WebGPU and costs nothing per frame. Mud rises from the ground to
// `mudM` (boots, trouser hems); every face is a shade lighter or darker than its neighbours, so a flat colour reads as
// worn cloth; skin is left clean, or a face would look ill.

// Light from above, painted in as the houses get it, from the technical-artist agent's review: tops a touch lighter,
// faces looking down in shade and tinted towards the sky-and-ground light's ground colour (stage.ts), sides darker
// towards the feet. Not the sun's direction, which moves with the day. Chance only varies a face's shade a little now.
const TOP_LIGHT = 1.05,
  UNDER_SHADE = 0.75,
  FEET_SHADE = 0.85,
  GROUND_TINT = 0.08;
const GROUND = col('#9aa58a');
const MUD = col('#4a3a28');
// skin and the noses' shade stay clean: wear on a face would look ill
const SKINS_LINEAR = [SKIN, SKIN_DARK, SKIN_SHADE, SKIN_DARK_SHADE].map(s => col(s));

/** Paints `how`'s wear and dirt into `geo`'s vertex colours (a merged box geometry, linear colours). `seed` picks the
 * wear's pattern. */
export function paintGrime(geo: THREE.BufferGeometry, how: Grime, seed: number) {
  const pos = geo.attributes.position,
    colour = geo.attributes.color,
    normal = geo.attributes.normal,
    c = new THREE.Color();
  let top = 0;
  for (let i = 0; i < pos.count; i++) top = Math.max(top, pos.getY(i));
  // a non-indexed box face is two triangles: six vertices that share their wear
  for (let face = 0; face < pos.count; face += 6) {
    let cx = 0,
      cy = 0,
      cz = 0;
    for (let i = face; i < face + 6; i++) {
      cx += pos.getX(i);
      cy += pos.getY(i);
      cz += pos.getZ(i);
    }
    const n = Math.sin(cx * 91.7 + cy * 47.3 + cz * 13.1 + seed) * 43758.5453,
      wear = 1 + (n - Math.floor(n) - 0.5) * how.wear;
    for (let i = face; i < face + 6; i++) {
      // the light by each triangle's own normal: a bevelled part's hull puts a top and a side in one group of six
      const ny = normal ? normal.getY(i - ((i - face) % 3)) : 0,
        light =
          ny > 0.5 ? TOP_LIGHT : ny < -0.5 ? UNDER_SHADE : FEET_SHADE + (1 - FEET_SHADE) * Math.min(1, cy / 6 / top);
      c.fromBufferAttribute(colour, i);
      if (SKINS_LINEAR.some(s => Math.abs(c.r - s.r) + Math.abs(c.g - s.g) + Math.abs(c.b - s.b) < 0.01)) continue;
      c.multiplyScalar(light * wear);
      if (ny < -0.5) c.lerp(GROUND, GROUND_TINT);
      const y = pos.getY(i);
      // a box's bottom can sit a hair below 0 m, so the share is clamped rather than divided by a mudM of 0
      if (how.mud > 0 && y < how.mudM) c.lerp(MUD, how.mud * Math.min(1, 1 - y / how.mudM));
      colour.setXYZ(i, c.r, c.g, c.b);
    }
  }
  colour.needsUpdate = true;
}

/** A geometry painted with others as one (`paintGrimeTogether`), and where it sits in the whole (m). */
export interface GrimedPart {
  geo: THREE.BufferGeometry;
  at: { x: number; y: number; z: number };
}

/** Paints `how`'s grime across `parts` as if they were one geometry, each where it sits in the whole: a part drawn apart
 * (a dog's tail, a leg that swings) then gets the whole body's mud line and shade, not its own, and looks as it would
 * merged in. */
export function paintGrimeTogether(parts: GrimedPart[], how: Grime, seed: number) {
  const whole = mergeGeometries(parts.map(({ geo, at }) => geo.clone().translate(at.x, at.y, at.z))),
    painted = whole.attributes.color.array;
  paintGrime(whole, how, seed);
  let from = 0;
  for (const { geo } of parts) {
    const colours = geo.attributes.color.array;
    colours.set(painted.subarray(from, from + colours.length));
    from += colours.length;
  }
  whole.dispose();
}

/** How a drafted person's mesh is drawn. */
export interface CastMeshOptions {
  /** Whether it casts a shadow, a draw call each in the shadow pass: on for a named person, off for a crowd. */
  castShadow?: boolean;
}

/** Person `p` as one inked mesh, its feet at its origin and its face along +z. The geometry is built once per look and
 * shared, in models.ts's geoCache, as the cars' and the cats' are: the cache owns it, so the game never disposes it,
 * nor the shared `paintMat` (the drafts' workbench does when it swaps models, which only uploads it again on the next
 * draw). It is keyed by the boxes and the grime that are built, not by the id, since one id can have several looks (the
 * kiosk keeper, armed or not); an identical person is an identical geometry, as the grime's pattern is seeded by the
 * id's length (see `CastPerson.id`). Nothing empties the cache, so looks come from a fixed set: a crowd that rolls each
 * person's sizes or colours would keep a geometry per person. */
export function castMesh(p: CastPerson, { castShadow = true }: CastMeshOptions = {}): THREE.Mesh {
  const parts = allParts(castParts(p)),
    key = `cast:${JSON.stringify([parts, p.grime, p.id.length])}`;
  const m = new THREE.Mesh(
    cached(key, () => paintedCast(parts, p)),
    paintMat,
  );
  m.castShadow = castShadow;
  m.userData[INK_FLAG] = true;
  return m;
}

/** A drafted person whose legs swing: the body, face and all, and each leg turned about its hip on x; and their arms
 * about their shoulders, where they hang free. */
export interface CastWalker {
  root: THREE.Group;
  body: THREE.Mesh;
  /** the −x leg (the person's right) and the +x one (their left), each with its pivot at the hip */
  legs: [THREE.Mesh, THREE.Mesh];
  /** the arms the same way, each with its pivot at the shoulder; null where the arms are part of the body */
  arms: [THREE.Mesh, THREE.Mesh] | null;
}

/** Person `p` as castMesh draws them, but with their limbs apart, so their legs, and free arms, can swing as they walk:
 * three draw calls where castMesh has one, five with free arms, so for a named person, not a crowd. Standing, they look
 * exactly as castMesh's mesh does: the limbs are grimed with the body. The geometries are cached and shared as
 * castMesh's are. */
export function castWalker(p: CastPerson, { castShadow = true }: CastMeshOptions = {}): CastWalker {
  const parts = castParts(p),
    { hipY, legX, arms } = p.body,
    // each limb's boxes, and its pivot: the hips, then the shoulders
    limbs = [
      { boxes: parts.legSides[0], x: -legX, y: hipY },
      { boxes: parts.legSides[1], x: legX, y: hipY },
      ...(arms
        ? [
            { boxes: parts.armSides[0], x: -arms.x, y: arms.shoulderY },
            { boxes: parts.armSides[1], x: arms.x, y: arms.shoulderY },
          ]
        : []),
    ],
    // keyed by limb, not by allParts: limbs that meet at x = 0 and share no boxes can split the same flat list two ways
    key = `cast-walker:${JSON.stringify([parts.body, parts.face, limbs.map(l => l.boxes), p.grime, p.id.length])}`,
    keys = [`${key}:body`, ...limbs.map((_, i) => `${key}:${i}`)];
  if (keys.some(k => !geoCache[k])) {
    const geos = [boxGeo([...parts.body, ...parts.face]), ...limbs.map(l => boxGeo(l.boxes))];
    paintGrimeTogether(
      geos.map(geo => ({ geo, at: { x: 0, y: 0, z: 0 } })),
      p.grime,
      p.id.length,
    );
    // each limb's pivot at its hip or shoulder, so turning it about x swings it
    limbs.forEach((l, i) => {
      geos[i + 1].translate(-l.x, -l.y, 0);
    });
    keys.forEach((k, i) => {
      geoCache[k] = geos[i];
    });
  }
  const root = new THREE.Group(),
    [body, ...meshes] = keys.map(k => {
      const m = new THREE.Mesh(geoCache[k], paintMat);
      m.castShadow = castShadow;
      m.userData[INK_FLAG] = true;
      root.add(m);
      return m;
    });
  limbs.forEach((l, i) => {
    meshes[i].position.set(l.x, l.y, 0);
  });
  return {
    root,
    body,
    legs: [meshes[0], meshes[1]],
    arms: arms ? [meshes[2], meshes[3]] : null,
  };
}

/** Swings a walker's legs `rad` about their hips, the right leg back (for a positive `rad`) as the left goes forward
 * by as much, and gives how far to lower them (m) so their feet stay on the ground: a swung leg reaches less far down. */
export function swingLegs(w: Pick<CastWalker, 'legs'>, rad: number): number {
  w.legs[0].rotation.x = rad;
  w.legs[1].rotation.x = -rad;
  return w.legs[0].position.y * (1 - Math.cos(rad));
}

function paintedCast(parts: BoxPart[], p: CastPerson) {
  const geo = boxGeo(parts);
  paintGrime(geo, p.grime, p.id.length);
  return geo;
}
