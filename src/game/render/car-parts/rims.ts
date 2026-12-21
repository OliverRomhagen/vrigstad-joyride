// Rims (#454): the models' `trim_rim_*` and `trim_spokes_*` meshes (a wheel's children) take a new finish; stock puts the model's own back.
// The tyre's whitewall (`trim_rim_whitewall_*` on the Impala) is rubber, not rim.
import * as THREE from 'three';
import { RIM_FINISHES, type RimFinish } from '#game/sim/parts/rims';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartTarget } from './index';

const RIM_MESH = /^trim_(rim|spokes)_(?!whitewall)/;
const STOCK_KEY = 'stockRimMaterial'; // on a mesh's userData: the material it had before any finish
// capped metalness: the scene has no environment map, so a fully metallic surface would draw black. The name picks the cel-shaded
// style's ramp (toon-style.ts finishOf): 'chrome' and 'alloy' get the metal's bright and dark bands, so chrome doesn't read as the
// stock rims' grey; black stays on the paint ramp
// by RimFinish, so a rim sold without a finish here fails the typecheck rather than drawing as the stock rim
const FINISHES: Readonly<Record<RimFinish, { colour: number; metalness: number; roughness: number; name: string }>> = {
  [RIM_FINISHES.CHROME]: { colour: 0xf6f8fb, metalness: 0.35, roughness: 0.08, name: 'rim_chrome' },
  [RIM_FINISHES.GOLD]: { colour: 0xd4a62a, metalness: 0.35, roughness: 0.25, name: 'rim_alloy_gold' },
  [RIM_FINISHES.BLACK]: { colour: 0x16171a, metalness: 0.3, roughness: 0.4, name: 'rim_black' },
};

export const RIMS_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    const finish = id && Object.hasOwn(FINISHES, id) ? FINISHES[id as RimFinish] : undefined, // an id this build doesn't know draws stock
      made = new Map<THREE.Material, THREE.Material>(), // one clone per stock material: the four wheels share theirs
      replaced = new Set<THREE.Material>();
    root.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !RIM_MESH.test(node.name) || Array.isArray(node.material)) return;
      node.userData[STOCK_KEY] ??= node.material;
      const stock = node.userData[STOCK_KEY] as THREE.Material;
      if (node.material !== stock) replaced.add(node.material);
      if (!finish || !(stock instanceof THREE.MeshStandardMaterial)) {
        node.material = stock;
        return;
      }
      let m = made.get(stock) as THREE.MeshStandardMaterial | undefined;
      if (!m) {
        m = stock.clone();
        m.color.copy(col(finish.colour));
        m.metalness = finish.metalness;
        m.roughness = finish.roughness;
        m.name = finish.name;
        made.set(stock, m);
        materials.add(m);
      }
      node.material = m;
    });
    for (const m of replaced) {
      materials.delete(m);
      m.dispose();
    }
  },
};
