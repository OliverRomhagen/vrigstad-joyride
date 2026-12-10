import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { addBuildings } from '../../../../src/game/render/world-meshes';
import { BuildingKind, type WorldData } from '../../../../src/world/data';
import { Heightfield } from '../../../../src/world/heightfield';
import { makeRnd } from '../../../../src/world/random';
import { makeWorld, square } from '../../world/fixture';

// Node has no canvas: the textures get one that ignores what's drawn on it, and reads back as transparent.
vi.hoisted(() => {
  const ctx = new Proxy(
    {},
    {
      get: (_t, name) =>
        name === 'getImageData'
          ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
          : () => ({ addColorStop() {} }),
    },
  );
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});

type Building = WorldData['b'][number];
const house = (x: number): Building => ({ p: square(x, 0, 10), h: 5, k: BuildingKind.OTHER }); // 100 m2: a timber house
const big = (x: number): Building => ({ p: square(x, 0, 30), h: 8, k: BuildingKind.OTHER }); // 900 m2: plaster colours
const church = (x: number): Building => ({ p: square(x, 0, 10), h: 5, k: BuildingKind.CHURCH });
const hotel = (x: number): Building => ({ p: square(x, 0, 10), h: 3, k: BuildingKind.HOTEL });

/** The dice rolled while the houses are drawn, in order: `pick:<length of the list>` and `rnd`. */
function rolls(b: Building[], skip?: { x: number; z: number }[], addedKeys?: string[], seed = 1) {
  const log: string[] = [];
  const next = makeRnd(seed);
  const world = makeWorld({ b, bounds: [-500, -500, 500, 500], nx: 2, nz: 2, elev: [0, 0, 0, 0] });
  addBuildings(new THREE.Scene(), world, new Heightfield(world), {
    rnd: () => {
      log.push('rnd');
      return next();
    },
    pick: a => {
      log.push(`pick:${a.length}`);
      return a[0];
    },
    maxAnisotropy: 1,
    skip,
    addedKeys,
  });
  return log;
}

describe('the house colour rolls', () => {
  // the houses' list has 8 colours and the big buildings' 4
  it('pick then rnd for each house, nothing for the church and the hotel, and a skipped house still rolls', () => {
    const b = [house(0), church(20), big(40), hotel(80), house(100), house(140)];
    const skip = [{ x: 105, z: 5 }]; // the fifth
    expect(rolls(b, skip)).toEqual(['pick:8', 'rnd', 'pick:4', 'rnd', 'pick:8', 'rnd', 'pick:8', 'rnd']);
  });

  it('an added house rolls nothing, so the dice after it fall as they did without it', () => {
    const base = [house(0), big(40), house(100)];
    const added = { ...house(200), colour: undefined };
    expect(rolls([...base, added], undefined, ['200,5'])).toEqual(rolls(base));
  });

  it('an added house gets its colours from its key', () => {
    const wallsOf = (key: string) => {
      const world = makeWorld({ b: [house(200)], bounds: [-500, -500, 500, 500], nx: 2, nz: 2, elev: [0, 0, 0, 0] });
      const scene = new THREE.Scene();
      addBuildings(scene, world, new Heightfield(world), {
        rnd: () => 0.5,
        pick: a => a[0],
        maxAnisotropy: 1,
        addedKeys: [key],
      });
      const mesh = scene.children.find(o => (o as THREE.Mesh).isMesh) as THREE.Mesh;
      return Array.from(mesh.geometry.getAttribute('color').array.slice(0, 3));
    };
    expect(wallsOf('205,5')).toEqual(wallsOf('205,5'));
    const colours = new Set(['205,5', '1,1', '2,2', '3,3', '4,4', '5,5', '6,6'].map(k => wallsOf(k).join()));
    expect(colours.size).toBeGreaterThan(1);
  });
});
