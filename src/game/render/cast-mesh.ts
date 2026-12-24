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

/** A drafted person's body, face and all, with their free arms apart: one pose of someone who takes several, such as
 * Plåt-Pelle walking or throwing plåt, whose legs a walker of their standing pose already draws. */
export interface CastPose {
  body: THREE.Mesh;
  /** the −x arm (the person's right) and the +x one (their left), each with its pivot at the shoulder, where it is placed;
   * null where the arms are part of the body */
  arms: [THREE.Mesh, THREE.Mesh] | null;
}

/** A drafted person whose legs swing: a pose, and each leg turned about its hip on x, all under one root. */
export interface CastWalker extends CastPose {
  root: THREE.Group;
  /** the −x leg (the person's right) and the +x one (their left), each with its pivot at the hip */
  legs: [THREE.Mesh, THREE.Mesh];
}

/** A limb's boxes and its pivot: the hip or the shoulder. */
interface Limb {
  boxes: BoxPart[];
  x: number;
  y: number;
}

type LimbGeometry = Limb & { geo: THREE.BufferGeometry };

/** Person `p`'s body, their legs (with `withLegs`) and any free arms, as cached geometries, each limb's pivot at its hip
 * or shoulder: painted together, so drawn apart they look as castMesh's one mesh does. The legs are built for a pose
 * too, as the grime is painted across the whole person, but are then thrown away, not cached: no pose draws them. */
function limbedGeometries(
  p: CastPerson,
  withLegs: boolean,
): { body: THREE.BufferGeometry; legs: LimbGeometry[]; arms: LimbGeometry[] } {
  const parts = castParts(p),
    { hipY, legX, arms } = p.body,
    limbs: Limb[] = [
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
    keys = [`${key}:body`, ...limbs.map((_, i) => `${key}:${i}`)],
    drawn = (_: string, i: number) => withLegs || (i !== 1 && i !== 2), // the body and the arms, and the legs if wanted
    wanted = keys.filter(drawn);
  if (wanted.some(k => !geoCache[k])) {
    const geos = [limbGeo([...parts.body, ...parts.face]), ...limbs.map(l => limbGeo(l.boxes))];
    paintGrimeTogether(
      geos.map(geo => ({ geo, at: { x: 0, y: 0, z: 0 } })),
      p.grime,
      p.id.length,
    );
    // each limb's pivot at its hip or shoulder, so turning it about x swings it
    limbs.forEach((l, i) => {
      geos[i + 1].translate(-l.x, -l.y, 0);
    });
    // only what is missing: one already cached may be drawn (a pose of this person built before their walker), and
    // the copy built now, the same, is freed
    keys.forEach((k, i) => {
      if (drawn(k, i) && !geoCache[k]) geoCache[k] = geos[i];
      else geos[i].dispose();
    });
  }
  const limbGeos = limbs.map((l, i) => ({ ...l, geo: geoCache[keys[i + 1]] }));
  return { body: geoCache[keys[0]], legs: withLegs ? limbGeos.slice(0, 2) : [], arms: limbGeos.slice(2) };
}

/** Boxes as one geometry, which with no boxes is empty but still has colours, so it paints and merges with the rest and
 * draws nothing (boxGeo leaves the colours out when there are no boxes to colour). */
function limbGeo(boxes: BoxPart[]) {
  const geo = boxGeo(boxes);
  if (!geo.attributes.color) geo.setAttribute('color', new THREE.Float32BufferAttribute([], 3));
  return geo;
}

function inkedMesh(geo: THREE.BufferGeometry, castShadow: boolean, at?: Limb) {
  const m = new THREE.Mesh(geo, paintMat);
  m.castShadow = castShadow;
  m.userData[INK_FLAG] = true;
  if (at) m.position.set(at.x, at.y, 0);
  // a limb with no boxes still moves and shows as one with boxes does, but on no layer, so no camera draws it: the
  // renderer would bind and issue a draw of zero vertices for it each frame. Not `visible`, which a rig sets (Plåt-Pelle's
  // arms show only while he walks)
  if (!geo.attributes.position.count) m.layers.disableAll();
  return m;
}

/** Person `p` as castMesh draws them, but with any free arms apart, to swing, and no legs: a pose whose legs a walker
 * draws (castWalker). One draw call, three with free arms. Standing, it looks with the walker's legs exactly as
 * castMesh's mesh does. The geometries are cached and shared as castMesh's are. */
export function castPose(p: CastPerson, { castShadow = true }: CastMeshOptions = {}): CastPose {
  return poseOf(limbedGeometries(p, false), castShadow);
}

function poseOf({ body, arms: armGeos }: ReturnType<typeof limbedGeometries>, castShadow: boolean): CastPose {
  const arms = armGeos.map(l => inkedMesh(l.geo, castShadow, l));
  return { body: inkedMesh(body, castShadow), arms: arms.length ? [arms[0], arms[1]] : null };
}

/** Person `p` as castMesh draws them, but with their limbs apart, so their legs, and free arms, can swing as they walk:
 * three draw calls where castMesh has one, five with free arms, so for a named person, not a crowd. Standing, they look
 * exactly as castMesh's mesh does: the limbs are grimed with the body. The geometries are cached and shared as
 * castMesh's are. */
export function castWalker(p: CastPerson, { castShadow = true }: CastMeshOptions = {}): CastWalker {
  const geos = limbedGeometries(p, true),
    pose = poseOf(geos, castShadow),
    [right, left] = geos.legs.map(l => inkedMesh(l.geo, castShadow, l)),
    root = new THREE.Group();
  root.add(pose.body, right, left, ...(pose.arms ?? []));
  return { ...pose, root, legs: [right, left] };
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
