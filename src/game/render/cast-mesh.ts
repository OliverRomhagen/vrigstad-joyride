// A drafted person (#game/cast/body.ts) as one mesh, with wear and dirt painted into its vertex colours: the builder
// the game and the drafts' workbench share (#1520).
import * as THREE from 'three';
import { SKIN, SKIN_DARK } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { allParts, type CastPerson, castParts, type Grime, SKIN_DARK_SHADE, SKIN_SHADE } from '#game/cast/body';
import { col } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import { boxGeo, cached, paintMat } from './models';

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

function paintedCast(parts: BoxPart[], p: CastPerson) {
  const geo = boxGeo(parts);
  paintGrime(geo, p.grime, p.id.length);
  return geo;
}
