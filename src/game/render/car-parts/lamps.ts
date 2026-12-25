// Lamp colours (#460): yellow headlights and smoked tail lights, each end its own slot. A drawer restyles its end's lamp records (vehicle-visuals.ts lights
// them by swapping each record's `off` and `lit` materials); the road glow and beams ask here for the colour a car's headlights and
// tails cast (headColourOf, tailShareOf), with no allocation.
import * as THREE from 'three';
import { LAMP_GROUPS, type Lamp, type LampGroup, LampLook } from '#game/render/lamp-look';
import { type CarParts, PART_SLOTS } from '#game/sim/car-part-types';
import { HEADLIGHT_OPTIONS, TAIL_LIGHT_OPTIONS } from '#game/sim/parts/lamps';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartTarget } from './index';

/** Yellow headlights' lens, lit and switched off (sRGB): on the model, and on the stand-in body a far car shows (car-meshes.ts). */
export const YELLOW_HEAD_GLOW = 0xffc21a,
  YELLOW_LENS = 0xe8b820;
const SMOKED_DARK = 0.3, // what the tail lens' own colour is multiplied by
  SMOKED_LIT_SHARE = 0.7; // how much of the usual emissive, the road glow and the pool behind it a smoked tail gives
/** The colour a car's headlights light the road in when yellow (linear), as the glow's HEAD is when stock. */
const YELLOW_HEAD = new THREE.Color(YELLOW_HEAD_GLOW).convertSRGBToLinear();

export const hasYellowHeads = (parts: CarParts) => parts[PART_SLOTS.HEADLIGHTS] === HEADLIGHT_OPTIONS.YELLOW;
/** `stock` when the car wears no yellow headlights. */
export const headColourOf = (parts: CarParts, stock: THREE.Color) => (hasYellowHeads(parts) ? YELLOW_HEAD : stock);
/** How much of its usual light a car's tail lights give: 1, or less when smoked. */
export const tailShareOf = (parts: CarParts) =>
  parts[PART_SLOTS.TAIL_LIGHTS] === TAIL_LIGHT_OPTIONS.SMOKED ? SMOKED_LIT_SHARE : 1;

type Stock = Pick<Lamp, 'off' | 'lit'>;
const stocks = new WeakMap<Lamp, Stock>(), // what each lamp had before any part
  // a restyled off material per stock one and option, kept as long as the stock material is: the cars of a model share their lamps' materials
  restyled = new WeakMap<THREE.Material, Map<string, THREE.Material>>();

// the stock off material restyled by `look` for option `id`, made once
function restyle(stock: THREE.MeshStandardMaterial, id: string, look: (m: THREE.MeshStandardMaterial) => void) {
  let byId = restyled.get(stock);
  if (!byId) {
    byId = new Map();
    restyled.set(stock, byId);
  }
  let m = byId.get(id);
  if (!m) {
    const made = stock.clone();
    look(made);
    m = made;
    byId.set(id, m);
  }
  return m;
}

// a drawer for one end's lamps: the option `id` restyles them with `look` and lights them with `lit`; any other id, or none, puts them back
function endDrawer(
  group: LampGroup,
  id: string,
  look: (m: THREE.MeshStandardMaterial) => void,
  lit: (target: PartTarget, lamp: Lamp) => Lamp['lit'],
): PartDrawer {
  return {
    apply(target, worn) {
      for (const lamp of target.lamps) {
        if (lamp.group !== group) continue;
        const stock = stocks.get(lamp) ?? { off: lamp.off, lit: lamp.lit };
        stocks.set(lamp, stock);
        if (worn === id && stock.off instanceof THREE.MeshStandardMaterial) {
          lamp.off = restyle(stock.off, id, look);
          lamp.lit = lit(target, lamp);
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
}

export const HEADLIGHTS_DRAWER = endDrawer(
  LAMP_GROUPS.HEAD,
  HEADLIGHT_OPTIONS.YELLOW,
  m => m.color.copy(col(YELLOW_LENS)),
  (target, lamp) => target.lit(lamp, lamp.off, YELLOW_HEAD_GLOW),
);
export const TAIL_LIGHTS_DRAWER = endDrawer(
  LAMP_GROUPS.REAR,
  TAIL_LIGHT_OPTIONS.SMOKED,
  m => m.color.multiplyScalar(SMOKED_DARK),
  (target, lamp) => target.lit(lamp, lamp.off, undefined, SMOKED_LIT_SHARE),
);
