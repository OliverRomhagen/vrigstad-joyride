// Kaparen's crosser (?character=kaparen, #1484): the motocross bike as he rebuilt it off Plåt-Pelle's scrap heap
// (docs/plans/npc-drafts/kaparen.md). The Husqvarna's livery is modelled part by part (bakedPaint in vehicle-registry.ts),
// so no respray reaches it: this repaints its materials once, as its model loads. Its white plastics in blocky camo, the
// frame, rims and seat blacked out, and on top a bash plate, hand guards, two lamps on the number plate, saddlebags, a
// bedroll and a jerrycan, and the crew's skull and crossbones on a speedway whip.
// The bike's frame: -z forward, +x to its right, y up from where its wheels touch, as the model is.
import * as THREE from 'three';
import { type BoxPart, quarterTurnedTaper, withTaper } from '#game/box-part';
import { col } from '#world/three-legacy';
import {
  BLACKENED,
  BONE,
  CAMO_BLACK,
  CAMO_DARK,
  CAMO_OLIVE,
  CAMO_STONE,
  jollyRoger,
  TWINE,
  VEST,
} from './kaparen-body';
import { boxGeo, paintMat } from './models';
import { STEERING_NODE, vehicleDefinition } from './vehicle-registry';

const CAMO_PAINTS = [CAMO_OLIVE, CAMO_DARK, CAMO_STONE, CAMO_BLACK];
const CAMO_CELL_M = 0.09; // the camo comes in blocks this size, as his cape's patches do
const Repaint = { CAMO: 'camo' } as const;
// what each of the model's materials becomes, by the words in its name (tools/vehicles/husqvarna_250cr.py): a colour,
// or camo. A material none of these names keeps its colour: the engine, the chrome, the tyres.
const REPAINT: readonly (readonly [RegExp, string])[] = [
  [/white plastic|plate white/, Repaint.CAMO],
  [/frame/, '#2e302c'],
  [/seat/, '#2b2722'],
  [/rim/, '#2f3032'],
  [/tank stripe yellow|plate ring|spring/, BONE],
  [/tank stripe blue/, BLACKENED],
];

// a hash of the cell a point is in, 0 to 1: the same blocks on every load
function cellHash(x: number, y: number, z: number) {
  const c = (v: number) => Math.floor(v / CAMO_CELL_M),
    n = Math.sin(c(x) * 127.1 + c(y) * 311.7 + c(z) * 74.7) * 43758.5;
  return n - Math.floor(n);
}
// each triangle one camo colour, from the cell its middle is in, painted into the vertex colours: no texture, so it
// draws through the toon pass and the ink as every box model's colours do
function camo(source: THREE.BufferGeometry) {
  const g = source.index ? source.toNonIndexed() : source.clone(),
    pos = g.attributes.position!,
    colours = new Float32Array(pos.count * 3),
    paints = CAMO_PAINTS.map(c => col(c));
  for (let i = 0; i + 2 < pos.count; i += 3) {
    const mid = (axis: 'getX' | 'getY' | 'getZ') => (pos[axis](i) + pos[axis](i + 1) + pos[axis](i + 2)) / 3,
      c = paints[Math.floor(cellHash(mid('getX'), mid('getY'), mid('getZ')) * paints.length)]!;
    for (let k = 0; k < 3; k++) colours.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

// on the sprung body, so they roll and pitch with it
const EXTRAS: BoxPart[] = [
  [0.2, 0.02, 0.5, 0, 0.39, 0.02, '#5a5d58'], // a bash plate on the engine's skid plate, above the ground clearance
  ...[-1, 1].map((s): BoxPart => [0.09, 0.22, 0.34, s * 0.23, 0.82, 0.5, VEST]), // leather saddlebags
  [0.5, 0.16, 0.16, 0, 1.06, 0.78, CAMO_OLIVE], // a bedroll across the back,
  ...[-0.14, 0.14].map((x): BoxPart => [0.03, 0.17, 0.17, x, 1.06, 0.78, TWINE]), // tied with baler twine
  [0.1, 0.26, 0.18, -0.3, 0.86, 0.05, '#4f5a3a'], // a jerrycan on the left, in the hunting club's green
  [0.03, 0.04, 0.1, -0.3, 1.01, 0.05, BLACKENED],
];
// hand guards, on the bars so they turn with them: out past the grips and a little ahead of them (the bike's frame;
// the grips are at x ±0.34, y 1.222, z -0.19, as bike-rider.ts holds them)
const HAND_GUARDS: BoxPart[] = [-1, 1].map((s): BoxPart => [0.04, 0.07, 0.14, s * 0.43, 1.23, -0.29, CAMO_STONE]);
// the speedway whip, a thin pole off the rear fender in the club's twine orange, and the crew's flag at its top
const WHIP = { x: 0.16, z: 0.92, bottom: 0.92, top: 2.45 },
  FLAG = { w: 0.5, h: 0.34, skullW: 0.26 },
  // the flag flies out to the bike's right, as in a crosswind: straight back, the chase camera behind the bike would
  // only ever see its edge
  FLAG_OUT_RAD = 0.55;
const WHIP_POLE: BoxPart = [0.016, WHIP.top - WHIP.bottom, 0.016, WHIP.x, (WHIP.top + WHIP.bottom) / 2, WHIP.z, TWINE];
// The flag in its own frame, turning about the whip: flying straight back (+z) from it, with the skull on each face.
// The skull is drawn on a plate facing +z (jollyRoger), so each face's copy is it turned a quarter about the vertical:
// to the right, x becomes z and z becomes -x; to the left, x becomes -z and z becomes x.
function flagBoxes(): BoxPart[] {
  const at = WHIP.top - FLAG.h / 2 - 0.02,
    back = FLAG.w / 2 + 0.015,
    skull = jollyRoger(0, 0, 0.008, FLAG.skullW, 1, 0.006);
  return [
    [0.01, FLAG.h, FLAG.w, 0, at, back, BLACKENED],
    ...([1, -1] as const).flatMap(side =>
      skull.map(
        ([sx, sy, sz, x, y, z, paint, taper]): BoxPart =>
          withTaper([sz, sy, sx, side * z, at + y, back - side * x, paint], taper && quarterTurnedTaper(taper, side)),
      ),
    ),
  ];
}
// the steering node's rake (vehicle-registry.ts): the number plate on the fork leans back this far, its face looking
// forward and a little up
const HUSQVARNA = vehicleDefinition('husqvarna-250cr');
const RAKE_RAD = THREE.MathUtils.degToRad(HUSQVARNA && 'rakeDeg' in HUSQVARNA ? HUSQVARNA.rakeDeg : 0),
  PLATE_HALF_THICK_M = 0.008,
  LAMP: readonly [w: number, h: number, d: number] = [0.07, 0.06, 0.04];

/**
 * Dresses a loaded Husqvarna as Kaparen's: `model` is the whole model, `sprung` its sprung body (VehicleVisuals'
 * onBody), and `castShadow` whether its parts cast the sun's shadow, as the model's own do (not on a phone, where the
 * bike has a blob instead). Returns what frees its copies of the materials and geometry, for when the bike goes.
 */
export function dressKaparenBike(model: THREE.Object3D, sprung: THREE.Object3D, castShadow: boolean) {
  const owned: { dispose(): void }[] = [],
    steering = model.getObjectByName(STEERING_NODE);
  model.traverse(node => {
    if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
    const material = node.material as THREE.MeshStandardMaterial,
      name = material.name.toLowerCase(),
      paint = REPAINT.find(([words]) => words.test(name))?.[1];
    if (!paint) return;
    const own = material.clone();
    owned.push(own);
    if (paint === Repaint.CAMO) {
      node.geometry = camo(node.geometry);
      owned.push(node.geometry);
      own.vertexColors = true;
      own.color.set(0xffffff);
    } else own.color.copy(col(paint));
    node.material = own;
    // the number plate, on the fork (the badges on the seat's sides share its white): two lamps on its face
    if (/plate white/.test(name) && node.parent === steering) node.add(plateLamps(node.geometry, owned, castShadow));
  });
  const part = (parent: THREE.Object3D, boxes: BoxPart[]) => {
    const m = new THREE.Mesh(boxGeo(boxes), paintMat);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    owned.push(m.geometry);
    parent.add(m);
    return m;
  };
  part(sprung, [...EXTRAS, WHIP_POLE]);
  const flag = part(sprung, flagBoxes());
  flag.position.set(WHIP.x, 0, WHIP.z);
  flag.rotation.y = FLAG_OUT_RAD;
  if (steering) {
    // in the steering node's frame: the bike's, moved to where the node sits
    const guards = part(steering, HAND_GUARDS);
    guards.position.copy(steering.position).negate();
  }
  return () => {
    for (const o of owned) o.dispose();
  };
}
// two lamps on the plate's face, leaning back with it: on a group at the plate's middle, turned by the rake, so -z is
// the way the face looks
function plateLamps(plate: THREE.BufferGeometry, owned: { dispose(): void }[], castShadow: boolean) {
  plate.computeBoundingBox();
  const middle = plate.boundingBox!.getCenter(new THREE.Vector3()),
    out = PLATE_HALF_THICK_M + LAMP[2] / 2,
    lamps = new THREE.Mesh(boxGeo([-0.055, 0.055].map((x): BoxPart => [...LAMP, x, 0, -out, '#fff6c8'])), paintMat);
  owned.push(lamps.geometry);
  lamps.position.copy(middle);
  lamps.rotation.x = RAKE_RAD;
  lamps.castShadow = castShadow;
  lamps.receiveShadow = true;
  return lamps;
}
