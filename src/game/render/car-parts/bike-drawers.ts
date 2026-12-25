// The crosser's four parts (#1784). Plastics, graphics and number restyle the same materials, so they go through bike-look.ts;
// the rims are a mesh of their own.
import { PART_SLOTS } from '#game/sim/car-part-types';
import { applyBikeLook, BikeLook } from './bike-look';
import type { PartDrawer } from './index';
import { applyFinish, type MetalFinish, swapMaterials } from './swap-material';

export const BIKE_PLASTICS_DRAWER: PartDrawer = { apply: (t, id) => applyBikeLook(t, BikeLook.PLASTICS, id) };
export const BIKE_GRAPHICS_DRAWER: PartDrawer = { apply: (t, id) => applyBikeLook(t, BikeLook.GRAPHICS, id) };
export const BIKE_NUMBER_DRAWER: PartDrawer = { apply: (t, id) => applyBikeLook(t, BikeLook.NUMBER, id) };

const RIM_MATERIAL = /^rim /; // `rim gold alloy`: the rim mesh of each wheel, apart from the tyre, hub and spokes
// capped metalness, as the cars' rims (no environment map); the names pick the cel-shaded ramp (toon-style.ts finishOf)
const FINISHES: Readonly<Record<string, MetalFinish>> = {
  black: { colour: 0x16171a, metalness: 0.3, roughness: 0.4, name: 'rim_black' },
  blue: { colour: 0x1d55c8, metalness: 0.35, roughness: 0.25, name: 'rim_alloy_blue' },
  silver: { colour: 0xdfe3e8, metalness: 0.35, roughness: 0.15, name: 'rim_chrome' },
};

export const BIKE_RIMS_DRAWER: PartDrawer = {
  apply(target, id) {
    const finish = id ? FINISHES[id] : undefined;
    swapMaterials(
      target,
      PART_SLOTS.BIKE_RIMS,
      (_mesh, stock) => RIM_MATERIAL.test(stock.name),
      id,
      finish && (m => applyFinish(m, finish)),
    );
  },
};
