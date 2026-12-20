// Measures where a civilian model takes bolt-on parts (#456): the anchors in each model's `kit` in the registry
// (src/game/render/vehicle-registry.ts). Casts rays straight down onto the model, wheels left out, in the car's frame (metres;
// x right, y up, -z forward). `npm run vehicles:kit` prints the numbers to paste into the registry, and
// tests/unit/vehicles/kit.test.ts re-measures them, so a redrawn model that moves its roof fails the test.
//
// The roof is found, the deck is chosen: a Volvo's boot lid, a hatch's top edge and an estate's roof end are all "the back" to
// a spoiler, and no rule finds all three, so DECK_SEAT_Z says by eye where along the car each model's spoiler sits, and the
// rays measure the height, width and slope there.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { VehicleKit } from '../src/game/render/vehicle-registry';

/** Where along each model its spoiler's seat is (z, m: the rear is +z), picked from the model's top profile. */
export const DECK_SEAT_Z: Readonly<Record<string, number>> = {
  volvo240: 2.05, // the boot lid, short of its rear edge
  saab900: 1.05, // the hatch's top edge
  xc70: 2.1, // the roof's end, over the tailgate
  impala1970: 2.3, // the boot lid
  'micra-k11': 1.25, // the hatch's top edge
  'duett-epa': 2.05, // the load bed's floor, short of its tailboard
};

const FLAT_ROOF_M = 0.04, // the roof is as far down as this from its top
  FLAT_ROOF_SIDE_M = 0.1, // and its width as far down as this, as it curves off at the sides
  FLAT_DECK_SIDE_M = 0.06,
  SLOPE_SPAN_M = 0.2, // the deck's slope is read this far ahead of the seat: behind it a hatch or tailgate drops away, and that isn't its slope
  STEP_M = 0.02;
const loader = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  // the tractor's paint is a JPEG, which Node can't decode: only the geometry is read
  .register(() => ({ name: 'no-textures', loadTexture: () => Promise.resolve(new THREE.Texture()) }));
const round = (n: number) => Math.round(n * 1000) / 1000;

async function measureKit(glb: Buffer, deckZ: number): Promise<Omit<VehicleKit, 'exhaust'>> {
  const { scene } = await loader.parseAsync(new Uint8Array(glb).buffer, '');
  scene.updateMatrixWorld(true);
  const solid: THREE.Mesh[] = [];
  scene.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    for (let up: THREE.Object3D | null = node; up; up = up.parent) if (up.name.startsWith('wheel_')) return;
    solid.push(node);
  });
  const ray = new THREE.Raycaster(),
    from = new THREE.Vector3(),
    down = new THREE.Vector3(0, -1, 0);
  /** The height of the car's top at (x, z), or -Infinity over nothing. */
  const top = (x: number, z: number) => {
    ray.set(from.set(x, 5, z), down);
    return ray.intersectObjects(solid, false)[0]?.point.y ?? -Infinity;
  };
  const reachSideways = (z: number, floor: number) => {
    let x = 0;
    while (top(x + STEP_M, z) >= floor) x += STEP_M;
    return x;
  };

  // the middle line's profile, cast once
  const along: { z: number; y: number }[] = [];
  for (let z = -3; z <= 3; z += STEP_M) along.push({ z, y: top(0, z) });
  const roofY = Math.max(...along.map(p => p.y)),
    flat = along.filter(p => p.y >= roofY - FLAT_ROOF_M),
    zFront = flat[0]!.z,
    zBack = flat[flat.length - 1]!.z;
  const roofHalfWidth = reachSideways((zFront + zBack) / 2, roofY - FLAT_ROOF_SIDE_M);
  const deckY = top(0, deckZ);
  return {
    roof: { y: round(roofY), zFront: round(zFront), zBack: round(zBack), halfWidth: round(roofHalfWidth) },
    deck: {
      z: deckZ,
      y: round(deckY),
      halfWidth: round(reachSideways(deckZ, deckY - FLAT_DECK_SIDE_M)),
      // falls towards the rear: the angle a part laid on the deck leans (rotation about x)
      pitchRad: round(Math.atan2(top(0, deckZ - SLOPE_SPAN_M) - deckY, SLOPE_SPAN_M)),
    },
  };
}

/** How high each model's tailpipe comes out of the back (y, m), by eye: low under the bumper, or under the load bed on the tractor. */
export const EXHAUST_SEAT_Y: Readonly<Record<string, number>> = {
  volvo240: 0.32,
  saab900: 0.32,
  xc70: 0.38,
  impala1970: 0.32,
  'micra-k11': 0.38,
  'duett-epa': 0.55,
};
const EXHAUST_OFFSET_X_M = 0.55, // a tailpipe's rear face is read this far from the middle, clear of the bumper's centre plate
  SIDE_PIPE_Y_M = 0.4, // the body's width is read at this height along the sill
  SIDE_PIPE_Z_M = 0.3, // and here along the car, beside the doors
  SILL_UNDER_X_M = 0.6; // the underside under the sill is read this far out

/** The exhaust anchors of a model: where its tailpipe leaves the back, and the body's side and underside where side pipes run. */
async function measureExhaust(glb: Buffer, y: number): Promise<VehicleKit['exhaust']> {
  const { scene } = await loader.parseAsync(new Uint8Array(glb).buffer, '');
  scene.updateMatrixWorld(true);
  const solid: THREE.Mesh[] = [];
  scene.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    for (let up: THREE.Object3D | null = node; up; up = up.parent) if (up.name.startsWith('wheel_')) return;
    solid.push(node);
  });
  const ray = new THREE.Raycaster(),
    from = new THREE.Vector3(),
    hit = (x: number, y0: number, z: number, dir: THREE.Vector3) => {
      ray.set(from.set(x, y0, z), dir);
      return ray.intersectObjects(solid, false)[0]?.point;
    };
  return {
    y,
    z: round(hit(EXHAUST_OFFSET_X_M, y, 6, new THREE.Vector3(0, 0, -1))!.z),
    sideX: round(hit(3, SIDE_PIPE_Y_M, SIDE_PIPE_Z_M, new THREE.Vector3(-1, 0, 0))!.x),
    sillY: round(hit(SILL_UNDER_X_M, -1, SIDE_PIPE_Z_M, new THREE.Vector3(0, 1, 0))!.y),
  };
}

/** The kit of a registry model, measured on its file. */
export const measureModel = async (url: string, deckZ: number, exhaustY: number): Promise<VehicleKit> => {
  const glb = readFileSync('src/public/' + url);
  return { ...(await measureKit(glb, deckZ)), exhaust: await measureExhaust(glb, exhaustY) };
};
