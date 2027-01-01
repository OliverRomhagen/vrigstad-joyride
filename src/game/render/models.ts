// The low-poly models: merged box and extruded geometry, the procedural cars and tractor, people, and the soft blob shadow under them.
// Moved from src/game/main.ts (#177); main.ts hands these to the modules that build the cars, people, cats and places.
import * as THREE from 'three';
import { DEFAULT_HAIR, SKIN } from '#game/appearance-colours';
import { type BoxPart, TAPER_AXIS } from '#game/box-part';
import { hasLamps } from '#game/car-lamps';
import type { Appearance } from '#game/sim/appearance';
import { isMetallicPaint, takesDecal, WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import { type CarType, Locomotion, specFor, VEHICLE_SPECS } from '#game/sim/vehicle-spec';
import { col } from '#world/three-legacy';
import { extrude } from './extrude';
import { INK_FLAG } from './ink-flag';
import { lookBody } from './look-body';
import { METALLIC_FINISH, setFlakes } from './paint-flakes';
import {
  atElbow,
  BOX_PERSON,
  BodyPartName,
  type BodyPlan,
  ELBOW_M,
  type Paint,
  paintedBoxes,
  partOf,
  SWIMMER,
} from './person-body';

/** One part of a model: a geometry and its sRGB colour; the colour attribute is left out when the parts have none. */
type Part = [geometry: THREE.BufferGeometry, colour?: string];
type Profile = {
  body: number[][];
  glass: number[][];
  roof: number[][];
  w: number;
  gw: number;
  wz: number[];
  len: number;
  extra?: (c: string) => BoxPart[];
  wheelK?: number; // its wheels' size, as a multiple of a car's
};
/**
 * A person's mesh: the legs (and the player's arms) swing as they walk. Each arm's forearm (person-body.ts's atElbow) bends
 * at its elbow, and carries a hand: a frame that is the arm's own while the elbow is straight, so what is held in it is
 * placed down the arm from the shoulder, in the arm's units, and goes with the hand when the elbow bends.
 */
export type Person = THREE.Group & {
  body: THREE.Mesh;
  legs: THREE.Mesh[];
  blob: THREE.Mesh;
  arms?: THREE.Mesh[];
  forearms?: THREE.Mesh[];
  hands?: THREE.Object3D[];
};

/** An arm's two geometries, its upper arm's and its forearm's, from its boxes at its shoulder (person-body.ts's atElbow). */
export function armGeometry(arm: readonly BoxPart[]): [upper: THREE.BufferGeometry, forearm: THREE.BufferGeometry] {
  const { upper, forearm } = atElbow(arm);
  return [boxGeo(upper), boxGeo(forearm)];
}

/** Gives `g` its two arms of `geometry`, left then right, swinging from `pivots` (m), with their forearms and hands. */
export function addArms(
  g: Person,
  [upper, lower]: readonly [THREE.BufferGeometry, THREE.BufferGeometry],
  pivots: readonly (readonly [x: number, y: number, z: number])[],
  castsShadow: boolean,
) {
  g.arms = [];
  g.forearms = [];
  g.hands = [];
  for (const pivot of pivots) {
    const arm = new THREE.Mesh(upper, paintMat),
      forearm = new THREE.Mesh(lower, paintMat),
      hand = new THREE.Object3D();
    arm.position.set(...pivot);
    forearm.position.y = -ELBOW_M;
    hand.position.y = ELBOW_M; // back up to the shoulder: the arm's own frame, while the elbow is straight
    arm.castShadow = forearm.castShadow = castsShadow;
    forearm.add(hand);
    arm.add(forearm);
    g.add(arm);
    g.arms.push(arm);
    g.forearms.push(forearm);
    g.hands.push(hand);
  }
}

// soft round shadow under cars, people and trees, so nothing looks pasted onto the ground; drawn on first use, not as
// this file loads (#2575), so a module reaching it in Node needs no DOM
let blobCanvas: HTMLCanvasElement | undefined, blobMaterial: THREE.MeshBasicMaterial | undefined;
export function blobTex() {
  if (blobCanvas) return blobCanvas;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d')!,
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,.9)');
  g.addColorStop(0.5, 'rgba(0,0,0,.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  blobCanvas = cv;
  return cv;
}
// the one material every blob shares, made with the canvas
const blobMat = () =>
    (blobMaterial ??= new THREE.MeshBasicMaterial({
      color: 0x000000,
      map: new THREE.CanvasTexture(blobTex()),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -6,
    })),
  blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
// a blob lies this far above what it's on (m), and is drawn after it
const BLOB_Y_M = 0.06,
  BLOB_ORDER = 3,
  PERSON_BLOB_M = 0.9; // the blob under a person, this wide and long (m)
/**
 * The blob shadow's plane, material, height and draw order, and the size of a person's blob, for a crowd that draws
 * everyone's blob as one instanced mesh (instanced-crowd.ts)
 */
export const blobParts = {
  geometry: blobGeo,
  get material() {
    return blobMat();
  },
  y: BLOB_Y_M,
  renderOrder: BLOB_ORDER,
  personBlobM: PERSON_BLOB_M,
};
export function blob(parent: THREE.Object3D, w: number, l: number) {
  const m = new THREE.Mesh(blobGeo, blobMat());
  m.scale.set(w, 1, l);
  m.position.y = BLOB_Y_M;
  m.renderOrder = BLOB_ORDER;
  parent.add(m);
  return m;
}

// one geometry from [geometry, sRGB colour] parts; the colour attribute is left out when the parts have no colour
export function mergeGeo(parts: Part[]) {
  const pos: number[] = [],
    nor: number[] = [],
    cs: number[] = [],
    c = new THREE.Color();
  for (const [g0, hex] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0,
      a = g.attributes.position.array,
      n = g.attributes.normal.array;
    if (hex) c.set(hex).convertSRGBToLinear();
    for (let i = 0; i < a.length; i += 3) {
      pos.push(a[i], a[i + 1], a[i + 2]);
      nor.push(n[i], n[i + 1], n[i + 2]);
      if (hex) cs.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (cs.length) g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  return g;
}
export const boxPart = (p: BoxPart): Part => [boxShape(p).translate(p[3], p[4], p[5]), p[6]]; // [sx, sy, sz, x, y, z, colour, taper?]
// a part's box at the origin, narrowed towards its taper's tip face and that face shifted (src/game/box-part.ts). Each of
// the box's faces has its own four corners, so a face stays flat (its tip edge is parallel to its base edge) and the normals
// worked out again from the moved corners stay flat, one per face, for the cel shading and the ink
function boxShape([sx, sy, sz, , , , , taper]: BoxPart): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  if (!taper) return g;
  const [axis, sign] = TAPER_AXIS[taper.to],
    [a, b] = [0, 1, 2].filter(i => i !== axis) as [number, number],
    pos = g.attributes.position,
    v = new Float64Array(3),
    lean = [...(taper.lean ?? [0, 0, 0])];
  lean[axis] = 0; // across its length only: along it, past the base, the box would turn inside out
  for (let i = 0; i < pos.count; i++) {
    v[0] = pos.getX(i);
    v[1] = pos.getY(i);
    v[2] = pos.getZ(i);
    if (v[axis]! * sign <= 0) continue; // the base face's corners stay
    v[a] = v[a]! * taper.tip[0];
    v[b] = v[b]! * taper.tip[1];
    pos.setXYZ(i, v[0]! + lean[0], v[1]! + lean[1], v[2]! + lean[2]);
  }
  g.computeVertexNormals();
  return g;
}
export const boxGeo = (parts: BoxPart[]) => mergeGeo(parts.map(boxPart));
export const paintMat = new THREE.MeshLambertMaterial({ vertexColors: true });
export const carMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: col(0x555555) }); // glossy paint and glass
// a stand-in in a metallic paint: its painted parts (paintGroups) shine and sparkle as a model's paint does, through this second
// material; shared by every such stand-in, as the colour is in the geometry
const metallicCarMat = new THREE.MeshStandardMaterial({ vertexColors: true, ...METALLIC_FINISH });
setFlakes(metallicCarMat, true);
/** The material a stand-in in this paint wears: the glossy one, or for a metallic paint the glossy one and the metallic one by group. */
export const carMatFor = (paint: string): THREE.Material | THREE.Material[] =>
  isMetallicPaint(paint) ? [carMat, metallicCarMat] : carMat;
export const GLASS = '#26323a';
const TYRE = '#1c1c1c';
const lamps = (z: number): BoxPart[] => [
  [0.34, 0.16, 0.06, -0.6, 0.72, -z, '#fff6c8'],
  [0.34, 0.16, 0.06, 0.6, 0.72, -z, '#fff6c8'],
  [0.34, 0.16, 0.06, -0.6, 0.72, z, '#c8261c'],
  [0.34, 0.16, 0.06, 0.6, 0.72, z, '#c8261c'],
];
// car bodies: a bevelled side profile, round wheels and big black bumpers
const VOLVO_BODY = [
  [-2.4, 0.36],
  [2.4, 0.36],
  [2.4, 0.98],
  [-0.9, 0.98],
  [-2.4, 0.9],
];
export const PROFILES: Record<string, Profile> = {
  volvo: {
    body: VOLVO_BODY,
    glass: [
      [-0.9, 0.97],
      [2.1, 0.97],
      [1.95, 1.48],
      [-0.35, 1.48],
    ],
    roof: [
      [-0.35, 1.47],
      [1.95, 1.47],
      [1.93, 1.54],
      [-0.33, 1.54],
    ],
    w: 1.74,
    gw: 1.56,
    wz: [-1.5, 1.45],
    len: 4.8,
  },
  saab: {
    body: [
      [-2.3, 0.34],
      [2.3, 0.34],
      [2.3, 0.95],
      [-0.8, 0.92],
      [-2.3, 0.84],
    ],
    glass: [
      [-0.8, 0.91],
      [2.15, 0.91],
      [2.1, 1.02],
      [0.75, 1.4],
      [-0.3, 1.4],
    ],
    roof: [
      [-0.3, 1.39],
      [0.75, 1.39],
      [0.73, 1.45],
      [-0.28, 1.45],
    ],
    w: 1.7,
    gw: 1.5,
    wz: [-1.45, 1.35],
    len: 4.6,
  },
  epa: {
    body: VOLVO_BODY,
    glass: [
      [-1.1, 0.97],
      [0.4, 0.97],
      [0.35, 1.5],
      [-0.7, 1.5],
    ],
    roof: [
      [-0.7, 1.49],
      [0.35, 1.49],
      [0.33, 1.56],
      [-0.68, 1.56],
    ],
    w: 1.74,
    gw: 1.56,
    wz: [-1.5, 1.4],
    len: 4.8,
    extra: c => [
      [1.74, 0.3, 0.08, 0, 1.1, 2.3, c],
      [0.08, 0.3, 1.8, -0.83, 1.1, 1.4, c],
      [0.08, 0.3, 1.8, 0.83, 1.1, 1.4, c],
      [0.5, 0.44, 0.05, 0, 1.2, 2.37, '#ff7a1a'],
    ],
  },
};
// the bus, until its model loads or out of its range: a white box with a band of windows and the red skirt
PROFILES.buss = {
  body: [
    [-7.42, 0.3],
    [7.42, 0.3],
    [7.42, 1.85],
    [-7.3, 1.85],
  ],
  glass: [
    [-7.3, 1.84],
    [7.42, 1.84],
    [7.42, 3.1],
    [-6.95, 3.1],
  ],
  roof: [
    [-6.95, 3.09],
    [7.42, 3.09],
    [7.3, 3.4],
    [-6.8, 3.4],
  ],
  w: 2.55,
  gw: 2.5,
  wz: [-4.54, 2.72, 4.31],
  len: 14.85,
  wheelK: 1.6,
  extra: () => [[2.72, 0.2, 14.7, 0, 0.4, 0, '#d72136']],
};
PROFILES.polis = Object.assign({}, PROFILES.volvo, {
  extra: (): BoxPart[] => [
    [1.78, 0.2, 3.2, 0, 0.7, 0.2, '#1f4fa3'],
    [1.79, 0.08, 3.2, 0, 0.56, 0.2, '#f2d21f'],
  ],
});
const tyreGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16).rotateZ(Math.PI / 2),
  hubGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.26, 10).rotateZ(Math.PI / 2);
export const TRACTOR_CAB = {
  glass: [
    [0.05, 1.38],
    [1.45, 1.38],
    [1.45, 2.62],
    [0.25, 2.62],
    [0.05, 2.3],
  ],
  gw: 1.35,
};
// tractor: big rear wheels, small front wheels, a sloped bonnet and a glass cab (same size as the old box model)
function softTractor(c: string) {
  const parts: Part[] = [
    [
      extrude(
        [
          [-2.15, 0.78],
          [0.35, 0.78],
          [0.35, 1.52],
          [-1.85, 1.52],
          [-2.15, 1.3],
        ],
        0.95,
        0.08,
      ),
      c,
    ],
    [extrude(TRACTOR_CAB.glass, TRACTOR_CAB.gw, 0.05), GLASS],
    [
      extrude(
        [
          [-0.02, 2.6],
          [1.52, 2.6],
          [1.52, 2.72],
          [-0.02, 2.72],
        ],
        1.45,
        0.04,
      ),
      c,
    ],
    [new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8).translate(0.3, 1.85, -1.6), '#333'],
  ];
  for (const x of [-1, 1]) {
    parts.push(
      [new THREE.CylinderGeometry(0.8, 0.8, 0.5, 20).rotateZ(Math.PI / 2).translate(x * 0.95, 0.8, 0.9), TYRE],
      [new THREE.CylinderGeometry(0.42, 0.42, 0.52, 12).rotateZ(Math.PI / 2).translate(x * 0.95, 0.8, 0.9), c],
      [new THREE.CylinderGeometry(0.45, 0.45, 0.32, 16).rotateZ(Math.PI / 2).translate(x * 0.75, 0.45, -1.5), TYRE],
      [new THREE.CylinderGeometry(0.22, 0.22, 0.34, 10).rotateZ(Math.PI / 2).translate(x * 0.75, 0.45, -1.5), c],
    );
  }
  return mergeGeo(parts);
}
function softCar(t: CarType, c: string) {
  if (t === 'traktor') return softTractor(c);
  if (specFor(t).twoWheel) return bikeGeo(c);
  if (specFor(t).locomotion === Locomotion.WATER) return jetskiGeo(c); // before the saddle: it has one too
  if (specFor(t).saddle) return mopedGeo(c);
  if (specFor(t).toy) return rcCarGeo(c);
  const P = PROFILES[t];
  const parts: Part[] = [
    [extrude(P.body, P.w, 0.07), c],
    [extrude(P.glass, P.gw, 0.05), GLASS],
    [extrude(P.roof, P.gw + 0.04, 0.03), c],
  ];
  const k = P.wheelK ?? 1;
  for (const x of [-0.8, 0.8])
    for (const z of P.wz)
      for (const [geo, paint] of [
        [tyreGeo, TYRE],
        [hubGeo, '#a3a39e'],
      ] as const)
        parts.push([
          geo
            .clone()
            .scale(k, k, k)
            .translate(x * k, 0.32 * k, z),
          paint,
        ]);
  for (const z of [-1, 1]) parts.push(boxPart([P.w + 0.1, 0.17, 0.18, 0, 0.5, z * (P.len / 2 + 0.05), '#2b2b2b']));
  for (const p of [...lamps(P.len / 2 + 0.07), ...(P.extra ? P.extra(c) : [])]) parts.push(boxPart(p));
  return mergeGeo(parts);
}
// A motocross bike about 2.1 m long (nose at -z, as the cars), with `c` on its tank: the stand-in until the Husqvarna's model
// loads, or out of its range. Its seat, bars and pegs are where the model's are, as your body rides on either (render/bike-rider.ts).
function bikeGeo(c: string) {
  const cyl = (r: number, w: number, y: number, z: number): THREE.BufferGeometry =>
    new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2).translate(0, y, z);
  const parts: Part[] = [
    [cyl(0.34, 0.12, 0.34, -0.74), TYRE], // front wheel
    [cyl(0.34, 0.14, 0.34, 0.74), TYRE], // rear wheel
    boxPart([0.26, 0.2, 0.4, 0, 0.96, -0.12, c]), // tank
    boxPart([0.26, 0.08, 0.6, 0, 1.03, 0.38, '#1c3a8c']), // seat
    boxPart([0.3, 0.3, 0.3, 0, 0.55, 0, '#8a8f93']), // engine
    boxPart([0.06, 0.9, 0.06, 0, 0.75, -0.55, '#8a8f93']), // forks
    boxPart([0.76, 0.04, 0.04, 0, 1.22, -0.19, '#2b2b2b']), // handlebar
    boxPart([0.5, 0.03, 0.05, 0, 0.4, 0.08, '#8a8f93']), // footpegs
  ];
  return mergeGeo(parts);
}
// The cargo moped, 2.1 m (nose at -z, as the cars), with `c` on its frame: the stand-in until its model loads, or out of
// its range. Its saddle, bars and pedals are where the model's are, as your body rides on it (render/bike-rider.ts).
function mopedGeo(c: string) {
  const wheel = (x: number, z: number, r: number): Part => [
    new THREE.CylinderGeometry(r, r, 0.08, 14).rotateZ(Math.PI / 2).translate(x, r, z),
    TYRE,
  ];
  return mergeGeo([
    wheel(-0.374, -0.58, 0.203),
    wheel(0.374, -0.58, 0.203),
    wheel(0, 0.68, 0.254),
    boxPart([0.97, 0.12, 0.97, 0, 0.53, -0.62, c]), // load bed
    boxPart([0.06, 0.06, 1.3, 0, 0.33, 0.05, c]), // frame
    boxPart([0.2, 0.2, 0.3, 0, 0.23, 0.26, '#8a8f93']), // engine
    boxPart([0.2, 0.18, 0.35, 0, 0.61, 0.09, c]), // tank
    boxPart([0.2, 0.06, 0.3, 0, 0.82, 0.5, '#1c1a19']), // saddle
    boxPart([0.04, 0.6, 0.04, 0, 0.7, -0.04, '#8a8f93']), // steering shaft
    boxPart([0.66, 0.03, 0.04, 0, 1.06, 0, '#2b2b2b']), // handlebar
  ]);
}
// A hire jetski about 3.1 m long (nose at -z, as the cars), floating with its waterline at y = 0 (#2786): a hull in `c`
// with a dark keel band, a raised hood over the nose, a saddle, the steering column and its bars, footwells either side
// of the seat and a swim platform at the stern. Its saddle, bars and footwells are where its spec's seat puts your body.
const JETSKI_HULL = [
  [-1.55, 0.3],
  [-1.05, -0.1],
  [1.5, -0.12],
  [1.55, 0.32],
  [-0.5, 0.36],
  [-0.95, 0.58],
  [-1.45, 0.42],
];
const JETSKI_KEEL = [
  [-1.08, -0.1],
  [1.5, -0.12],
  [1.52, 0.05],
  [-1.22, 0.08],
];
const JETSKI_SEAT = [
  [-0.35, 0.36],
  [0.95, 0.36],
  [0.95, 0.62],
  [-0.3, 0.7],
];
function jetskiGeo(c: string) {
  const parts: Part[] = [
    [extrude(JETSKI_HULL, 1.1, 0.12), c],
    [extrude(JETSKI_KEEL, 1.14, 0.06), '#2b2f3a'],
    [extrude(JETSKI_SEAT, 0.46, 0.08), '#1c1a19'],
    boxPart([0.24, 0.32, 0.26, 0, 0.74, -0.6, c]), // steering column
    boxPart([0.78, 0.05, 0.05, 0, 0.98, -0.6, '#2b2b2b']), // handlebar
    boxPart([0.12, 0.06, 0.07, -0.4, 0.98, -0.6, '#1c1a19']), // grips
    boxPart([0.12, 0.06, 0.07, 0.4, 0.98, -0.6, '#1c1a19']),
    boxPart([0.26, 0.03, 1.2, -0.42, 0.37, 0.3, '#3a3f45']), // footwells
    boxPart([0.26, 0.03, 1.2, 0.42, 0.37, 0.3, '#3a3f45']),
    boxPart([1.0, 0.04, 0.35, 0, 0.33, 1.38, '#3a3f45']), // swim platform
  ];
  return mergeGeo(parts);
}
// A 1:10 radio-controlled buggy, 0.46 m long (nose at -z, as the cars), with `c` on its shell (#703): chunky
// tyres sticking out past a low chassis, a cab-forward shell, a wing on struts over the rear axle and the aerial.
function rcCarGeo(c: string) {
  const wheel = (x: number, z: number, r: number): Part[] => [
    [new THREE.CylinderGeometry(r, r, 0.05, 14).rotateZ(Math.PI / 2).translate(x, r, z), TYRE],
    [new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.052, 10).rotateZ(Math.PI / 2).translate(x, r, z), '#e8e8e2'],
  ];
  const parts: Part[] = [
    ...wheel(-0.125, -0.14, 0.055),
    ...wheel(0.125, -0.14, 0.055),
    ...wheel(-0.125, 0.14, 0.062),
    ...wheel(0.125, 0.14, 0.062),
    boxPart([0.16, 0.018, 0.42, 0, 0.035, 0, '#2b2b2b']), // chassis plate
    boxPart([0.2, 0.012, 0.012, 0, 0.075, -0.14, '#8a8f93']), // front and rear axles
    boxPart([0.2, 0.012, 0.012, 0, 0.075, 0.14, '#8a8f93']),
    boxPart([0.17, 0.055, 0.24, 0, 0.075, -0.01, c]), // shell
    boxPart([0.15, 0.035, 0.12, 0, 0.12, 0.03, c]), // its roof, the cab forward of the wing
    boxPart([0.13, 0.03, 0.06, 0, 0.115, -0.06, '#1a2430']), // windscreen
    boxPart([0.19, 0.022, 0.03, 0, 0.04, -0.225, '#2b2b2b']), // front bumper
    boxPart([0.012, 0.06, 0.012, -0.06, 0.13, 0.17, '#2b2b2b']), // wing struts
    boxPart([0.012, 0.06, 0.012, 0.06, 0.13, 0.17, '#2b2b2b']),
    boxPart([0.25, 0.008, 0.07, 0, 0.165, 0.18, c]), // wing
    boxPart([0.006, 0.2, 0.006, 0.055, 0.2, 0.09, '#18181a']), // aerial
  ];
  return mergeGeo(parts);
}
/**
 * The procedural car's two rear (`end` 1) or head (`end` -1) lamps, a hair proud of the ones baked into its body, so they
 * can be lit over them (#304): shared by type. Null for a type without lamps (hasLamps).
 */
export const lampGeo = (t: CarType, end: 1 | -1) => {
  const P = PROFILES[t];
  if (!hasLamps(t) || !P) return null;
  const z = end * (P.len / 2 + 0.105); // just outside the baked lamps' faces, at len / 2 + 0.07 + 0.03
  return cached('lamps:' + t + end, () =>
    boxGeo([
      [0.36, 0.18, 0.01, -0.6, 0.72, z, '#ffffff'],
      [0.36, 0.18, 0.01, 0.6, 0.72, z, '#ffffff'],
    ]),
  );
};
export const geoCache: Record<string, THREE.BufferGeometry> = {};
// the geometry under `key`, made the first time it is asked for
export const cached = (key: string, make: () => THREE.BufferGeometry) => {
  geoCache[key] ||= make();
  return geoCache[key];
};
// an arm's two geometries, kept under `key` as cached keeps one
const cachedArm = (key: string, make: () => [THREE.BufferGeometry, THREE.BufferGeometry]) => {
  const upper = key + ':upper',
    forearm = key + ':forearm';
  if (!geoCache[upper] || !geoCache[forearm]) [geoCache[upper], geoCache[forearm]] = make();
  return [geoCache[upper], geoCache[forearm]] as const;
};
// the paints cars come in and the ones on his list: their stand-in bodies are shared through geoCache. A colour mixed to order
// (#1044) gets a body of its own, which its car disposes when it changes colour or goes (CarMeshes): a drag across the colour
// wheel tries on a new colour every frame, and caching each one would keep them all
const SHARED_PAINTS = new Set<string>([
  ...Object.values(VEHICLE_SPECS).flatMap(s => s.cols),
  ...WORKSHOP_PAINTS.map(p => p.paint),
]);
/** The stand-in body in this paint is shared by every car in it, so no car disposes it. */
export const sharesCarGeo = (paint: string) => SHARED_PAINTS.has(paint);
const makeCarGeo = (t: CarType, c: string) => (isMetallicPaint(c) ? paintGroups(softCar(t, c), c) : softCar(t, c));
export const carGeo = (t: CarType, c: string) =>
  sharesCarGeo(c) ? cached(t + c, () => makeCarGeo(t, c)) : makeCarGeo(t, c);
// splits a merged stand-in into groups by colour: its parts in `paint` take material 1 (carMatFor's metallic one), the rest 0
function paintGroups(g: THREE.BufferGeometry, paint: string) {
  const colours = g.attributes.color!,
    p = new THREE.Color(paint).convertSRGBToLinear(),
    isPaint = (i: number) =>
      Math.abs(colours.getX(i) - p.r) + Math.abs(colours.getY(i) - p.g) + Math.abs(colours.getZ(i) - p.b) < 1e-4;
  let start = 0;
  for (
    let i = 3;
    i <= colours.count;
    i += 3 // a triangle at a time: mergeGeo leaves the geometry non-indexed
  )
    if (i === colours.count || isPaint(i) !== isPaint(start)) {
      g.addGroup(start, i - start, isPaint(start) ? 1 : 0);
      start = i;
    }
  return g;
}
/** The procedural car's painted panels only, with no glass, wheels or lamps, to project decals onto (render/paint-decals.ts); null for the tractor, which has none of its own. */
export const carShellGeo = (t: string) =>
  !takesDecal(t) || !PROFILES[t]
    ? null
    : cached('shell:' + t, () => {
        const P = PROFILES[t]!;
        return mergeGeo([
          [extrude(P.body, P.w, 0.07), '#ffffff'],
          [extrude(P.roof, P.gw + 0.04, 0.03), '#ffffff'],
        ]);
      });
export const BAR_BLUE = col(0x2f6bff),
  BAR_RED = col(0xff3b30);
export const barMat = new THREE.MeshBasicMaterial({ color: BAR_BLUE.clone() }),
  barGeo = new THREE.BoxGeometry(1.1, 0.16, 0.3);
/** The player's own box person, before the character builder dresses it: in main.ts, and standing in for you (stand-in.ts). */
export const playerPerson = () => personParts('#f2c230', '#2b3a55', null, true, true);

/** A box person (person-body.ts) in these clothes, with the legs apart to swing, and the arms too where `arms` asks. */
export function personParts(shirt: string, pants: string, hair?: string | null, arms?: boolean, castsShadow = false) {
  // arms: separate meshes that swing from the shoulder, each with a forearm that bends at the elbow (four more draw calls,
  // so only the player, the arena's fighters and the other players in a room have them)
  const paint: Paint = { shirt, pants, hair: hair || DEFAULT_HAIR, skin: SKIN },
    armParts = [partOf(BOX_PERSON, BodyPartName.LEFT_ARM), partOf(BOX_PERSON, BodyPartName.RIGHT_ARM)];
  const bk = shirt + paint.hair + (arms ? '+arms' : ''),
    body = cached(bk, () =>
      // the body, with the arms merged in at their shoulders where they don't swing on their own
      boxGeo(paintedBoxes([partOf(BOX_PERSON, BodyPartName.BODY), ...(arms ? [] : armParts)], paint, false)),
    );
  const legPart = partOf(BOX_PERSON, BodyPartName.LEFT_LEG),
    leg = cached(pants, () => boxGeo(paintedBoxes([legPart], paint))); // both legs are the same box
  const g = new THREE.Group() as Person,
    b = new THREE.Mesh(body, paintMat),
    l = new THREE.Mesh(leg, paintMat),
    r = new THREE.Mesh(leg, paintMat);
  l.position.set(...legPart.pivot);
  r.position.set(...partOf(BOX_PERSON, BodyPartName.RIGHT_LEG).pivot);
  // everyone has the blob; a real shadow only where asked (the player): without the pedestrians' and cats', the
  // shadow pass at Torget went from 278 draw calls to 163 (#425)
  b.castShadow = l.castShadow = r.castShadow = castsShadow;
  g.add(b, l, r);
  g.body = b;
  g.legs = [l, r];
  g.blob = blob(g, PERSON_BLOB_M, PERSON_BLOB_M);
  g.userData[INK_FLAG] = true; // inked in the toon style, like the cars and houses
  if (arms)
    addArms(
      g,
      cachedArm('arm' + shirt, () => armGeometry(paintedBoxes([armParts[0]], paint))),
      armParts.map(part => part.pivot),
      castsShadow,
    );
  return g;
}

/** A box person in swimwear (#2602, SWIMMER in person-body.ts): personParts' model, with the swimmer's boxes on its meshes. */
export function swimmerParts(shirt: string, pants: string, hair: string) {
  const p = personParts(shirt, pants, hair),
    paint: Paint = { shirt, pants, hair, skin: SKIN };
  p.body.geometry = cached('swim:' + shirt + hair, () =>
    boxGeo(paintedBoxes([partOf(SWIMMER, BodyPartName.BODY), ...armsOf(SWIMMER)], paint, false)),
  );
  const leg = cached('swim:' + pants, () => boxGeo(paintedBoxes([partOf(SWIMMER, BodyPartName.LEFT_LEG)], paint)));
  for (const l of p.legs) l.geometry = leg;
  return p;
}

/**
 * Dresses a box person in a look from the character builder (#18, render/look-body.ts): new boxes on the same meshes, so
 * its pose, its shadow and anything held in its hand stay as they are. `face` puts a face on it (?lab=characters).
 */
export function dressPerson(p: Person, look: Appearance, face: boolean) {
  const { plan, paint, widthK } = lookBody(look, face),
    key = 'look:' + Object.values(look).join(',') + (face ? ':face' : ''); // the look's options name its boxes and colours
  p.body.geometry = cached(key + (p.arms ? ':body' : ':body-arms'), () =>
    boxGeo(paintedBoxes([partOf(plan, BodyPartName.BODY), ...(p.arms ? [] : armsOf(plan))], paint, false)),
  );
  const leg = cached(key + ':leg', () => boxGeo(paintedBoxes([partOf(plan, BodyPartName.LEFT_LEG)], paint)));
  for (const l of p.legs) l.geometry = leg;
  if (p.arms) {
    const [upper, forearm] = cachedArm(key + ':arm', () =>
      armGeometry(paintedBoxes([partOf(plan, BodyPartName.LEFT_ARM)], paint)),
    );
    for (const a of p.arms) a.geometry = upper;
    for (const f of p.forearms ?? []) f.geometry = forearm;
  }
  // the build's width: the body and legs are drawn wider or narrower, and the arms move out with them but keep their own
  // size, so a gun in a hand is never stretched or sheared
  p.body.scale.x = widthK;
  p.legs.forEach((l, i) => {
    l.scale.x = widthK;
    l.position.x = partOf(BOX_PERSON, i ? BodyPartName.RIGHT_LEG : BodyPartName.LEFT_LEG).pivot[0] * widthK;
  });
  p.arms?.forEach((a, i) => {
    a.position.x = partOf(BOX_PERSON, i ? BodyPartName.RIGHT_ARM : BodyPartName.LEFT_ARM).pivot[0] * widthK;
  });
}
const armsOf = (plan: BodyPlan) => [partOf(plan, BodyPartName.LEFT_ARM), partOf(plan, BodyPartName.RIGHT_ARM)];
