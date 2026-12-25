// Rims (#454): the models' `trim_rim_*` and `trim_spokes_*` meshes (a wheel's children) take a new finish; stock puts the model's own back.
// The tyre's whitewall (`trim_rim_whitewall_*` on the Impala) is rubber, not rim.
import { PART_SLOTS } from '#game/sim/car-part-types';
import { RIM_FINISHES, type RimFinish } from '#game/sim/parts/rims';
import type { PartDrawer } from './index';
import { applyFinish, type MetalFinish, swapMaterials } from './swap-material';

const RIM_MESH = /^trim_(rim|spokes)_(?!whitewall)/;
// capped metalness: the scene has no environment map, so a fully metallic surface would draw black. The name picks the cel-shaded
// style's ramp (toon-style.ts finishOf): 'chrome' and 'alloy' get the metal's bright and dark bands, so chrome doesn't read as the
// stock rims' grey; black stays on the paint ramp
// by RimFinish, so a rim sold without a finish here fails the typecheck rather than drawing as the stock rim
const FINISHES: Readonly<Record<RimFinish, MetalFinish>> = {
  [RIM_FINISHES.CHROME]: { colour: 0xf6f8fb, metalness: 0.35, roughness: 0.08, name: 'rim_chrome' },
  [RIM_FINISHES.GOLD]: { colour: 0xd4a62a, metalness: 0.35, roughness: 0.25, name: 'rim_alloy_gold' },
  [RIM_FINISHES.BLACK]: { colour: 0x16171a, metalness: 0.3, roughness: 0.4, name: 'rim_black' },
};

export const RIMS_DRAWER: PartDrawer = {
  apply(target, id) {
    const finish = id && Object.hasOwn(FINISHES, id) ? FINISHES[id as RimFinish] : undefined; // an id this build doesn't know draws stock
    swapMaterials(
      target,
      PART_SLOTS.RIMS,
      mesh => RIM_MESH.test(mesh.name),
      id,
      finish && (m => applyFinish(m, finish)),
    );
  },
};
