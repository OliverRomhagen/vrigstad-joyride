import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FURNITURE, type FurnitureModelId, SHORT_LAMP_EMITTER } from '#world/furniture/definitions';
import type { FurniturePlacement } from '#world/furniture/placement';
import { FURNITURE_MODELS, StreetFurniture } from '#world/mesh/street-furniture';

const BUDGET: Record<FurnitureModelId, number> = {
  'lamp-arm': 260,
  'lamp-arm-short': 260,
  'bench-wood': 300,
  'bin-green': 140,
  'wheelie-bin-green': 150,
  'wheelie-bin-black': 150,
  'mailbox-green': 80,
  'mailbox-grey': 80,
  'mailbox-black': 80,
  'mailbox-stand-3': 300,
  'mailbox-stand-4': 300,
  'mailbox-stand-5': 300,
  'mailbox-stand-6': 300,
  'street-cabinet': 60,
  'roadside-post': 50, // four boxes
  'silage-bale-white': 170, // a 12-sided lathe, its edges rounded
  'silage-bale-green': 170,
  'utility-pole': 80, // a 7-sided pole, a crossarm and three insulators
  'football-goal': 700, // most of it the net's cords, six triangles each
  'small-goal': 520,
  'corner-flag': 40,
  'team-shelter': 210,
  'pitch-rail': 70,
  'rail-post': 40,
  'tennis-net': 320,
  'court-fence': 180,
  'bench-brown': 300,
  'football-goal-green': 700,
  'chain-link': 180,
  'ad-board-red': 80,
  'ad-board-blue': 80,
  'ad-board-green': 80,
  'bus-shelter': 260,
  'bus-stop-sign': 290, // the plate, the pole, and the lettering on both faces
  'palm-planter': 200, // the planter, its shrubs, the trunk and eight fans
};
const tris = (g?: THREE.BufferGeometry) => (g ? g.getAttribute('position').count / 3 : 0);
const place = (
  id: string,
  modelId: FurnitureModelId,
  x: number,
  z: number,
  rotationY = 0,
  source: FurniturePlacement['source'] = 'procedural',
) =>
  ({
    id,
    kind: modelId.startsWith('lamp') ? 'street-lamp' : modelId === 'bench-wood' ? 'bench' : 'waste-bin',
    modelId,
    x,
    z,
    rotationY,
    scale: 1,
    source,
  }) as FurniturePlacement;

describe('street furniture models', () => {
  it.each(Object.keys(BUDGET) as FurnitureModelId[])(
    '%s stays within its triangle budget, faces outwards and stands on the ground',
    id => {
      const m = FURNITURE_MODELS[id]();
      expect(tris(m.body) + tris(m.glass)).toBeLessThanOrEqual(BUDGET[id]);
      for (const g of [m.body, m.glass]) {
        if (!g) continue;
        const p = g.getAttribute('position');
        const n = g.getAttribute('normal');
        const a = new THREE.Vector3();
        const b = new THREE.Vector3();
        const c = new THREE.Vector3();
        const face = new THREE.Vector3();
        const vn = new THREE.Vector3();
        for (let i = 0; i < p.count; i += 3) {
          a.fromBufferAttribute(p, i);
          b.fromBufferAttribute(p, i + 1);
          c.fromBufferAttribute(p, i + 2);
          face.subVectors(c, b).cross(a.clone().sub(b)).normalize();
          vn.fromBufferAttribute(n, i);
          if (face.lengthSq() > 0.5) expect(face.dot(vn)).toBeGreaterThan(0); // counter-clockwise from outside
        }
        g.computeBoundingBox();
        expect(g.boundingBox!.min.y).toBeGreaterThanOrEqual(-1e-6);
      }
      g_dispose(m);
    },
  );

  it('matches the footprints and heights placement uses, and puts the lamp glass where the emitter is', () => {
    for (const [kind, id] of [
      ['bench', 'bench-wood'],
      ['waste-bin', 'bin-green'],
      ['street-lamp', 'lamp-arm'],
      ['wheelie-bin', 'wheelie-bin-green'],
      ['mailbox', 'mailbox-green'],
      ['mailbox-stand', 'mailbox-stand-6'],
      ['street-cabinet', 'street-cabinet'],
      ['football-goal', 'football-goal'],
      ['small-goal', 'small-goal'],
      ['corner-flag', 'corner-flag'],
      ['team-shelter', 'team-shelter'],
      ['pitch-rail', 'pitch-rail'],
      ['rail-post', 'rail-post'],
      ['tennis-net', 'tennis-net'],
      ['court-fence', 'court-fence'],
      ['court-fence', 'chain-link'],
      ['ad-board', 'ad-board-red'],
      ['football-goal', 'football-goal-green'],
      ['bus-shelter', 'bus-shelter'],
      ['bus-stop-sign', 'bus-stop-sign'],
      ['palm-planter', 'palm-planter'],
    ] as const) {
      const m = FURNITURE_MODELS[id]();
      m.body.computeBoundingBox();
      const size = m.body.boundingBox!.getSize(new THREE.Vector3());
      const d = FURNITURE[kind];
      expect(size.y).toBeCloseTo(d.heightM, 0);
      if (kind !== 'street-lamp') {
        expect(size.x).toBeLessThanOrEqual(d.widthM + 1e-6);
        expect(size.z).toBeLessThanOrEqual(d.depthM + 1e-6);
      }
      g_dispose(m);
    }
    for (const [id, e] of [
      ['lamp-arm', FURNITURE['street-lamp'].emitter!],
      ['lamp-arm-short', SHORT_LAMP_EMITTER],
    ] as const) {
      const m = FURNITURE_MODELS[id]();
      m.glass!.computeBoundingBox();
      const centre = m.glass!.boundingBox!.getCenter(new THREE.Vector3());
      expect(centre.x).toBeCloseTo(e.offset[0], 2);
      expect(centre.y).toBeCloseTo(e.offset[1], 2);
      expect(centre.z).toBeCloseTo(e.offset[2], 2);
      g_dispose(m);
    }
  });
});

function g_dispose(m: { body: THREE.BufferGeometry; glass?: THREE.BufferGeometry }) {
  m.body.dispose();
  m.glass?.dispose();
}

describe('StreetFurniture', () => {
  const placements = [
    place('a', 'lamp-arm', 10, 0, Math.PI / 2),
    place('b', 'lamp-arm', 40, 0),
    place('c', 'lamp-arm-short', 0, 50),
    place('d', 'bench-wood', 5, 5, 0, 'osm'),
    place('e', 'bin-green', 7, 5, 0, 'override'),
  ];

  it('draws one instanced mesh per model and per lamp glass, standing on the ground, no per-frame work', () => {
    const f = new StreetFurniture(placements, { groundAt: (x, z) => 0.01 * x + 0.02 * z });
    expect(f.meshes.length).toBe(6); // two lamp bodies and glasses, a bench, a bin
    expect(f.meshes.length).toBeLessThanOrEqual(6);
    const lamps = f.meshes.find(m => m.name === 'furniture:lamp-arm')!;
    expect(lamps.count).toBe(2);
    expect(lamps.castShadow && lamps.receiveShadow).toBe(true);
    expect(f.meshes.find(m => m.name === 'furniture:lamp-arm:glass')!.castShadow).toBe(false);
    expect(lamps.matrixAutoUpdate).toBe(false);
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    lamps.getMatrixAt(0, m);
    pos.setFromMatrixPosition(m);
    expect(pos.x).toBe(10);
    expect(pos.y).toBeCloseTo(0.1, 6);
    expect(pos.z).toBe(0);
    // rotationY π/2 turns the arm (+z) to +x
    const arm = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(m));
    expect(arm.x).toBeCloseTo(1, 9);
    expect(f.triangles).toBeGreaterThan(0);
    f.dispose();
  });

  it('splits a model into cells, so meshes far apart are culled apart', () => {
    const far = new StreetFurniture([place('a', 'lamp-arm', 10, 0), place('b', 'lamp-arm', 1010, 0)], {
      groundAt: () => 0,
    });
    const lamps = far.meshes.filter(m => m.name === 'furniture:lamp-arm');
    expect(lamps.map(m => m.count)).toEqual([1, 1]);
    for (const m of lamps) expect(m.boundingSphere!.radius).toBeLessThan(10); // one lamp, not the 1 km between them
    far.dispose();
  });

  it('tints by source in the debug view, and only there', () => {
    expect(new StreetFurniture(placements, { groundAt: () => 0 }).meshes.every(m => m.instanceColor === null)).toBe(
      true,
    );
    const debug = new StreetFurniture(placements, { groundAt: () => 0, debugSources: true });
    const bench = debug.meshes.find(m => m.name === 'furniture:bench-wood')!;
    const c = new THREE.Color();
    bench.getColorAt(0, c);
    expect(c.getHex()).toBe(new THREE.Color(0x3fae5a).convertSRGBToLinear().getHex()); // OSM green
  });

  it('takes one placement out of its batch as an object of its own, in the same place, glass and all', () => {
    const f = new StreetFurniture(placements, { groundAt: (x, z) => 0.01 * x + 0.02 * z });
    const lamps = f.meshes.find(m => m.name === 'furniture:lamp-arm')!,
      glass = f.meshes.find(m => m.name === 'furniture:lamp-arm:glass')!,
      before = new THREE.Matrix4();
    lamps.getMatrixAt(0, before);
    const lamp = f.detach(placements[0])!;
    expect(lamp.children.map(c => (c as THREE.Mesh).geometry)).toEqual([lamps.geometry, glass.geometry]);
    expect(lamp.position.toArray()).toEqual(new THREE.Vector3().setFromMatrixPosition(before).toArray());
    // gone from both batches: its slots draw nothing; the other lamp stays
    const m = new THREE.Matrix4(),
      scale = new THREE.Vector3();
    for (const batch of [lamps, glass]) {
      batch.getMatrixAt(0, m);
      expect(scale.setFromMatrixScale(m).length(), batch.name).toBe(0);
      batch.getMatrixAt(1, m);
      expect(scale.setFromMatrixScale(m).length(), batch.name).toBeGreaterThan(0);
    }
    expect(f.detach(placements[0])).toBeNull(); // once only
    f.dispose();
  });

  it('puts a detached placement back in its batch where it stood, and takes its object out of the scene', () => {
    const f = new StreetFurniture(placements, { groundAt: () => 0 }),
      lamps = f.meshes.find(m => m.name === 'furniture:lamp-arm')!,
      glass = f.meshes.find(m => m.name === 'furniture:lamp-arm:glass')!,
      before = new THREE.Matrix4(),
      glassBefore = new THREE.Matrix4(),
      after = new THREE.Matrix4();
    lamps.getMatrixAt(0, before);
    glass.getMatrixAt(0, glassBefore);
    const scene = new THREE.Scene(),
      lamp = f.detach(placements[0])!;
    scene.add(lamp);
    lamp.position.x += 5; // knocked over and thrown
    expect(f.reattach(placements[0])).toBe(true);
    lamps.getMatrixAt(0, after);
    expect(after.equals(before)).toBe(true);
    glass.getMatrixAt(0, after);
    expect(after.equals(glassBefore)).toBe(true);
    expect(lamp.parent).toBeNull();
    expect(f.reattach(placements[0])).toBe(false); // once only
    expect(f.detach(placements[0])).not.toBeNull(); // and it can be knocked again
    f.dispose();
  });

  it("keeps a detached placement's debug tint, on a material of its own that goes when it is put back", () => {
    const f = new StreetFurniture(placements, { groundAt: () => 0, debugSources: true }),
      lamps = f.meshes.find(m => m.name === 'furniture:lamp-arm')!,
      tint = new THREE.Color();
    lamps.getColorAt(0, tint);
    const part = f.detach(placements[0])!.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    expect(part.material).not.toBe(lamps.material);
    expect(part.material.color.equals(tint)).toBe(true);
    let freed = false;
    part.material.addEventListener('dispose', () => {
      freed = true;
    });
    f.reattach(placements[0]);
    expect(freed).toBe(true);
    f.dispose();
  });

  it("leaves a knocked lamp's glass dark while the others glow, on a material that goes when it is put back", () => {
    const f = new StreetFurniture(placements, { groundAt: () => 0 });
    f.materials.luminaire.emissiveIntensity = 1; // night
    const glass = f.detach(placements[0])!.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
    expect(glass.material).not.toBe(f.materials.luminaire);
    expect([glass.material.emissiveIntensity, f.materials.luminaire.emissiveIntensity]).toEqual([0, 1]);
    let freed = false;
    glass.material.addEventListener('dispose', () => {
      freed = true;
    });
    f.reattach(placements[0]);
    expect(freed).toBe(true);
    f.dispose();
  });

  it("draws a shelter's panes apart, hides a broken one, and carries only the unbroken ones when knocked over", () => {
    const shelter = { ...place('osm:node/1', 'bus-shelter', 10, 0), kind: 'bus-shelter' } as FurniturePlacement,
      other = { ...place('osm:node/2', 'bus-shelter', 30, 0), kind: 'bus-shelter' } as FurniturePlacement,
      f = new StreetFurniture([shelter, other], { groundAt: () => 0 }),
      panes = f.meshes.find(m => m.name === 'furniture:bus-shelter:panes')!,
      m = new THREE.Matrix4(),
      scale = new THREE.Vector3(),
      size = (i: number) => {
        panes.getMatrixAt(i, m);
        return scale.setFromMatrixScale(m).length();
      },
      drawn = (from: number) => [0, 1, 2, 3, 4].map(k => size(from + k) > 0);
    expect(panes.count).toBe(10); // each: the back's three panels and the two ends
    expect(f.setPaneBroken(shelter.id, 1, true)).toBe(true); // the back's middle panel
    expect(drawn(0)).toEqual([true, false, true, true, true]);
    expect(f.setPaneBroken(other.id, 4, true)).toBe(true); // the other's right end, in its own slots
    expect(drawn(5)).toEqual([true, true, true, true, false]);
    expect(f.setPaneBroken(shelter.id, 5, true)).toBe(false); // it has no sixth
    const knocked = f.detach(shelter)!;
    expect(knocked.children).toHaveLength(5); // its body and the four panes left
    expect(drawn(0)).toEqual([false, false, false, false, false]); // gone from the batch with it
    expect(drawn(5)).toEqual([true, true, true, true, false]); // the other stays
    f.setPaneBroken(shelter.id, 3, true); // broken while it lies there: gone from it too
    expect(knocked.children).toHaveLength(4);
    f.setPaneBroken(shelter.id, 1, false); // mended while it lies there: back on it at once, where it lies
    expect(knocked.children).toHaveLength(5);
    f.setPaneBroken(shelter.id, 1, false); // mended twice: still one pane
    expect(knocked.children).toHaveLength(5);
    expect(drawn(0)).toEqual([false, false, false, false, false]); // and not in the batch while it lies there
    f.reattach(shelter);
    expect(drawn(0)).toEqual([true, true, true, false, true]);
    f.dispose();
  });

  it('takes what is still detached out of the scene when it is disposed', () => {
    const f = new StreetFurniture(placements, { groundAt: () => 0 }),
      scene = new THREE.Scene(),
      lamp = f.detach(placements[0])!;
    scene.add(lamp);
    f.dispose();
    expect(lamp.parent).toBeNull();
  });

  it('frees every geometry and material it made', () => {
    const f = new StreetFurniture(placements, { groundAt: () => 0 });
    const disposed = new Set<object>();
    for (const m of f.meshes) m.geometry.addEventListener('dispose', () => disposed.add(m.geometry));
    for (const mat of [f.materials.body, f.materials.luminaire])
      mat.addEventListener('dispose', () => disposed.add(mat));
    f.dispose();
    expect(disposed.size).toBe(f.meshes.length + 2);
  });

  it('hangs three sagging wires between two poles, over the ground at each, and frees them', () => {
    const pole = (n: number, x: number) => place(`gen:utility-pole:7.0:${n}`, 'utility-pole', x, 0);
    const f = new StreetFurniture([pole(0, 0), pole(1, 50)], { groundAt: x => 0.1 * x });
    const pos = f.wires!.geometry.getAttribute('position');
    expect(pos.count).toBe(3 * 8 * 2);
    // the first wire: from the crossarm's end at the first pole to the same end at the second, 5 m up the slope
    expect([pos.getX(0), pos.getY(0), pos.getZ(0)].map(v => +v.toFixed(3))).toEqual([0, 8.35, -0.75]);
    expect([pos.getX(15), pos.getY(15), pos.getZ(15)].map(v => +v.toFixed(3))).toEqual([50, 13.35, -0.75]);
    expect(pos.getX(8)).toBeCloseTo(25, 4);
    expect(pos.getY(8)).toBeCloseTo((8.35 + 13.35) / 2 - 0.8, 4);
    let freed = 0;
    for (const o of [f.wires!.geometry, f.wires!.material]) o.addEventListener('dispose', () => freed++);
    f.dispose();
    expect(freed).toBe(2);
    expect(new StreetFurniture([pole(0, 0)], { groundAt: () => 0 }).wires).toBeNull();
  });
});
