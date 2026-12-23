// The bass box (#704, sim/parts/bass-box.ts) on the EPA-traktor's load bed, in the model's body frame (-z forward, +y up;
// the Duett's bed measured from its `trim_darker` sides: 0.90 to 2.13 m back). A borrowed milk crate, a steel turntable,
// and on it a black cabinet facing backwards with two cones, gang-green caps and a green strip of light, the slow-vehicle
// triangle on each side and a BMX handlebar on its front, where whoever fires it as a cannon will hold it (#2136). All
// above the crate turns about the turntable's middle (TURRET_NODE), with the spot behind the handlebar where the gunner
// stands (GUNNER_NODE), as the car's `turretYaw` says (sim/car-mount.ts, set by bass-box-beat.ts). The cones pump with the music's kick, from outside
// (render/bass-box-beat.ts, through bassBoxCones). Its own materials and geometry are the drawer's: freed when the
// option changes or the car goes (the car frees `materials`).
import * as THREE from 'three';
import { EPA_GREEN } from '#game/cast/epa-gang';
import { BODY_NODE } from '#game/render/vehicle-registry';
import {
  BASS_BOX_CONE_APART_M,
  BASS_BOX_DEPTH_M,
  BASS_BOX_GUNNER_M,
  BASS_BOX_MOUNT,
  BASS_BOX_OPTIONS,
  BASS_BOX_SPEAKER,
} from '#game/sim/parts/bass-box';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartTarget } from './index';

const BOX_NODE = 'parts_bassbox'; // not 'body_' (the paint's) and not 'glass_' (the damage's cracks)
/** the group that turns on the turntable: the cannon sets only its `rotation.y` */
const TURRET_NODE = 'parts_bassbox_turret';
/** where the gunner stands, on the bed behind the handlebar, facing the box: it turns with the turret */
const GUNNER_NODE = 'parts_bassbox_gunner';
/** the cones and their caps, one group at the cabinet's rear face: scaled along z, they pump */
const CONES_NODE = 'parts_bassbox_cones';

const CRATE = { w: 0.44, h: 0.26, d: 0.36 }; // m
const DISC = { r: 0.22, h: 0.04 };
const CABINET = { w: 1, h: 0.55, d: BASS_BOX_DEPTH_M };
// the box stands on the bed under the mount's turntable, half a cabinet ahead of BASS_BOX_SPEAKER, its rear face
const BOX_Z = BASS_BOX_MOUNT.pivot.z;
const FLOOR_Y = BASS_BOX_SPEAKER.y - CABINET.h / 2 - DISC.h - CRATE.h;
const CONE = { outerR: 0.19, innerR: 0.11, depth: 0.05, apartM: BASS_BOX_CONE_APART_M, proudM: 0.01 };
const CAP = { r: 0.07, h: 0.03 };
const STRIP = { w: 0.96, h: 0.025, d: 0.01 };
const TRIANGLE = { r: 0.09, d: 0.005 };
const BAR = { length: 0.55, r: 0.015, offM: 0.12 };
const GRIP = { r: 0.022, length: 0.1 };
const SEGMENTS = 16;
const COLOURS = { crate: 0x4a6a96, steel: 0x6b7078, cabinet: 0x1e1e20, cone: 0x3a3b3e, sign: 0xd4202a } as const;
const GLOW = 0.6; // the green's emissive intensity: it reads at dusk, not as a lamp

// shared shapes, kept for the page's life like the models' templates; no uv, so they share the model's shader programs
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const crateGeo = box(CRATE.w, CRATE.h, CRATE.d);
const cabinetGeo = box(CABINET.w, CABINET.h, CABINET.d);
const stripGeo = box(STRIP.w, STRIP.h, STRIP.d);
const discGeo = new THREE.CylinderGeometry(DISC.r, DISC.r, DISC.h, SEGMENTS);
// a cone's wide rim faces out of the cabinet: the cylinder's top, turned from +y to +z
const coneGeo = new THREE.CylinderGeometry(CONE.outerR, CONE.innerR, CONE.depth, SEGMENTS).rotateX(Math.PI / 2);
const capGeo = new THREE.CylinderGeometry(CAP.r, CAP.r, CAP.h, SEGMENTS).rotateX(Math.PI / 2);
// a three-sided cylinder is a triangle; turned to face the side, one corner up
const triangleGeo = new THREE.CylinderGeometry(TRIANGLE.r, TRIANGLE.r, TRIANGLE.d, 3).rotateZ(Math.PI / 2);
const barGeo = new THREE.CylinderGeometry(BAR.r, BAR.r, BAR.length, 8).rotateZ(Math.PI / 2);
const postGeo = new THREE.CylinderGeometry(BAR.r, BAR.r, BAR.offM, 8).rotateX(Math.PI / 2);
const gripGeo = new THREE.CylinderGeometry(GRIP.r, GRIP.r, GRIP.length, 8).rotateZ(Math.PI / 2);
for (const g of [crateGeo, cabinetGeo, stripGeo, discGeo, coneGeo, capGeo, triangleGeo, barGeo, postGeo, gripGeo])
  g.deleteAttribute('uv');

/** What stands on a model: the group and its materials. Per model root, so the loop looks nothing up by name. */
interface Built {
  group: THREE.Group;
  turret: THREE.Group;
  cones: THREE.Group;
  gunner: THREE.Object3D;
  materials: THREE.Material[];
}
const builtOn = new WeakMap<THREE.Object3D, Built>();

function remove(root: THREE.Object3D, materials: Set<THREE.Material>) {
  const built = builtOn.get(root);
  if (!built) return;
  built.group.removeFromParent();
  for (const m of built.materials) {
    materials.delete(m);
    m.dispose();
  }
  builtOn.delete(root);
}

const matte = (hex: number, name: string, metalness = 0) => {
  const m = new THREE.MeshStandardMaterial({ color: col(hex), roughness: 0.85, metalness });
  m.name = name;
  return m;
};

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = false;
  return m;
}

function build(): Built {
  const crate = matte(COLOURS.crate, 'bassbox_crate'),
    steel = matte(COLOURS.steel, 'bassbox_steel', 0.6),
    cabinet = matte(COLOURS.cabinet, 'bassbox_cabinet'),
    cone = matte(COLOURS.cone, 'bassbox_cone'),
    sign = matte(COLOURS.sign, 'bassbox_sign'),
    green = matte(0, 'bassbox_green');
  green.color = col(EPA_GREEN);
  green.emissive = col(EPA_GREEN);
  green.emissiveIntensity = GLOW;

  const group = new THREE.Group(),
    turret = new THREE.Group(),
    cones = new THREE.Group(),
    midY = DISC.h + CABINET.h / 2,
    rearZ = CABINET.d / 2,
    frontZ = -CABINET.d / 2;
  group.name = BOX_NODE;
  turret.name = TURRET_NODE;
  cones.name = CONES_NODE;
  group.position.set(0, FLOOR_Y, BOX_Z);
  group.add(mesh(crateGeo, crate, 0, CRATE.h / 2, 0));
  turret.position.set(0, CRATE.h, 0);
  group.add(turret);
  turret.add(mesh(discGeo, steel, 0, DISC.h / 2, 0), mesh(cabinetGeo, cabinet, 0, midY, 0));
  // the cones stand a little proud of the rear face, their caps proud of the cones
  cones.position.set(0, midY, rearZ);
  for (const side of [-1, 1])
    cones.add(
      mesh(coneGeo, cone, side * CONE.apartM, 0, CONE.proudM),
      mesh(capGeo, green, side * CONE.apartM, 0, CONE.proudM + CONE.depth / 2),
    );
  turret.add(cones, mesh(stripGeo, green, 0, DISC.h + STRIP.h, rearZ + STRIP.d / 2));
  for (const side of [-1, 1]) turret.add(mesh(triangleGeo, sign, side * (CABINET.w / 2 + TRIANGLE.d / 2), midY, 0));
  // the handlebar, on two posts off the front face, its grips at the ends
  const barZ = frontZ - BAR.offM;
  turret.add(mesh(barGeo, steel, 0, midY, barZ));
  for (const side of [-1, 1])
    turret.add(
      mesh(postGeo, steel, side * (BAR.length / 2 - GRIP.length), midY, frontZ - BAR.offM / 2),
      mesh(gripGeo, green, side * (BAR.length / 2 + GRIP.length / 2), midY, barZ),
    );
  // on the bed's floor, under the turret's crate; facing +z, as the cast does, which is the box
  const gunner = new THREE.Object3D();
  gunner.name = GUNNER_NODE;
  gunner.position.set(0, -CRATE.h, -BASS_BOX_GUNNER_M); // behind the handlebar, its grips at barZ
  turret.add(gunner);
  return { group, turret, cones, gunner, materials: [crate, steel, cabinet, cone, sign, green] };
}

// what stands on a car's model, given the model's root or the car's group that holds it
function builtOnCar(car: THREE.Object3D): Built | null {
  const own = builtOn.get(car);
  if (own) return own;
  for (const child of car.children) {
    const built = builtOn.get(child);
    if (built) return built;
  }
  return null;
}

/**
 * The cones of the box on a car's model, given the model's root or the car's group that holds it, null while it wears
 * none. Asked again each frame: the box is built anew when the car's parts change, and the old one is gone. So are the
 * turret and the gunner's spot below.
 */
export const bassBoxCones = (car: THREE.Object3D): THREE.Object3D | null => builtOnCar(car)?.cones ?? null;

/** The box's turret, which turns as the car's `turretYaw` says. */
export const bassBoxTurret = (car: THREE.Object3D): THREE.Object3D | null => builtOnCar(car)?.turret ?? null;

/** Where the gunner stands on the bed, facing the box along its +z. */
export const bassBoxGunnerSpot = (car: THREE.Object3D): THREE.Object3D | null => builtOnCar(car)?.gunner ?? null;

export const BASS_BOX_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    remove(root, materials);
    const body = root.getObjectByName(BODY_NODE);
    if (!body || id !== BASS_BOX_OPTIONS.GANG) return;
    const built = build();
    for (const m of built.materials) materials.add(m); // the car frees them with its own
    builtOn.set(root, built);
    body.add(built.group);
  },
};
