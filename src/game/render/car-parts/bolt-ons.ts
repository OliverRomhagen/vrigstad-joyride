// The shape every bolt-on part shares (#456): the spoilers, the roof parts and the body kit and exhausts after them. A part is drawn
// from simple shapes at the anchors of the model it goes on (`kit` in the registry), merged into one geometry per material, so a
// part costs a car about three draw calls whatever it is made of. A design says what the shapes are; this file does the rest.
//
// - The geometry of a design is built once per (model, option) and shared by every car that wears it, counted and freed when the
//   last one takes it off (acquire/release). Materials are the same for every part, apart from the paint, which is a car's own: the
//   respray (VehicleVisuals.paint) recolours the meshes named `body_kit_*`, and finds it in the car's materials, so it recolours it in place.
// - A part hangs on the model's body node, the part that rolls and pitches with the springs, and so it rolls with it.
// - Its meshes carry BOLT_ON_FLAG, so the decals and the windows' rays leave them out.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakeInkEdges } from '#game/render/ink-edges';
import { INK_CREASE_DEG } from '#game/render/toon-style';
import { isPaintedPanel, type VehicleKit, type VehicleLamps } from '#game/render/vehicle-registry';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartTarget } from './index';

/** On the userData of a bolt-on's meshes: not part of the model, so what measures the model (the decals, the glass) skips it. */
export const BOLT_ON_FLAG = 'boltOn';

/** The materials a design's shapes are made of. Paint is the car's own colour; the rest are the same on every car. */
export const BoltOnMaterial = { PAINT: 'paint', PLASTIC: 'plastic', CHROME: 'chrome', LENS: 'lens' } as const;
export type BoltOnMaterial = (typeof BoltOnMaterial)[keyof typeof BoltOnMaterial];

/**
 * A part's shapes, in the frame of its seat (x right, y up, z towards the rear), and where the seat is in the car's frame: `rotX` tips
 * it as the deck it sits on falls towards the rear. The LENS shapes are lamps of `lampGroup`, which light with that group of the car's lamps.
 */
export interface BoltOnDesign {
  seat: { x: number; y: number; z: number; rotX: number };
  shapes: Partial<Record<BoltOnMaterial, readonly THREE.BufferGeometry[]>>;
  lampGroup?: keyof VehicleLamps;
}
/** Draws a part for a model, at the anchors of its kit. */
export type BoltOnDesigner = (kit: VehicleKit) => BoltOnDesign;

// Names the model's paint and the cel-shaded style (toon-style.ts finishOf) read: `body_kit_` is painted bodywork (isPaintedPanel),
// the others aren't; 'chrome' gets the metal's ramp and 'lens' the lamps'. Never `glass_`: car damage cracks those.
export const MESH_NAMES: Record<BoltOnMaterial, string> = {
  [BoltOnMaterial.PAINT]: 'body_kit_paint',
  [BoltOnMaterial.PLASTIC]: 'kit_plastic',
  [BoltOnMaterial.CHROME]: 'kit_chrome',
  [BoltOnMaterial.LENS]: 'kit_lens',
};
const PAINT_GREY = 0xcfd2d6; // until the car is painted, which is straight after
let shared: Record<Exclude<BoltOnMaterial, typeof BoltOnMaterial.PAINT>, THREE.MeshStandardMaterial> | undefined;
const sharedMaterials = () =>
  (shared ??= {
    // capped metalness: no environment map in the scene, so a fully metallic surface would draw black (as the rims, rims.ts)
    [BoltOnMaterial.PLASTIC]: new THREE.MeshStandardMaterial({
      color: col(0x1b1c1f),
      roughness: 0.6,
      name: MESH_NAMES.plastic,
    }),
    [BoltOnMaterial.CHROME]: new THREE.MeshStandardMaterial({
      color: col(0xf0f3f7),
      metalness: 0.35,
      roughness: 0.1,
      name: MESH_NAMES.chrome,
    }),
    [BoltOnMaterial.LENS]: new THREE.MeshStandardMaterial({
      color: col(0xf3ecd0),
      roughness: 0.2,
      name: MESH_NAMES.lens,
    }),
  });

type Built = {
  seat: BoltOnDesign['seat'];
  lampGroup?: BoltOnDesign['lampGroup'];
  geometries: Partial<Record<BoltOnMaterial, THREE.BufferGeometry>>;
  refs: number;
};
const built = new Map<string, Built>();

function acquire(key: string, design: BoltOnDesigner, kit: VehicleKit) {
  let entry = built.get(key);
  if (!entry) {
    const { seat, shapes, lampGroup } = design(kit);
    entry = { seat, lampGroup, geometries: {}, refs: 0 };
    for (const material of Object.values(BoltOnMaterial)) {
      const list = shapes[material];
      if (!list?.length) continue;
      // position and normal only: no uv, so every part shares the models' shader programs (and the shapes agree to merge)
      const flat = list.map(g => {
        const plain = g.index ? g.toNonIndexed() : g;
        plain.deleteAttribute('uv');
        return plain;
      });
      const merged = mergeGeometries(flat)!;
      bakeInkEdges(merged, INK_CREASE_DEG);
      for (const g of [...list, ...flat]) g.dispose();
      entry.geometries[material] = merged;
    }
    built.set(key, entry);
  }
  entry.refs++;
  return entry;
}
function release(key: string) {
  const entry = built.get(key);
  if (!entry || --entry.refs > 0) return;
  for (const g of Object.values(entry.geometries)) g.dispose();
  built.delete(key);
}
/** How many (model, option) geometries are alive: for the test. */
export const builtCount = () => built.size;

type Fitted = { id: string; key: string; group: THREE.Group; paint: THREE.Material; unlamp: (() => void)[] };

const _seat = new THREE.Matrix4(),
  _tip = new THREE.Matrix4();

/** The colour of the car's paint as it is, read off its first painted panel, for a part fitted before the car is painted. */
function bodyColour(body: THREE.Object3D, into: THREE.Color) {
  body.traverse(node => {
    if (!(node instanceof THREE.Mesh) || node.userData[BOLT_ON_FLAG] || !isPaintedPanel(node.name)) return;
    if (!Array.isArray(node.material) && node.material instanceof THREE.MeshStandardMaterial)
      into.copy(node.material.color);
  });
}

/** The name of the group a drawer hangs option `id` of its part in, on the body: what finds it again (arches.ts). */
export const boltOnName = (id: string) => `bolt_on_${id}`;

let drawers = 0; // makes each drawer's cache keys its own

/**
 * The drawer of a slot of bolt-on parts: `designs` by option id. Fits the option on the model's body, replacing the one it wore, or
 * takes it off for the stock part (null). A model without a kit gets nothing.
 */
export function boltOnDrawer(designs: Readonly<Record<string, BoltOnDesigner>>): PartDrawer {
  const tag = drawers++; // the cache is the drawer's own: another slot may use the same option id on the same model
  const fitted = new WeakMap<THREE.Object3D, Fitted>();
  const takeOff = (target: PartTarget) => {
    const was = fitted.get(target.root);
    if (!was) return;
    fitted.delete(target.root);
    for (const free of was.unlamp) free();
    was.group.removeFromParent();
    // the paint the part wears now, too: a finish (car-parts/finish.ts) swaps its own copy in, which the car owns
    const painted = was.group.getObjectByName(MESH_NAMES[BoltOnMaterial.PAINT]),
      worn = painted instanceof THREE.Mesh ? [painted.material].flat() : [];
    for (const m of new Set([was.paint, ...worn])) if (target.materials.delete(m) || m === was.paint) m.dispose();
    release(was.key);
  };
  return {
    apply(target, id) {
      if (fitted.get(target.root)?.id === (id ?? undefined)) return;
      takeOff(target);
      const design = id ? designs[id] : undefined,
        { kit, body } = target;
      if (!design || !kit || !body) return;
      const key = `${tag}:${target.modelId}:${id}`,
        entry = acquire(key, design, kit),
        paint = new THREE.MeshStandardMaterial({ roughness: 0.4, name: MESH_NAMES.paint }),
        group = new THREE.Group(),
        unlamp: (() => void)[] = [];
      paint.color.copy(col(PAINT_GREY));
      bodyColour(body, paint.color);
      target.materials.add(paint); // the car frees it, and the respray recolours it where it is
      const materials = { ...sharedMaterials(), [BoltOnMaterial.PAINT]: paint };
      for (const material of Object.values(BoltOnMaterial)) {
        const geometry = entry.geometries[material];
        if (!geometry) continue;
        const mesh = new THREE.Mesh(geometry, materials[material]);
        mesh.name = MESH_NAMES[material];
        mesh.userData[BOLT_ON_FLAG] = true;
        target.shade(mesh);
        group.add(mesh);
        if (material === BoltOnMaterial.LENS && entry.lampGroup) unlamp.push(target.lamp(mesh, entry.lampGroup));
      }
      // the seat is in the car's frame, the group in the body's: they differ only if the model's body node is moved
      body.updateMatrix();
      _seat
        .copy(body.matrix)
        .invert()
        .multiply(_tip.makeTranslation(entry.seat.x, entry.seat.y, entry.seat.z))
        .multiply(_tip.makeRotationX(entry.seat.rotX))
        .decompose(group.position, group.quaternion, group.scale);
      group.name = boltOnName(id!);
      body.add(group);
      fitted.set(target.root, { id: id!, key, group, paint, unlamp });
    },
  };
}
