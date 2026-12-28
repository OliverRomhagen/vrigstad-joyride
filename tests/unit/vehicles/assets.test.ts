import { readFileSync } from 'node:fs';
import { Box3, Group, Matrix4, Mesh, Texture, Vector3 } from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, test } from 'vitest';
import { hasLamps } from '#game/car-lamps';
import { PART_DRAWERS, type PartTarget } from '#game/render/car-parts';
import {
  BODY_NODE,
  keepVehiclePart,
  kitOf,
  LGF_NODE,
  pickVariant,
  VEHICLE_VARIANTS,
  VEHICLES,
  type VehicleLamps,
  WHEEL_NODES,
} from '#game/render/vehicle-registry';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { ARCH_TYRE_WIDEN, ARCHES } from '#game/sim/parts/body-kit';
import { specFor } from '#game/sim/vehicle-spec';
import { type Gltf, staticPartGroups } from '../../../tools/vehicle-parts';

const loader = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  // the tractor's paint is a JPEG, which Node can't decode: these tests read the nodes and geometry, not the textures
  .register(() => ({ name: 'no-textures', loadTexture: () => Promise.resolve(new Texture()) }));
test.each(VEHICLES)('$id decodes with named body, wheel hubs and metre dimensions', async spec => {
  const bytes = readFileSync('src/public/' + spec.url);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  expect(json.extensionsRequired).toContain('EXT_meshopt_compression');
  const { scene } = await loader.parseAsync(new Uint8Array(bytes).buffer, '');
  scene.updateMatrixWorld(true);
  expect(scene.getObjectByName(BODY_NODE)).toBeDefined();
  for (const name of WHEEL_NODES) expect(scene.getObjectByName(name)).toBeDefined();
  scene.traverse(node => expect(node.matrixWorld.elements.every(Number.isFinite)).toBe(true));
  const front = scene.getObjectByName('wheel_fl')!.getWorldPosition(new Vector3());
  const rear = scene.getObjectByName('wheel_rl')!.getWorldPosition(new Vector3());
  // a bike's wheels are on its middle line, and it is narrower and shorter than any car
  const bike = !!specFor(spec.archetype).twoWheel;
  expect(front.z).toBeLessThan(rear.z);
  if (bike) expect(front.x).toBeCloseTo(0, 3);
  else expect(front.x).toBeLessThan(0);
  expect(Math.abs(rear.z - front.z - spec.wheelbase)).toBeLessThan(0.002);
  expect(Math.abs(rear.z - spec.rearAxle)).toBeLessThan(0.002); // the car turns about this point while gripping
  const box = new Box3().setFromObject(scene, true);
  const size = box.getSize(new Vector3());
  expect(size.x).toBeGreaterThan(bike ? 0.5 : 1);
  expect(size.x).toBeLessThan(3);
  expect(size.y).toBeGreaterThan(1);
  expect(size.y).toBeLessThan(3);
  expect(Math.abs(size.z - spec.length)).toBeLessThan(0.005); // registry hitbox length follows the delivered model, within 5 mm
  const ahead = 'bodyAhead' in spec ? spec.bodyAhead : 0;
  expect(Math.abs(-box.getCenter(new Vector3()).z - ahead)).toBeLessThan(0.005); // and so does where it sits (#471)
  expect(size.z).toBeGreaterThan(bike ? 1.5 : 3);
  expect(size.z).toBeLessThan(7);
});
test.each(VEHICLES)('$id has one static part per material on its body (#408)', async spec => {
  const bytes = readFileSync('src/public/' + spec.url);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) as Gltf;
  expect(staticPartGroups(json)).toEqual([]); // exactly the compression tool's eligibility and material identity
});
test.each(VEHICLES)(
  '$id has head and rear lamps, unless its paint is baked, and every lamp it names is one of its meshes (#304)',
  spec => {
    const bytes = readFileSync('src/public/' + spec.url);
    const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) as {
      nodes: { name?: string; mesh?: number }[];
    };
    const meshes = new Set(json.nodes.filter(n => n.mesh !== undefined).map(n => n.name));
    const lamps: VehicleLamps = spec.lamps;
    // the tractor and the bike have no lamps, on their models as on their procedural bodies (hasLamps)
    if (hasLamps(spec.archetype)) {
      expect(lamps.head.length).toBeGreaterThan(0);
      expect(lamps.rear.length).toBeGreaterThan(0);
    }
    for (const name of Object.values(lamps).flat()) expect(meshes, name).toContain(name);
  },
);
test('the EPA-traktor has its LGF sign as a mesh of its own, which compression keeps named (#466)', () => {
  const spec = VEHICLES.find(model => model.archetype === 'epa')!;
  const bytes = readFileSync('src/public/' + spec.url);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) as {
    nodes: { name?: string; mesh?: number }[];
  };
  expect(json.nodes.filter(n => n.mesh !== undefined).map(n => n.name)).toContain(LGF_NODE);
  expect(keepVehiclePart(LGF_NODE)).toBe(true);
});
test('every model is in the world, worn only by its own simulation type', () => {
  const used = Object.entries(VEHICLE_VARIANTS).flatMap(([archetype, variants]) =>
    variants.map(([id]) => {
      expect(VEHICLES.find(model => model.id === id)?.archetype).toBe(archetype);
      return id;
    }),
  );
  expect(new Set(used)).toEqual(new Set(VEHICLES.map(model => model.id)));
});
test('variant rolls follow the weights', () => {
  expect(pickVariant('volvo', 0)).toBe('volvo240');
  expect(pickVariant('volvo', 0.79)).toBe('volvo240');
  expect(pickVariant('volvo', 0.8)).toBe('impala1970');
  expect(pickVariant('saab', 0.999)).toBe('micra-k11');
  expect(pickVariant('traktor', 0.5)).toBe('jd6820');
  expect(pickVariant('crosser', 0.5)).toBe('husqvarna-250cr');
});

test.each(VEHICLES.filter(v => kitOf(v)))(
  '$id: its body rests at the origin, and the wide arches widen its tyres along the axle (#2035)',
  async spec => {
    const bytes = readFileSync('src/public/' + spec.url);
    const { scene: root } = await loader.parseAsync(new Uint8Array(bytes).buffer, '');
    root.updateMatrixWorld(true);
    const body = root.getObjectByName(BODY_NODE)!;
    // the bolt-on parts are seated in the body's frame at rest as in the car's (render/car-parts/bolt-ons.ts)
    expect(body.matrixWorld.equals(new Matrix4())).toBe(true);
    // the wheels laid out as the game does (render/vehicle-visuals.ts): pivot > spin > wheel, the pivot where the wheel was
    const wheels = WHEEL_NODES.map(name => {
      const wheel = root.getObjectByName(name)!,
        pivot = new Group(),
        spin = new Group();
      root.attach(wheel);
      pivot.position.copy(wheel.position);
      wheel.position.set(0, 0, 0);
      spin.add(wheel);
      pivot.add(spin);
      root.add(pivot);
      return wheel;
    });
    const sizes = () => wheels.map(w => new Box3().setFromObject(w, true).getSize(new Vector3()));
    const stock = sizes();
    const target = {
      root,
      materials: new Set(),
      lamps: [],
      lit: () => ({}),
      modelId: spec.id,
      kit: kitOf(spec),
      body,
      rideOffsetM: 0,
      shade: () => {},
      lamp: () => () => {},
    } as unknown as PartTarget; // only what the arches read
    PART_DRAWERS[PART_SLOTS.ARCHES].apply(target, ARCHES.WIDE);
    sizes().forEach((wide, i) => {
      expect(wide.x / stock[i]!.x).toBeCloseTo(ARCH_TYRE_WIDEN, 3); // across the car
      expect(wide.y).toBeCloseTo(stock[i]!.y, 4); // no taller
      expect(wide.z).toBeCloseTo(stock[i]!.z, 4); // and no longer
    });
    PART_DRAWERS[PART_SLOTS.ARCHES].apply(target, null);
  },
);

test.each(VEHICLES.filter(v => v.id === 'xc70' || v.id === 'xc70-police' || v.id === 'husqvarna-250cr'))(
  '$id stays within the delivery budget',
  async spec => {
    const bytes = readFileSync('src/public/' + spec.url);
    expect(bytes.length).toBeLessThan(300000);
    const { scene } = await loader.parseAsync(new Uint8Array(bytes).buffer, '');
    let triangles = 0;
    scene.traverse(o => {
      if (o instanceof Mesh) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position!.count) / 3;
    });
    expect(triangles).toBeLessThan(36000); // counts every rendered wheel instance, not just unique meshes
  },
);
