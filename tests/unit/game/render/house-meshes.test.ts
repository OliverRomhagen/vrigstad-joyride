import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { HouseMeshes, type HouseMeshOptions } from '#game/render/house-meshes';
import { drawOutbuildingDoor } from '#game/render/outbuilding-door-mesh';
import { WINDOW_W_M } from '#world/building-doors';
import { WINDOW_TILE_M, windowRun } from '#world/buildings';
import { WORLD_CHUNK_M } from '#world/chunks';
import { BuildingKind, type WorldData } from '#world/data';
import { rotateFootprint } from '#world/edits';
import { Heightfield } from '#world/heightfield';
import { OUTBUILDING_FRAME_M, type OutbuildingDoor, OutbuildingDoorKind } from '#world/outbuilding-doors';
import { makeRnd } from '#world/random';
import { col } from '#world/three-legacy';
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
const house = (x: number): Building => ({ p: square(x, 0, 10), h: 5, k: BuildingKind.OTHER });

// The chunks are WORLD_CHUNK_M = 250 m wide, from the origin. A house's chunk is the one its middle is in:
// x 0-10 (middle 5) and x 100-110 (105) are in chunk 0,0; x 300-310 (305) in 1,0; x -300 to -290 (-295) in -2,0.
const CHUNK_M = 250;
const base = () => [house(0), house(100), house(300), house(-300)];
const NO_KEYS: string[] = [];

/** Houses drawn into a scene, with an rnd() and pick() that throw once `armed` is set: a redraw must not roll. */
function drawn(buildings: Building[], options: Partial<HouseMeshOptions> = {}) {
  const next = makeRnd(7);
  const guard = { armed: false };
  const world = makeWorld({ b: buildings, bounds: [-500, -500, 500, 500], nx: 2, nz: 2, elev: [0, 0, 0, 0] });
  const scene = new THREE.Scene();
  const meshes = new HouseMeshes(scene, buildings, NO_KEYS, new Heightfield(world), {
    rnd: () => {
      if (guard.armed) throw new Error('rnd() was called');
      return next();
    },
    pick: a => {
      if (guard.armed) throw new Error('pick() was called');
      return a[Math.floor(next() * a.length)];
    },
    maxAnisotropy: 1,
    baseCount: buildings.length,
    ...options,
  });
  return { scene, meshes, guard };
}

// every colour in the houses' shells, as the set of their vertices' red, green and blue
function shellColours(meshes: HouseMeshes) {
  const colours = new Set<string>();
  for (const objects of meshes.meshesByChunk.values())
    for (const o of objects) {
      const attribute = (o as THREE.Mesh).geometry.getAttribute('color');
      if (!attribute) continue;
      for (let i = 0; i < attribute.count; i++)
        colours.add([attribute.getX(i), attribute.getY(i), attribute.getZ(i)].map(v => v.toFixed(4)).join());
    }
  return colours;
}

// the bounds of the shell mesh (the one with vertex colours) of a chunk
function shellBounds(meshes: HouseMeshes, chunk: string) {
  const shell = meshes.meshesByChunk
    .get(chunk)!
    .find(o => (o as THREE.Mesh).geometry.getAttribute('color')) as THREE.Mesh;
  shell.geometry.computeBoundingBox();
  return shell.geometry.boundingBox!.getSize(new THREE.Vector3());
}

describe('HouseMeshes', () => {
  it('adds nothing where every house in a chunk is left out', () => {
    const warned = vi.spyOn(console, 'error').mockImplementation(() => {}),
      { scene } = drawn(base(), { skip: base().map(b => ({ x: b.p[0] + 1, z: b.p[1] + 1 })) });
    expect(scene.children).toHaveLength(0);
    expect(warned).not.toHaveBeenCalled();
    warned.mockRestore();
  });

  it('draws every chunk with a house in it once, each house in the chunk its middle is in', () => {
    expect(WORLD_CHUNK_M).toBe(CHUNK_M);
    const { meshes, scene } = drawn(base());
    expect([...meshes.meshesByChunk.keys()].sort()).toEqual(['-2,0', '0,0', '1,0']);
    expect(meshes.chunkByIndex).toEqual(['0,0', '0,0', '1,0', '-2,0']);
    expect(meshes.paintByIndex).toHaveLength(4);
    for (const objects of meshes.meshesByChunk.values()) for (const o of objects) expect(scene.children).toContain(o);
  });

  describe("an outbuilding's doors", () => {
    // a garage door in the middle of the wall that looks south, along z = 10
    const door: OutbuildingDoor = {
      ...{ kind: OutbuildingDoorKind.GARAGE, widthM: 2.4, heightM: 2.1 },
      ...{ x: 5, z: 10, ux: 1, uz: 0, nx: 0, nz: 1 },
    };
    const glass = col('#304d61')
      .toArray()
      .map(v => v.toFixed(4))
      .join();
    const garage = (options: Partial<HouseMeshOptions> = {}) =>
      drawn([house(0)], { outbuildingDoorsAt: () => [door], ...options }).meshes;
    // the stretches of the south wall with painted windows `y` m up, west to east: they are the mesh without vertex colours
    const painted = (meshes: HouseMeshes, y: number) => {
      const found: [number, number][] = [];
      for (const o of meshes.meshesByChunk.get('0,0')!) {
        const { position: p, color } = (o as THREE.Mesh).geometry.attributes;
        if (color) continue;
        for (let i = 0; i < p.count; i += 6) {
          const corners = [0, 1, 2, 3, 4, 5].map(k => i + k);
          if (corners.some(k => p.getZ(k) <= 10)) continue;
          const [xs, ys] = [corners.map(k => p.getX(k)), corners.map(k => p.getY(k))];
          if (Math.min(...ys) < y && Math.max(...ys) > y) found.push([Math.min(...xs), Math.max(...xs)]);
        }
      }
      return found.sort((p, q) => p[0] - q[0]);
    };
    it('are drawn in its shell, and take the ground-floor windows behind them away', () => {
      expect(shellColours(garage()).has(glass)).toBe(true);
      const behindDoor = (meshes: HouseMeshes) => painted(meshes, 1.5).filter(([x0, x1]) => x0 < door.x && x1 > door.x);
      expect(behindDoor(garage())).toHaveLength(0);
      expect(behindDoor(garage({ outbuildingDoorsAt: () => null }))).toHaveLength(1);
    });
    it('leave the windows beside them on a long wall (#2274)', () => {
      // a workshop 30 m along x: its south wall, along z = 10, has a loading door 7-11 m from its west corner
      const workshop: Building = { p: [0, 0, 30, 0, 30, 10, 0, 10], h: 5, k: BuildingKind.OTHER };
      const loading = { ...door, kind: OutbuildingDoorKind.LOADING, widthM: 4, x: 9 };
      const windows = (doors: OutbuildingDoor[] | null) =>
        painted(drawn([workshop], { outbuildingDoorsAt: () => doors }).meshes, 1.5);
      const [[start, end], ...rest] = windows(null);
      expect(rest).toHaveLength(0); // without a door, one run of windows along the wall
      const [west, east, ...more] = windows([loading]);
      expect(more).toHaveLength(0);
      expect(west[0]).toBeCloseTo(start, 6);
      expect(east[1]).toBeCloseTo(end, 6);
      expect(west[1]).toBeGreaterThan(4); // a window's tile is about 3 m, and only those the door overlaps are gone
      expect(west[1]).toBeLessThan(8);
      expect(east[0]).toBeGreaterThan(10);
      expect(east[0]).toBeLessThan(14);
    });
    it('take a window that nearly touches their frame too, and leave the one 20 cm from it (#2327)', () => {
      const workshop: Building = { p: [0, 0, 30, 0, 30, 10, 0, 10], h: 5, k: BuildingKind.OTHER },
        { start, tile } = windowRun(30, false)!,
        mid = start + 2.5 * tile, // the third window's middle
        edge = mid + (WINDOW_W_M * tile) / WINDOW_TILE_M / 2;
      const isDrawn = (gapM: number) => {
        const x = edge + gapM + OUTBUILDING_FRAME_M + 4 / 2,
          loading = { ...door, kind: OutbuildingDoorKind.LOADING, widthM: 4, x };
        return painted(drawn([workshop], { outbuildingDoorsAt: () => [loading] }).meshes, 1.5).some(
          ([x0, x1]) => x0 < mid && x1 > mid,
        );
      };
      expect(isDrawn(0.1)).toBe(false);
      expect(isDrawn(0.2)).toBe(true);
    });
    it('share one colour on a building with several loading doors', () => {
      const two = [2, 8].map(x => ({ ...door, kind: OutbuildingDoorKind.LOADING, x }));
      const hex = ['#7f8c7c', '#8b8f91'].map(h =>
        col(h)
          .toArray()
          .map(v => v.toFixed(4))
          .join(),
      );
      for (const x of [0, 20, 40, 60]) {
        const colours = shellColours(
          drawn([house(x)], { outbuildingDoorsAt: () => two.map(d => ({ ...d, x: d.x + x })) }).meshes,
        );
        expect(hex.filter(h => colours.has(h))).toHaveLength(1);
      }
    });
    it("don't give a loading door's width away by its colour, though one roll sets both", () => {
      const loading = { ...door, kind: OutbuildingDoorKind.LOADING },
        leafOf = (roll: number) => {
          const drawnIn = new Set<string>();
          drawOutbuildingDoor(
            (_x, _y, _z, c) => drawnIn.add(c.getHexString()),
            loading,
            col('#ffffff'),
            roll,
            () => 0,
          );
          return ['#7f8c7c', '#8b8f91'].findIndex(h => drawnIn.has(col(h).getHexString()));
        };
      for (const from of [0, 0.5]) // the narrow half, then the wide one
        expect(new Set([0.03, 0.11, 0.19, 0.27, 0.35, 0.43].map(r => leafOf(from + r)))).toEqual(new Set([0, 1]));
    });
    it('are left out of a safehouse, and of a building the game draws itself', () => {
      expect(shellColours(garage({ noDoorAt: [{ x: 5, z: 5 }] })).has(glass)).toBe(false);
      expect(shellColours(garage({ skip: [{ x: 5, z: 5 }] })).has(glass)).toBe(false);
    });
  });

  describe('moving a house across a chunk boundary', () => {
    // the second house moves 150 m east: its middle goes from 105 to 255, out of chunk 0,0 and into 1,0
    const moved = (b: Building[]) =>
      b.map((x, i) => (i === 1 ? { ...x, p: x.p.map((v, j) => (j % 2 ? v : v + 150)) } : x));

    it('redraws only the chunk it left and the chunk it entered, each with new objects', () => {
      const buildings = base();
      const { meshes, scene } = drawn(buildings);
      const before = new Map([...meshes.meshesByChunk].map(([k, v]) => [k, [...v]]));
      const sceneBefore = new Set(scene.children);

      expect(meshes.update(moved(buildings), NO_KEYS)).toEqual([1]);

      expect(meshes.chunkByIndex).toEqual(['0,0', '1,0', '1,0', '-2,0']);
      // the chunk nobody touched keeps its very objects, in the scene
      const untouched = meshes.meshesByChunk.get('-2,0')!;
      expect(untouched).toHaveLength(before.get('-2,0')!.length);
      untouched.forEach((o, i) => {
        expect(o).toBe(before.get('-2,0')![i]);
        expect(scene.children).toContain(o);
      });
      // the two that were touched have none of their old objects, and the old ones are out of the scene
      for (const key of ['0,0', '1,0']) {
        for (const o of meshes.meshesByChunk.get(key)!) {
          expect(before.get(key)).not.toContain(o);
          expect(sceneBefore.has(o)).toBe(false);
          expect(scene.children).toContain(o);
        }
        for (const o of before.get(key)!) expect(scene.children).not.toContain(o);
      }
      // so every object in the scene is either one of the untouched chunk's or new
      const kept = scene.children.filter(o => sceneBefore.has(o));
      expect(kept).toEqual(before.get('-2,0'));
    });

    it('keeps every house in its colours, and rolls nothing', () => {
      const buildings = base();
      const { meshes, guard } = drawn(buildings);
      const paint = structuredClone(meshes.paintByIndex);
      const colours = shellColours(meshes);
      guard.armed = true; // any rnd() or pick() from here throws

      expect(() => meshes.update(moved(buildings), NO_KEYS)).not.toThrow();

      expect(meshes.paintByIndex).toEqual(paint);
      expect(shellColours(meshes)).toEqual(colours);
    });

    it('leaves a house that is the same by value alone', () => {
      const buildings = base();
      const { meshes } = drawn(buildings);
      const before = [...meshes.meshesByChunk.values()].flat();
      expect(meshes.update(base(), NO_KEYS)).toEqual([]);
      expect([...meshes.meshesByChunk.values()].flat()).toEqual(before);
    });
  });

  it('draws a turned house on its new footprint', () => {
    const wide: Building = { p: [0, 0, 20, 0, 20, 10, 0, 10], h: 5, k: BuildingKind.OTHER };
    const { meshes } = drawn([wide]);
    const before = shellBounds(meshes, '0,0');
    // the walls and their trim are 20 m by 10 m, give or take the boards that stand out from them
    expect(before.x).toBeGreaterThanOrEqual(20);
    expect(before.x).toBeLessThan(21.5);
    expect(before.z).toBeGreaterThanOrEqual(10);
    expect(before.z).toBeLessThan(11.5);

    expect(meshes.update([{ ...wide, p: rotateFootprint(wide.p, 90) }], NO_KEYS)).toEqual([0]);

    const after = shellBounds(meshes, '0,0');
    expect(after.x).toBeGreaterThanOrEqual(10);
    expect(after.x).toBeLessThan(11.5);
    expect(after.z).toBeGreaterThanOrEqual(20);
    expect(after.z).toBeLessThan(21.5);
  });

  it('recolours a house by its building, not by a new roll', () => {
    const buildings = base();
    const { meshes, guard } = drawn(buildings);
    const roll = structuredClone(meshes.paintByIndex);
    guard.armed = true;
    expect(
      meshes.update(
        buildings.map((b, i) => (i === 3 ? { ...b, colour: '#123456' } : b)),
        NO_KEYS,
      ),
    ).toEqual([3]);
    expect(meshes.paintByIndex).toEqual(roll); // the roll stays; the builder's colour is painted over it
    const painted = new THREE.Color('#123456').convertSRGBToLinear();
    expect(shellColours(meshes)).toContain([painted.r, painted.g, painted.b].map(v => v.toFixed(4)).join());
  });

  it('colours a house added later from its key, and draws its chunk', () => {
    const buildings = base();
    const { meshes, guard } = drawn(buildings);
    const sceneChunks = new Map(meshes.meshesByChunk);
    guard.armed = true;
    const added = house(400); // middle 405: chunk 1,0
    expect(meshes.update([...buildings, added], [...NO_KEYS, '', '', '', '', '405,5'])).toEqual([4]);
    expect(meshes.paintByIndex[4]).toBeDefined();
    expect(meshes.chunkByIndex[4]).toBe('1,0');
    expect(meshes.meshesByChunk.get('1,0')).not.toBe(sceneChunks.get('1,0'));
    expect(meshes.meshesByChunk.get('-2,0')).toBe(sceneChunks.get('-2,0'));
  });

  it('takes away the houses past the end of a shorter list, and colours a later one at that index from its own key', () => {
    const buildings = base();
    const { meshes, scene } = drawn(buildings);
    const untouched = meshes.meshesByChunk.get('-2,0');
    meshes.update([...buildings, house(400)], ['', '', '', '', '405,5']); // chunk 1,0
    const shellsWith = shellBounds(meshes, '1,0');

    expect(meshes.update(buildings, NO_KEYS)).toEqual([]);

    expect(meshes.chunkByIndex).toEqual(['0,0', '0,0', '1,0', '-2,0']);
    expect(meshes.paintByIndex).toHaveLength(4);
    expect(shellBounds(meshes, '1,0').x).toBeLessThan(shellsWith.x); // the house at 300 alone again
    expect(meshes.meshesByChunk.get('-2,0')).toBe(untouched);
    for (const objects of meshes.meshesByChunk.values()) for (const o of objects) expect(scene.children).toContain(o);

    expect(meshes.update([...buildings, house(600)], ['', '', '', '', '605,5'])).toEqual([4]);
    expect(meshes.chunkByIndex[4]).toBe('2,0');
  });

  it('replaces the window frames with ones over the redrawn chunks', () => {
    const buildings = [{ p: [0, 0, 20, 0, 20, 10, 0, 10], h: 5, k: BuildingKind.OTHER }];
    const { meshes, scene } = drawn(buildings, { windowFramesM: 80 });
    const first = meshes.frames!;
    expect(first).not.toBeNull();
    expect(scene.children).toContain(first.mesh);
    first.update(10, 5);
    expect(first.mesh.count).toBeGreaterThan(0);
    meshes.update([{ ...buildings[0], p: rotateFootprint(buildings[0].p, 1) }], NO_KEYS);
    expect(meshes.frames).not.toBe(first);
    expect(scene.children).not.toContain(first.mesh);
    expect(scene.children).toContain(meshes.frames!.mesh);
    // filled round the same spot at once, so the frames don't vanish until the frame loop next moves the camera
    expect(meshes.frames!.filledAt).toEqual({ x: 10, z: 5 });
    expect(meshes.frames!.mesh.count).toBeGreaterThan(0);
  });
});
