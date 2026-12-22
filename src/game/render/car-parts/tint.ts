// Window tint (#460): the model's `glass_*` meshes get a darker material of the car's own; stock puts the model's back. The cracks of a
// damaged car (car-damage.ts) are meshes laid over the glass, so they show over any tint. From the driver's seat the glass is hidden
// (cockpit.ts) and only the paint is clipped, so there is nothing to clip or reclip here.
import * as THREE from 'three';
import { GLASS_PREFIX } from '#game/render/vehicle-registry';
import { TINT_OPTIONS } from '#game/sim/parts/tint';
import type { PartDrawer, PartTarget } from './index';

const STOCK_KEY = 'stockGlassMaterial'; // on a mesh's userData: the material it had before any tint
// `dark`: what the stock colour is multiplied by; `gloss`: what the roughness is. The stock glazing is already smoky, so the steps
// are wide. The material's name is kept, which is what the cel-shaded style reads the glass's ramp from (toon-style.ts)
const TINTS: Readonly<Record<string, { dark: number; gloss: number }>> = {
  [TINT_OPTIONS.LIGHT]: { dark: 0.6, gloss: 0.8 },
  [TINT_OPTIONS.DARK]: { dark: 0.3, gloss: 0.6 },
  [TINT_OPTIONS.LIMO]: { dark: 0.07, gloss: 0.4 },
};

export const TINT_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    const tint = id ? TINTS[id] : undefined,
      made = new Map<THREE.Material, THREE.Material>(), // one clone per stock material: a model's panes share theirs
      replaced = new Set<THREE.Material>();
    root.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !node.name.startsWith(GLASS_PREFIX) || Array.isArray(node.material)) return;
      node.userData[STOCK_KEY] ??= node.material;
      const stock = node.userData[STOCK_KEY] as THREE.Material;
      if (node.material !== stock) replaced.add(node.material);
      if (!tint || !(stock instanceof THREE.MeshStandardMaterial)) {
        node.material = stock;
        return;
      }
      let m = made.get(stock) as THREE.MeshStandardMaterial | undefined;
      if (!m) {
        m = stock.clone();
        m.color.multiplyScalar(tint.dark);
        m.roughness = stock.roughness * tint.gloss;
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
