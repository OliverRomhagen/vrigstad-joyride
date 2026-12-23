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

/** Where the body's side is read for the skirts (y, m): at the doors, above the sill and below the windows. By eye. */
const DOOR_Y_M = 0.45;
const BUMPER_Y_FROM_M = 0.2, // the bumper is looked for between these heights: the foremost point of the nose there
  BUMPER_Y_TO_M = 0.8,
  NOSE_WIDTH_SPAN_M = 0.25, // the nose is as wide as the body is this close to its foremost point
  HOOD_FRONT_M = 0.35, // the hood starts this far behind the nose: past the grille and the bumper's curve
  HOOD_RISE_M = 0.1, // it ends where the car rises this far above it: the windscreen
  FENDER_Y_SHARE = 1.3, // the body's width over a wheel is read this share of the wheel's radius above its middle: over its arch, not inside it
  HOOD_SIDE_M = 0.08;

const FLAT_ROOF_M = 0.04, // the roof is as far down as this from its top
  FLAT_ROOF_SIDE_M = 0.1, // and its width as far down as this, as it curves off at the sides
  FLAT_DECK_SIDE_M = 0.06,
  SLOPE_SPAN_M = 0.2, // the deck's slope is read this far ahead of the seat: behind it a hatch or tailgate drops away, and that isn't its slope
  STEP_M = 0.02;
const loader = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  // the tractor's paint is a JPEG, which Node can't decode: only the geometry is read
  .register(() => ({ name: 'no-textures', loadTexture: () => Promise.resolve(new THREE.Texture()) }));
const _dirX = new THREE.Vector3(),
  _dirZ = new THREE.Vector3(),
  _dirUp = new THREE.Vector3();
const round = (n: number) => Math.round(n * 1000) / 1000;

/** The model's scene, and its meshes with the wheels left out, in the car's frame. */
async function loadSolid(glb: Buffer): Promise<{ scene: THREE.Group; solid: THREE.Mesh[] }> {
  const { scene } = await loader.parseAsync(new Uint8Array(glb).buffer, '');
  scene.updateMatrixWorld(true);
  const solid: THREE.Mesh[] = [];
  scene.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    for (let up: THREE.Object3D | null = node; up; up = up.parent) if (up.name.startsWith('wheel_')) return;
    solid.push(node);
  });
  return { scene, solid };
}

async function measureKit(glb: Buffer, deckZ: number): Promise<Omit<VehicleKit, 'exhaust'>> {
  const { scene, solid } = await loadSolid(glb);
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
  /** The first hit of a ray along z from `from` (a z far outside), at height y and sideways x: the car's z there, or null. */
  const alongZ = (x: number, y: number, fromZ: number) => {
    ray.set(from.set(x, y, fromZ), _dirZ.set(0, 0, -Math.sign(fromZ)));
    return ray.intersectObjects(solid, false)[0]?.point.z ?? null;
  };
  /** The first hit of a ray along x from the right, at height y and z: the car's side there (x), or null. */
  const sideAt = (y: number, z: number) => {
    ray.set(from.set(5, y, z), _dirX.set(-1, 0, 0));
    return ray.intersectObjects(solid, false)[0]?.point.x ?? null;
  };
  /** The most forward (sign -1) or rearward (+1) point of the car's middle between the bumper heights: z, the height and half width there. */
  const end = (sign: -1 | 1) => {
    let best = { z: 0, y: 0 },
      found = false;
    for (let y = BUMPER_Y_FROM_M; y <= BUMPER_Y_TO_M; y += STEP_M) {
      const z = alongZ(0, y, sign * 8);
      if (z !== null && (!found || z * sign > best.z * sign)) {
        best = { z, y };
        found = true;
      }
    }
    let x = 0;
    for (;;) {
      const z = alongZ(x + STEP_M, best.y, sign * 8);
      if (z === null || Math.abs(z - best.z) > NOSE_WIDTH_SPAN_M) break;
      x += STEP_M;
    }
    return { z: round(best.z), y: round(best.y), halfWidth: round(x) };
  };

  const roofHalfWidth = reachSideways((zFront + zBack) / 2, roofY - FLAT_ROOF_SIDE_M);
  const deckY = top(0, deckZ);

  // the nose and the tail, the hood between the nose and the windscreen
  const nose = end(-1),
    tail = end(1),
    hoodSurface = along.find(p => p.y > -Infinity && p.z >= nose.z + HOOD_FRONT_M)!,
    hoodRef = hoodSurface.y,
    hoodFront = hoodSurface.z,
    hoodBack = along.find(p => p.z > hoodFront && p.y > hoodRef + HOOD_RISE_M)!.z - 0.05,
    hoodMid = (hoodFront + hoodBack) / 2;
  const hood = {
    y: round(top(0, hoodMid)),
    zFront: round(hoodFront),
    zBack: round(hoodBack),
    halfWidth: round(reachSideways(hoodMid, top(0, hoodMid) - HOOD_SIDE_M)),
    pitchRad: round(Math.atan2(top(0, hoodFront) - top(0, hoodBack), hoodBack - hoodFront)), // positive when the front is higher
  };

  // the wheels: the model's own nodes, found by name, and the width of the body over each axle
  const wheelBox = (name: string) => {
    const box = new THREE.Box3().setFromObject(scene.getObjectByName(name)!);
    return box;
  };
  const axle = (name: string) => {
    const box = wheelBox(name),
      centre = box.getCenter(new THREE.Vector3()),
      radius = (box.max.y - box.min.y) / 2;
    return {
      z: round(centre.z),
      x: round(Math.abs(centre.x)),
      fenderX: round(sideAt(centre.y + radius * FENDER_Y_SHARE, centre.z) ?? Math.abs(centre.x)),
      y: round(centre.y),
      radius: round(radius),
      width: round(box.max.x - box.min.x),
    };
  };
  const front = axle('wheel_fr'),
    rear = axle('wheel_rr');
  // the side between the wheels: its width at the doors, and the underside of the body there, where a skirt hangs from
  const sideZ = (front.z + rear.z) / 2,
    sideX = sideAt(DOOR_Y_M, sideZ) ?? front.x;
  ray.set(from.set(sideX - 0.1, -1, sideZ), _dirUp.set(0, 1, 0));
  const undersideY = ray.intersectObjects(solid, false)[0]?.point.y ?? 0.2;
  return {
    nose,
    tail,
    hood,
    wheels: {
      front: { z: front.z, x: front.x, fenderX: front.fenderX },
      rear: { z: rear.z, x: rear.x, fenderX: rear.fenderX },
      y: front.y,
      radius: front.radius,
      width: front.width,
    },
    side: { x: round(sideX), z: round(sideZ), y: round(undersideY) },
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
  const { solid } = await loadSolid(glb);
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
