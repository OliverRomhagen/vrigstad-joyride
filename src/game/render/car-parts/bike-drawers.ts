// The crosser's four parts (#1784). Plastics, graphics and number restyle the same materials, so they go through bike-look.ts;
// the rims are a mesh of their own.
import * as THREE from 'three';
import { col } from '#world/three-legacy';
import { applyBikeLook, BikeLook } from './bike-look';
import type { PartDrawer, PartTarget } from './index';

export const BIKE_PLASTICS_DRAWER: PartDrawer = { apply: (t, id) => applyBikeLook(t, BikeLook.PLASTICS, id) };
export const BIKE_GRAPHICS_DRAWER: PartDrawer = { apply: (t, id) => applyBikeLook(t, BikeLook.GRAPHICS, id) };
export const BIKE_NUMBER_DRAWER: PartDrawer = { apply: (t, id) => applyBikeLook(t, BikeLook.NUMBER, id) };

const RIM_MATERIAL = /^rim /; // `rim gold alloy`: the rim mesh of each wheel, apart from the tyre, hub and spokes
const STOCK_KEY = 'stockBikeRimMaterial';
// capped metalness, as the cars' rims (no environment map); the names pick the cel-shaded ramp (toon-style.ts finishOf)
const FINISHES: Readonly<Record<string, { colour: number; metalness: number; roughness: number; name: string }>> = {
  black: { colour: 0x16171a, metalness: 0.3, roughness: 0.4, name: 'rim_black' },
  blue: { colour: 0x1d55c8, metalness: 0.35, roughness: 0.25, name: 'rim_alloy_blue' },
  silver: { colour: 0xdfe3e8, metalness: 0.35, roughness: 0.15, name: 'rim_chrome' },
};

export const BIKE_RIMS_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    const finish = id ? FINISHES[id] : undefined,
      made = new Map<THREE.Material, THREE.Material>(), // one clone per stock material: both wheels share theirs
      replaced = new Set<THREE.Material>();
    root.traverse(node => {
      if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
      node.userData[STOCK_KEY] ??= node.material;
      const stock = node.userData[STOCK_KEY] as THREE.Material;
      if (!RIM_MATERIAL.test(stock.name)) return;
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
