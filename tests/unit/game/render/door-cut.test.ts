import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { cutDoor } from '#game/render/door-cut';
import { bakeInkEdges } from '#game/render/ink-edges';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';
import { INK_CREASE_DEG } from '#game/render/toon-style';
import { BODY_NODE, DoorKind, type DoorOutline, GLASS_PREFIX, VEHICLES } from '#game/render/vehicle-registry';

const HERE = new THREE.Matrix4();
// a door 1 m long and 1 m high, half panel and half window, with an upright pillar
const DOOR: DoorOutline = {
  ...{ kind: DoorKind.SWING, front: 0, rear: 1, sill: 0, belt: 0.5, top: 1, pillarFoot: 0, pillarTop: 0 },
};
const area = (g: THREE.BufferGeometry) => {
  const p = g.attributes.position!,
    at = (i: number) => new THREE.Vector3().fromBufferAttribute(p, g.index ? g.index.getX(i) : i);
  let sum = 0;
  for (let i = 0; i < (g.index?.count ?? p.count); i += 3)
    sum += new THREE.Triangle(at(i), at(i + 1), at(i + 2)).getArea();
  return sum;
};
// the car's left side: a flat wall at x = -1, 4 m long and 3 m high around the door's middle, facing out
const side = () => new THREE.PlaneGeometry(4, 3).rotateY(-Math.PI / 2).translate(-1, 0.5, 0.5);

describe('cutDoor', () => {
  it('cuts the door out of a side, facing as it did, and leaves the rest', () => {
    const { door, rest } = cutDoor(side(), HERE, DOOR)!;
    expect(area(door)).toBeCloseTo(1, 5);
    expect(area(rest)).toBeCloseTo(11, 5);
    door.computeBoundingBox();
    expect(door.boundingBox!.min.toArray()).toEqual([-1, 0, 0]);
    expect(door.boundingBox!.max.toArray()).toEqual([-1, 1, 1]);
    for (let i = 0; i < door.attributes.normal!.count; i++) expect(door.attributes.normal!.getX(i)).toBeCloseTo(-1);
  });

  it('leans the window’s front edge back along the pillar', () => {
    const { door } = cutDoor(side(), HERE, { ...DOOR, pillarTop: 0.4 })!;
    expect(area(door)).toBeCloseTo(1 - (0.5 * 0.4) / 2, 5);
  });

  it('leaves the car’s right side alone, and a part clear of the door', () => {
    expect(cutDoor(side().translate(2, 0, 0), HERE, DOOR)).toBeNull();
    expect(cutDoor(new THREE.BoxGeometry(0.2, 0.2, 0.2).translate(-1, 0.5, 2), HERE, DOOR)).toBeNull();
  });

  it('takes a mirror that reaches out of the outline whole', () => {
    const mirror = new THREE.BoxGeometry(0.1, 0.1, 0.2).translate(-1.1, 0.6, 0),
      cut = cutDoor(mirror, HERE, { ...DOOR, mirror: { front: -0.2, rear: 0.2, low: 0.5, high: 0.7 } })!;
    expect(area(cut.door)).toBeCloseTo(area(mirror), 5);
    expect(cut.rest.attributes.position!.count).toBe(0);
  });

  it('keeps each attribute’s array type, and bakes the ink’s edges when the whole had them', () => {
    const src = side(),
      normals = new THREE.BufferAttribute(new Int16Array(src.attributes.normal!.count * 3), 3, true);
    for (let i = 0; i < normals.count; i++) normals.setXYZ(i, -1, 0, 0);
    src.setAttribute('normal', normals);
    expect(cutDoor(src, HERE, DOOR)!.door.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(false);
    bakeInkEdges(src, INK_CREASE_DEG);
    for (const half of Object.values(cutDoor(src, HERE, DOOR)!)) {
      const normal = half.getAttribute('normal');
      expect(normal.array).toBeInstanceOf(Int16Array);
      expect(normal.normalized).toBe(true);
      expect(normal.getX(0)).toBeCloseTo(-1);
      expect(half.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
    }
  });

  it('rounds what it works out along a cut into an attribute of plain integers', () => {
    const src = side(),
      z = src.attributes.position!,
      tags = new THREE.BufferAttribute(new Uint8Array(z.count), 1);
    for (let i = 0; i < z.count; i++) tags.setX(i, (z.getZ(i) + 1.5) / 2); // 0 at the wall's front, 2 at its rear
    src.setAttribute('tag', tags);
    const tag = cutDoor(src, HERE, DOOR)!.door.getAttribute('tag');
    // 0.75 at the door's front edge and 1.25 at its rear: cut short, the front's would be 0
    expect(Array.from(tag.array)).toEqual(Array(tag.count).fill(1));
  });

  it('keeps each triangle’s material', () => {
    const box = new THREE.BoxGeometry(2, 3, 4).translate(0, 0.5, 0.5), // six sides, six materials: the left is 1
      { door, rest } = cutDoor(box, HERE, DOOR)!;
    expect(door.groups.map(g => g.materialIndex)).toEqual([1]);
    expect(rest.groups.map(g => g.materialIndex)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
describe.each(VEHICLES.filter(v => 'door' in v))('the $id’s door', spec => {
  it('comes off its body and its glass, on the left, within its outline, with nothing lost', async () => {
    const { scene } = await loader.parseAsync(new Uint8Array(readFileSync('src/public/' + spec.url)).buffer, '');
    scene.updateMatrixWorld(true);
    const o: DoorOutline = spec.door,
      cut: string[] = [],
      box = new THREE.Box3();
    // only what hangs under the body is cut in the game (vehicle-visuals.ts puts it alone on the springs)
    scene.getObjectByName(BODY_NODE)!.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      const halves = cutDoor(node.geometry, node.matrixWorld, o);
      if (!halves) return;
      cut.push(node.name);
      expect(area(halves.door) + area(halves.rest)).toBeCloseTo(area(node.geometry), 2);
      for (const [name, a] of Object.entries((node.geometry as THREE.BufferGeometry).attributes)) {
        expect(halves.rest.attributes[name]!.array.constructor).toBe(a.array.constructor);
        expect(halves.rest.attributes[name]!.normalized).toBe(a.normalized);
      }
      halves.door.computeBoundingBox();
      box.union(halves.door.boundingBox!.clone().applyMatrix4(node.matrixWorld));
    });
    expect(cut).toContain(BODY_NODE);
    expect(cut.some(name => name.startsWith(GLASS_PREFIX))).toBe(true);
    expect(cut.filter(name => /lamp|wheel|_rim|spokes/.test(name))).toEqual([]);
    expect(box.max.x).toBeLessThan(-0.29);
    expect(box.min.z).toBeGreaterThan(Math.min(o.front, o.mirror?.front ?? 0) - 0.001);
    expect(box.max.z).toBeLessThan(o.rear + 0.001);
    expect(box.min.y).toBeGreaterThan(o.sill - 0.001);
    expect(box.max.y).toBeLessThan(o.top + 0.001);
  });
});
