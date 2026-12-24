import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { allParts, castParts } from '#game/cast/body';
import { KIOSK_KEEPER_NIGHT, kioskKeeper } from '#game/cast/kiosk-keeper';
import { PLAT_PELLE, PLAT_PELLE_WALKING } from '#game/cast/plat-pelle';
import { INK_FLAG } from '#game/render/ink-flag';
import { col } from '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as the look is checked in the game
let castMesh: typeof import('#game/render/cast-mesh').castMesh,
  castWalker: typeof import('#game/render/cast-mesh').castWalker,
  castPose: typeof import('#game/render/cast-mesh').castPose,
  paintGrime: typeof import('#game/render/cast-mesh').paintGrime,
  boxGeo: typeof import('#game/render/models').boxGeo,
  geoCache: typeof import('#game/render/models').geoCache;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ castMesh, castWalker, castPose, paintGrime } = await import('#game/render/cast-mesh'));
  ({ boxGeo, geoCache } = await import('#game/render/models'));
});

const VERTICES_PER_BOX = 36; // six faces of two triangles, not indexed

describe('a drafted person as a mesh', () => {
  it('is one inked mesh with every box in it, that casts a shadow', () => {
    const m = castMesh(KIOSK_KEEPER_NIGHT);
    expect(m.userData[INK_FLAG]).toBe(true);
    expect(m.castShadow).toBe(true);
    expect(m.geometry.attributes.position.count).toBe(
      allParts(castParts(KIOSK_KEEPER_NIGHT)).length * VERTICES_PER_BOX,
    );
  });

  it('is built once per look and shared', () => {
    expect(castMesh(kioskKeeper()).geometry).toBe(castMesh(kioskKeeper()).geometry);
    // one id, two looks: the armed keeper has a body of her own
    expect(castMesh(kioskKeeper(true)).geometry).not.toBe(castMesh(kioskKeeper()).geometry);
    expect(castMesh(KIOSK_KEEPER_NIGHT).geometry).not.toBe(castMesh(kioskKeeper()).geometry);
  });

  it('casts no shadow when asked not to, for a crowd', () => {
    expect(castMesh(kioskKeeper(), { castShadow: false }).castShadow).toBe(false);
  });

  it('wears the same grime every time it is built, and keeps that', () => {
    // painted by hand as well: castMesh hands back its cached geometry every time
    const keeper = kioskKeeper(),
      painted = () => {
        const geo = boxGeo(allParts(castParts(keeper)));
        paintGrime(geo, keeper.grime, keeper.id.length);
        return geo.attributes.color.array;
      },
      a = painted();
    expect(Array.from(painted())).toEqual(Array.from(a));
    expect(Array.from(castMesh(keeper).geometry.attributes.color.array)).toEqual(Array.from(a));
  });

  it('leaves the skin clean and shades the cloth', () => {
    const colours = castMesh(kioskKeeper()).geometry.attributes.color,
      skin = col(SKIN),
      c = new THREE.Color(),
      shades = new Set<string>();
    let cleanSkin = 0;
    for (let i = 0; i < colours.count; i++) {
      c.fromBufferAttribute(colours, i);
      if (Math.abs(c.r - skin.r) + Math.abs(c.g - skin.g) + Math.abs(c.b - skin.b) < 1e-6) cleanSkin++; // stored as float32
      shades.add(c.getHexString());
    }
    expect(cleanSkin).toBeGreaterThan(0);
    // the light from above gives each flat colour a top, a side and an underside: far more shades than colours
    expect(shades.size).toBeGreaterThan(new Set(allParts(castParts(kioskKeeper())).map(p => p[6])).size * 2);
  });
});

// every vertex of `meshes` where it stands in the person, with its colour, rounded and sorted: a look, whatever the order
function vertices(...meshes: THREE.Mesh[]) {
  const v = new THREE.Vector3(),
    c = new THREE.Color(),
    out: string[] = [];
  for (const m of meshes) {
    m.updateMatrix();
    const { position, color } = m.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m.matrix);
      c.fromBufferAttribute(color, i);
      out.push([v.x, v.y, v.z, c.r, c.g, c.b].map(n => (Math.round(n * 1e4) / 1e4 + 0).toFixed(4)).join(' ')); // + 0: −0 as 0
    }
  }
  return out.sort();
}

describe('a drafted person whose legs swing', () => {
  it('looks, standing, exactly as the one mesh does, grime and all', () => {
    const w = castWalker(PLAT_PELLE);
    expect(vertices(w.body, ...w.legs)).toEqual(vertices(castMesh(PLAT_PELLE)));
  });

  it('turns each leg about its hip', () => {
    const { legs } = castWalker(PLAT_PELLE),
      { hipY, legX } = PLAT_PELLE.body;
    expect(legs.map(l => l.position.toArray())).toEqual([
      [-legX, hipY, 0],
      [legX, hipY, 0],
    ]);
    for (const l of legs) {
      l.geometry.computeBoundingBox();
      expect(l.geometry.boundingBox!.max.y).toBeCloseTo(0, 2); // hangs from the pivot
      expect(Math.abs((l.geometry.boundingBox!.min.x + l.geometry.boundingBox!.max.x) / 2)).toBeLessThan(0.02);
    }
  });

  it('carries a part of one leg on that leg alone: the knee patch on Plåt-Pelle’s left', () => {
    const [right, left] = castWalker(PLAT_PELLE).legs;
    expect(left.geometry.attributes.position.count).toBe(right.geometry.attributes.position.count + VERTICES_PER_BOX);
  });

  it('puts Plåt-Pelle’s knee patch where it was before it moved onto his leg', () => {
    // the patch as his body carried it (#1861), in the body's own space: over the left knee
    const before = boxGeo([[0.13, 0.13, 0.02, 0.13, 0.38, 0.115, '#d2692f']]).attributes.position,
      left = castWalker(PLAT_PELLE).legs[1],
      now = new Set(vertices(left).map(v => v.split(' ').slice(0, 3).join(' '))),
      v = new THREE.Vector3();
    for (let i = 0; i < before.count; i++) {
      v.fromBufferAttribute(before, i);
      expect(now).toContain([v.x, v.y, v.z].map(n => (Math.round(n * 1e4) / 1e4 + 0).toFixed(4)).join(' '));
    }
  });

  it('draws nothing for a leg with no boxes, and still swings the other', () => {
    const bare = { ...PLAT_PELLE.body, leg: [], leftLeg: undefined, rightLeg: [PLAT_PELLE.body.leg[0]] },
      [right, left] = castWalker({ ...PLAT_PELLE, id: 'one-legged', body: bare }).legs;
    expect(left.geometry.attributes.position.count).toBe(0);
    expect(right.geometry.attributes.position.count).toBe(VERTICES_PER_BOX);
    // drawn by no camera, so it costs no draw call, but still visible, which a rig sets
    expect(left.layers.mask).toBe(0);
    expect(left.visible).toBe(true);
    expect(right.layers.test(new THREE.Layers())).toBe(true);
  });

  it('keeps each box on its own leg, where its legs meet at x = 0 or one reaches past the middle', () => {
    const together = { ...PLAT_PELLE, id: 'legs-together', body: { ...PLAT_PELLE.body, legX: 0 } },
      [right, left] = castWalker(together).legs;
    expect(right.geometry.attributes.position.count).toBeGreaterThan(0);
    expect(left.geometry.attributes.position.count).toBe(right.geometry.attributes.position.count + VERTICES_PER_BOX);
    // a box on the right leg, 30 cm towards the middle: past x = 0, and still on the right leg
    const inward: BoxPart = [0.05, 0.05, 0.05, 0.3, -0.3, 0, '#888888'],
      crossing = { ...PLAT_PELLE, id: 'leg-crossing', body: { ...PLAT_PELLE.body, rightLeg: [inward] } },
      [r, l] = castWalker(crossing).legs,
      [plainR, plainL] = castWalker(PLAT_PELLE).legs;
    expect(r.geometry.attributes.position.count).toBe(plainR.geometry.attributes.position.count + VERTICES_PER_BOX);
    expect(l.geometry.attributes.position.count).toBe(plainL.geometry.attributes.position.count);
  });

  it('tells apart two people whose boxes differ only in which leg they are on', () => {
    // no shared leg boxes and legs meeting at x = 0: listed flat, [a, b] + [c] and [a] + [b, c] are the same boxes
    const box = (y: number): BoxPart => [0.1, 0.1, 0.1, 0, y, 0, '#888888'],
      [a, b, c] = [box(-0.2), box(-0.4), box(-0.6)],
      bare = { ...PLAT_PELLE.body, legX: 0, leg: [] },
      twoOnRight = { ...PLAT_PELLE, id: 'split-right', body: { ...bare, rightLeg: [a, b], leftLeg: [c] } },
      twoOnLeft = { ...PLAT_PELLE, id: 'split-lefts', body: { ...bare, rightLeg: [a], leftLeg: [b, c] } },
      first = castWalker(twoOnRight).legs,
      second = castWalker(twoOnLeft).legs;
    expect(first[0].geometry.attributes.position.count).toBe(2 * second[0].geometry.attributes.position.count);
    expect(second[1].geometry.attributes.position.count).toBe(2 * first[1].geometry.attributes.position.count);
  });

  it('is built once per look and shared, inked and shadowed as castMesh is', () => {
    const a = castWalker(PLAT_PELLE),
      b = castWalker(PLAT_PELLE);
    expect(a.body.geometry).toBe(b.body.geometry);
    expect(a.legs[1].geometry).toBe(b.legs[1].geometry);
    for (const m of [a.body, ...a.legs]) {
      expect(m.userData[INK_FLAG]).toBe(true);
      expect(m.castShadow).toBe(true);
    }
  });

  it('has no arms of its own where they are part of the body: Plåt-Pelle’s, crossed', () => {
    expect(castWalker(PLAT_PELLE).arms).toBeNull();
  });

  it('swings free arms from the shoulders, and still looks, standing, as the one mesh does', () => {
    const w = castWalker(PLAT_PELLE_WALKING),
      arms = w.arms!,
      { shoulderY, x } = PLAT_PELLE_WALKING.body.arms!;
    expect(arms.map(a => a.position.toArray())).toEqual([
      [-x, shoulderY, 0],
      [x, shoulderY, 0],
    ]);
    for (const a of arms) {
      a.geometry.computeBoundingBox();
      expect(a.geometry.boundingBox!.max.y).toBeCloseTo(0.02, 2); // hangs from the pivot, the shoulder's top just above it
    }
    expect(vertices(w.body, ...w.legs, ...arms)).toEqual(vertices(castMesh(PLAT_PELLE_WALKING)));
  });

  it('builds a pose, the body and free arms, with no legs, sharing the walker’s geometry', () => {
    const pose = castPose(PLAT_PELLE_WALKING),
      w = castWalker(PLAT_PELLE_WALKING);
    expect(pose.body.geometry).toBe(w.body.geometry);
    expect(pose.arms!.map(a => a.geometry)).toEqual(w.arms!.map(a => a.geometry));
    expect(pose.arms!.map(a => a.position.toArray())).toEqual(w.arms!.map(a => a.position.toArray()));
    expect(pose.body.parent).toBeNull();
    expect(castPose(PLAT_PELLE).arms).toBeNull();
  });

  it('caches no legs for a pose, and shares its body with a walker of the same person built after it', () => {
    const person = { ...PLAT_PELLE_WALKING, id: 'a pose built before its walker, grime and all' },
      before = Object.keys(geoCache).length,
      pose = castPose(person);
    expect(Object.keys(geoCache).length - before).toBe(3); // the body and two arms
    const w = castWalker(person);
    expect(Object.keys(geoCache).length - before).toBe(5); // and now the legs
    expect(w.body.geometry).toBe(pose.body.geometry);
    expect(w.arms!.map(a => a.geometry)).toEqual(pose.arms!.map(a => a.geometry));
    expect(vertices(w.body, ...w.legs, ...w.arms!)).toEqual(vertices(castMesh(person)));
  });
});
