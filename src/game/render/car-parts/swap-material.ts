// Swapping a model's own materials for restyled ones of the car's: what the tint, the rims and the bike's rims share. Every
// part change runs every drawer, so a mesh that already wears the option keeps its material: a new one would cost a new
// cel-shaded copy and, on WebGPU, a new pipeline (#1946).
import * as THREE from 'three';
import type { PartSlot } from '#game/sim/car-part-types';
import { col } from '#world/three-legacy';
import type { PartTarget } from './index';

// what each material made here shows: which part's option, over which of the model's own materials
const worn = new WeakMap<THREE.Material, { part: PartSlot; id: string; stock: THREE.MeshStandardMaterial }>();

/**
 * Gives the meshes `matches` picks a clone of their stock material styled by `style` for option `id` of `part`, one clone per
 * stock material; without a style they get the stock one back. A mesh another part has swapped is left alone.
 */
export function swapMaterials(
  { root, materials }: PartTarget,
  part: PartSlot,
  matches: (mesh: THREE.Mesh, stock: THREE.Material) => boolean,
  id: string | null,
  style: ((m: THREE.MeshStandardMaterial) => void) | undefined,
) {
  const wanted = style ? id : null, // an option this build doesn't know draws stock
    made = new Map<THREE.Material, THREE.Material>(),
    replaced = new Set<THREE.Material>();
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
    const now = worn.get(node.material),
      stock = now?.stock ?? node.material;
    if ((now && now.part !== part) || (now?.id ?? null) === wanted || !matches(node, stock)) return;
    if (now) replaced.add(node.material);
    if (!style || wanted === null || !(stock instanceof THREE.MeshStandardMaterial)) {
      node.material = stock;
      return;
    }
    let m = made.get(stock);
    if (!m) {
      const own = stock.clone();
      style(own);
      worn.set(own, { part, id: wanted, stock });
      made.set(stock, own);
      materials.add(own);
      m = own;
    }
    node.material = m;
  });
  for (const m of replaced) {
    materials.delete(m);
    m.dispose();
  }
}

/** A rim's finish: its colour (sRGB) and shine, and its name, which picks the cel-shaded style's ramp (toon-style.ts finishOf). */
export interface MetalFinish {
  colour: number;
  metalness: number;
  roughness: number;
  name: string;
}
export function applyFinish(m: THREE.MeshStandardMaterial, { colour, metalness, roughness, name }: MetalFinish) {
  m.color.copy(col(colour));
  m.metalness = metalness;
  m.roughness = roughness;
  m.name = name;
}
