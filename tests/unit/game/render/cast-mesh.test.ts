import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import { allParts, castParts } from '#game/cast/body';
import { KIOSK_KEEPER_NIGHT, kioskKeeper } from '#game/cast/kiosk-keeper';
import { INK_FLAG } from '#game/render/ink-flag';
import { col } from '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as the look is checked in the game
let castMesh: typeof import('#game/render/cast-mesh').castMesh;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ castMesh } = await import('#game/render/cast-mesh'));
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

  it('wears the same grime every time it is built', () => {
    const a = castMesh(kioskKeeper()).geometry.attributes.color.array,
      b = castMesh(kioskKeeper()).geometry.attributes.color.array;
    expect(Array.from(a)).toEqual(Array.from(b));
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
