// Window tint (#460): the model's `glass_*` meshes get a darker material of the car's own; stock puts the model's back. The cracks of a
// damaged car (car-damage.ts) are meshes laid over the glass, so they show over any tint. From the driver's seat the glass is hidden
// (cockpit.ts) and only the paint is clipped, so there is nothing to clip or reclip here.
import { GLASS_PREFIX } from '#game/render/vehicle-registry';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { TINT_OPTIONS } from '#game/sim/parts/tint';
import type { PartDrawer } from './index';
import { swapMaterials } from './swap-material';

// `dark`: what the stock colour is multiplied by; `gloss`: what the roughness is. The stock glazing is already smoky, so the steps
// are wide. The material's name is kept, which is what the cel-shaded style reads the glass's ramp from (toon-style.ts)
const TINTS: Readonly<Record<string, { dark: number; gloss: number }>> = {
  [TINT_OPTIONS.LIGHT]: { dark: 0.6, gloss: 0.8 },
  [TINT_OPTIONS.DARK]: { dark: 0.3, gloss: 0.6 },
  [TINT_OPTIONS.LIMO]: { dark: 0.07, gloss: 0.4 },
};

export const TINT_DRAWER: PartDrawer = {
  apply(target, id) {
    const tint = id ? TINTS[id] : undefined;
    swapMaterials(
      target,
      PART_SLOTS.TINT,
      mesh => mesh.name.startsWith(GLASS_PREFIX),
      id,
      tint &&
        (m => {
          m.color.multiplyScalar(tint.dark);
          m.roughness *= tint.gloss;
        }),
    );
  },
};
