import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { VehicleVisuals } from '../../../src/game/render/vehicle-visuals';
import { WORKSHOP_PAINTS } from '../../../src/game/sim/paint-jobs';
import '../../../src/world/three-legacy';

const parser = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  // the tractor's paint is a JPEG, which Node can't decode: these tests read the nodes and geometry, not the textures
  .register(() => ({ name: 'no-textures', loadTexture: () => Promise.resolve(new THREE.Texture()) }));
async function parse(url: string) {
  return parser.parseAsync(new Uint8Array(readFileSync('src/public/' + url)).buffer, '');
}
const focus = { x: 0, z: 0 };
function car(x = 0) {
  const mesh = new THREE.Group();
  const fallback = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  mesh.add(fallback);
  return { mesh, fallback, x, z: 0, h: 0 };
}
async function settle(assets: VehicleVisuals, cars: ReturnType<typeof car>[]) {
  // waitFor gives up after 1 s by default, whatever the config's limits: a GLB can take longer to parse under load.
  // Shorter than the test's own 30 s, so a model that never loads fails here, with this assertion's message
  await vi.waitFor(() => expect(cars.every(c => assets.state(c)?.status !== 'loading')).toBe(true), {
    timeout: 20_000,
  });
}
function mesh(root: THREE.Object3D, name: string) {
  const node = root.getObjectByName(name);
  if (!(node instanceof THREE.Mesh) || Array.isArray(node.material))
    throw new Error('Expected single-material mesh: ' + name);
  return node as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
}
beforeEach(() => {
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(url => parse(url));
});
afterEach(() => {
  vi.restoreAllMocks();
});

test('cached geometry, queued paint, protected glass and owned material disposal', async () => {
  const assets = new VehicleVisuals(false),
    a = car(),
    b = car(2);
  assets.attach(a, 'volvo240', a.fallback);
  assets.attach(b, 'volvo240', b.fallback, '#abcdef');
  assets.paint(a, '#27406b');
  assets.update(focus, 0.01);
  await settle(assets, [a, b]);
  const bodyA = mesh(a.mesh, 'body'),
    bodyB = mesh(b.mesh, 'body');
  expect(GLTFLoader.prototype.loadAsync).toHaveBeenCalledTimes(1);
  expect(bodyA.geometry).toBe(bodyB.geometry);
  expect(bodyA.material).not.toBe(bodyB.material);
  expect(bodyA.material.color.equals(new THREE.Color('#27406b').convertSRGBToLinear())).toBe(true);
  expect(bodyB.material.color.equals(new THREE.Color('#abcdef').convertSRGBToLinear())).toBe(true);
  expect(assets.definition(a)?.spokenName).toBe('Volvon');
  const original = bodyB.material.color.clone(),
    glass = mesh(a.mesh, 'glass_envelope'),
    glassMaterial = glass.material;
  assets.paint(a, '#992233');
  expect(bodyB.material.color.equals(original)).toBe(true);
  expect(glass.material).toBe(glassMaterial);
  const disposed = vi.fn();
  bodyA.material.addEventListener('dispose', disposed);
  assets.dispose(a);
  expect(disposed).toHaveBeenCalledOnce();
  expect(assets.state(a)).toBeNull();
  expect(assets.definition(a)).toBeUndefined();
});

test('a respray in the driver’s view recolours its clipped material where it is, so the cut keeps following', async () => {
  const assets = new VehicleVisuals(false),
    c = car();
  assets.attach(c, 'volvo240', c.fallback, '#abcdef');
  assets.update(focus, 0.01);
  await settle(assets, [c]);
  const body = mesh(c.mesh, 'body'),
    planes = [new THREE.Plane()],
    clipped = Object.assign(body.material.clone(), { clippingPlanes: planes }); // as Cockpit.enter clips it
  body.material = clipped;
  assets.paint(c, '#992233');
  expect(body.material).toBe(clipped);
  expect(body.material.clippingPlanes).toBe(planes);
  expect(body.material.color.equals(new THREE.Color('#992233').convertSRGBToLinear())).toBe(true);
});

test('a metallic special paint shines and sparkles, and a respray in another paint gives the model its own finish back', async () => {
  const assets = new VehicleVisuals(false),
    c = car();
  assets.attach(c, 'volvo240', c.fallback, '#abcdef');
  assets.update(focus, 0.01);
  await settle(assets, [c]);
  const own = {
      metalness: mesh(c.mesh, 'body').material.metalness,
      roughness: mesh(c.mesh, 'body').material.roughness,
    },
    gold = WORKSHOP_PAINTS.find(p => p.metallic)!.paint;
  assets.paint(c, gold);
  const shiny = mesh(c.mesh, 'body').material;
  expect(shiny.metalness).toBeGreaterThan(own.metalness);
  expect(shiny.metalness).toBeLessThanOrEqual(0.35); // more draws black: there is no environment map to reflect
  expect(shiny.roughness).toBeLessThan(own.roughness);
  expect(shiny.onBeforeCompile).not.toBe(THREE.Material.prototype.onBeforeCompile); // the flakes' shader patch
  expect(shiny.customProgramCacheKey()).toBe('paint-flakes');
  assets.paint(c, '#992233');
  expect(mesh(c.mesh, 'body').material.metalness).toBe(own.metalness);
  expect(mesh(c.mesh, 'body').material.roughness).toBe(own.roughness);
  expect(mesh(c.mesh, 'body').material.onBeforeCompile).toBe(THREE.Material.prototype.onBeforeCompile);
});

test('wheel travel, reverse steering and teleport reset use rendered motion', async () => {
  const assets = new VehicleVisuals(false),
    c = car();
  assets.attach(c, 'volvo240', c.fallback);
  assets.update(focus, 0.4);
  await settle(assets, [c]);
  c.x += 0.1;
  c.z -= 1;
  c.h += 0.1;
  assets.sync(c);
  expect(assets.state(c)!.wheels[0].steer).toBeLessThan(0);
  expect(assets.state(c)!.wheels[0].spin).toBeLessThan(0);
  c.x -= 0.1;
  c.z += 1;
  c.h -= 0.1;
  assets.sync(c);
  expect(assets.state(c)!.wheels[0].steer).toBeLessThan(0);
  const spin = assets.state(c)!.wheels[0].spin;
  c.x += 100;
  assets.sync(c);
  expect(assets.state(c)!.wheels[0].spin).toBe(spin);
});

test('the tractor wears its paint on the body only (#1065), and its small front wheels turn faster than its big rear ones', async () => {
  const assets = new VehicleVisuals(false),
    c = car();
  assets.attach(c, 'jd6820', c.fallback, '#b5302a');
  assets.update(focus, 0.4);
  await settle(assets, [c]);
  expect(mesh(c.mesh, 'body').material.color.equals(new THREE.Color('#b5302a').convertSRGBToLinear())).toBe(true);
  expect(mesh(c.mesh, 'parts_unpainted').material.color.equals(new THREE.Color(1, 1, 1))).toBe(true); // tyres, glass and trim stay as modelled
  c.z -= 1;
  assets.sync(c);
  const [front, , rear] = assets.state(c)!.wheels;
  expect(front!.spin).toBeCloseTo(-1 / 0.6705);
  expect(rear!.spin).toBeCloseTo(-1 / 0.868);
});
test('police retain authored paint and their real beacon meshes flash', async () => {
  const assets = new VehicleVisuals(false),
    c = car();
  assets.attach(c, 'xc70-police', c.fallback, '#ff0000');
  assets.update(focus, 0.01);
  await settle(assets, [c]);
  const paint = mesh(c.mesh, 'body').material;
  assets.paint(c, '#ff0000');
  expect(mesh(c.mesh, 'body').material).toBe(paint);
  const beacons: THREE.MeshStandardMaterial[] = [];
  c.mesh.traverse(node => {
    if (node instanceof THREE.Mesh && /^lamp_(blue_module|police_grille)/.test(node.name)) beacons.push(node.material);
  });
  expect(beacons).toHaveLength(5);
  assets.update(focus, 0.22);
  const lit = beacons[0].emissiveIntensity;
  assets.update(focus, 0.22);
  expect(beacons[0].emissiveIntensity).not.toBe(lit);
});

test('only the body, the tyres and big parts cast shadows, and none on coarse devices (#405)', async () => {
  const casters = async (coarse: boolean) => {
    const assets = new VehicleVisuals(coarse),
      c = car();
    assets.attach(c, 'xc70-police', c.fallback);
    assets.update(focus, 0.01);
    await settle(assets, [c]);
    const names: string[] = [];
    c.mesh.traverse(node => {
      if (node instanceof THREE.Mesh && node !== c.fallback && node.castShadow) names.push(node.name);
    });
    return names.sort();
  };
  expect(await casters(false)).toEqual([
    'body',
    'parts_charcoal_plastic_rubber', // bumpers, sills, roof rails
    'parts_satin_alloy', // skid plates, handles, light bar base
    'wheel_fl',
    'wheel_fr',
    'wheel_rl',
    'wheel_rr',
  ]);
  expect(await casters(true)).toEqual([]);
});

test('failed nearest models leave capacity for the healthy fourth model', async () => {
  vi.mocked(GLTFLoader.prototype.loadAsync).mockImplementation(async url => {
    if (url.endsWith('micra-k11.glb')) throw new Error('Expected missing asset');
    return parse(url);
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const assets = new VehicleVisuals(true),
    cars = [1, 2, 3, 4].map(car);
  cars.forEach((c, i) => {
    assets.attach(c, i === 3 ? 'volvo240' : 'micra-k11', c.fallback);
  });
  assets.update(focus, 0.4);
  await settle(assets, cars.slice(0, 3));
  assets.update(focus, 0.4);
  await settle(assets, cars);
  expect(assets.state(cars[3])?.detailed).toBe(true);
  expect(cars.slice(0, 3).every(c => assets.state(c)?.fallback)).toBe(true);
});

test.each([
  { coarse: true, limit: 3 },
  { coarse: false, limit: 8 },
])('detail cap $limit and range culling', async ({ coarse, limit }) => {
  const assets = new VehicleVisuals(coarse),
    cars = Array.from({ length: 9 }, (_, i) => car(i + 1));
  for (const c of cars) assets.attach(c, 'volvo240', c.fallback);
  assets.update(focus, 0.4);
  await settle(assets, cars);
  expect(cars.filter(c => assets.state(c)?.detailed)).toHaveLength(limit);
  assets.update({ x: 1000, z: 0 }, 0.4);
  expect(cars.every(c => assets.state(c)?.fallback)).toBe(true);
});

test('reparenting preserves inherited uniform wheel scale', async () => {
  const template = new THREE.Group(),
    parent = new THREE.Group();
  parent.scale.setScalar(2);
  template.add(parent);
  const body = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  body.name = 'body';
  parent.add(body);
  for (const name of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) {
    const node = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    node.name = name;
    node.scale.setScalar(0.5);
    node.position.set(name.endsWith('l') ? -1 : 1, 1, name.includes('_f') ? -1 : 1);
    parent.add(node);
  }
  template.updateMatrixWorld(true);
  const expected = new THREE.Box3().setFromObject(template);
  // This controller only reads scene from the loader result.
  vi.mocked(GLTFLoader.prototype.loadAsync).mockResolvedValue({ scene: template } as GLTF);
  const assets = new VehicleVisuals(false),
    c = car();
  assets.attach(c, 'volvo240', c.fallback);
  assets.update(focus, 0.4);
  await settle(assets, [c]);
  const bounds = new THREE.Box3().setFromObject(c.mesh.children.find(node => node !== c.fallback)!);
  expect(bounds.min.distanceTo(expected.min)).toBeLessThan(1e-8);
  expect(bounds.max.distanceTo(expected.max)).toBeLessThan(1e-8);
});

test('a flat tyre is drawn squashed, still on the ground', async () => {
  const assets = new VehicleVisuals(false),
    c = { ...car(), flat: 1 }; // front right
  assets.attach(c, 'volvo240', c.fallback);
  assets.update(focus, 0.4);
  await settle(assets, [c]);
  assets.update(focus, 0); // every frame, with no sync: the car stands still
  c.mesh.updateMatrixWorld(true);
  const whole = new THREE.Box3().setFromObject(c.mesh.getObjectByName('wheel_fl')!),
    flat = new THREE.Box3().setFromObject(c.mesh.getObjectByName('wheel_fr')!);
  expect(flat.min.y).toBeCloseTo(whole.min.y, 2);
  expect(flat.max.y - flat.min.y).toBeLessThan((whole.max.y - whole.min.y) * 0.8);
  c.flat = -1; // mended at Skroten, standing still
  assets.update(focus, 0);
  c.mesh.updateMatrixWorld(true);
  const mended = new THREE.Box3().setFromObject(c.mesh.getObjectByName('wheel_fr')!);
  expect(mended.max.y - mended.min.y).toBeCloseTo(whole.max.y - whole.min.y, 3);
});

test('disposing an instance during loading cannot resurrect its visual', async () => {
  let finish!: (model: GLTF) => void;
  vi.mocked(GLTFLoader.prototype.loadAsync).mockImplementation(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  const assets = new VehicleVisuals(false),
    c = car();
  assets.attach(c, 'volvo240', c.fallback);
  assets.update(focus, 0.4);
  assets.dispose(c);
  finish({ scene: new THREE.Group() } as GLTF);
  await new Promise(setImmediate);
  expect(c.mesh.children).toHaveLength(1);
  expect(assets.state(c)).toBeNull();
});
