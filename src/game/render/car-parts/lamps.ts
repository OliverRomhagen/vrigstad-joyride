// Lamp colours (#460): yellow headlights and smoked tail lights. The drawer restyles the car's lamp records (vehicle-visuals.ts lights
// them by swapping each record's `off` and `lit` materials); the road glow and beams ask here for the colour a car's headlights and
// tails cast (headColourOf, tailShareOf), with no allocation.
import * as THREE from 'three';
import { type Lamp, LampLook } from '#game/render/lamp-look';
import { type CarParts, PART_SLOTS } from '#game/sim/car-part-types';
import { LAMP_OPTIONS } from '#game/sim/parts/lamps';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartTarget } from './index';

const YELLOW_HEAD_GLOW = 0xffc21a, // the lit lens, sRGB
  YELLOW_LENS = 0xe8b820, // the lens' own colour switched off
  SMOKED_DARK = 0.3, // what the tail lens' own colour is multiplied by
  SMOKED_LIT_SHARE = 0.7; // how much of the usual emissive, the road glow and the pool behind it a smoked tail gives
/** The colour a car's headlights light the road in when yellow (linear), as the glow's HEAD is when stock. */
const YELLOW_HEAD = new THREE.Color(YELLOW_HEAD_GLOW).convertSRGBToLinear();

/** `stock` when the car wears no yellow headlights. */
export const headColourOf = (parts: CarParts, stock: THREE.Color) =>
  parts[PART_SLOTS.LAMPS] === LAMP_OPTIONS.YELLOW ? YELLOW_HEAD : stock;
/** How much of its usual light a car's tail lights give: 1, or less when smoked. */
export const tailShareOf = (parts: CarParts) =>
  parts[PART_SLOTS.LAMPS] === LAMP_OPTIONS.SMOKED ? SMOKED_LIT_SHARE : 1;

type Stock = Pick<Lamp, 'off' | 'lit'>;
const stocks = new WeakMap<Lamp, Stock>(), // what each lamp had before any part
  // a restyled off material per stock one and option, kept as long as the stock material is: the cars of a model share their lamps' materials
  restyled = new WeakMap<THREE.Material, Map<string, THREE.Material>>();

function restyle(stock: THREE.Material, id: string) {
  let byId = restyled.get(stock);
  if (!byId) {
    byId = new Map();
    restyled.set(stock, byId);
  }
  let m = byId.get(id) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = stock.clone() as THREE.MeshStandardMaterial;
    if (id === LAMP_OPTIONS.YELLOW) m.color.copy(col(YELLOW_LENS));
    else m.color.multiplyScalar(SMOKED_DARK);
    byId.set(id, m);
  }
  return m;
}

export const LAMPS_DRAWER: PartDrawer = {
  apply(target: PartTarget, id) {
    for (const lamp of target.lamps) {
      const stock = stocks.get(lamp) ?? { off: lamp.off, lit: lamp.lit };
      stocks.set(lamp, stock);
      const yellow = id === LAMP_OPTIONS.YELLOW && lamp.group === 'head',
        smoked = id === LAMP_OPTIONS.SMOKED && lamp.group === 'rear';
      if ((yellow || smoked) && stock.off instanceof THREE.MeshStandardMaterial) {
        lamp.off = restyle(stock.off, id);
        lamp.lit = yellow
          ? target.lit(lamp, lamp.off, YELLOW_HEAD_GLOW)
          : target.lit(lamp, lamp.off, undefined, SMOKED_LIT_SHARE);
      } else {
        lamp.off = stock.off;
        lamp.lit = stock.lit;
      }
      // the lamp shows its off material now; the next frame's light() puts the lit one back if it should be on
      lamp.look = LampLook.OFF;
      lamp.mesh.material = lamp.off;
    }
  },
};
