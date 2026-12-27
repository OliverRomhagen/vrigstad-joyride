// The shovel (#339): the first item you carry in your hand, and later what you dig with (#340) and the first melee
// weapon (#341). Its item, its model as boxes (from the tier 1 draft in docs/plans/paintball-pistol/pickadoll-model.ts)
// and where it leans waiting for you. Plain data: no three.js, no DOM.
import type { BoxPart } from '#game/box-part';
import { type ItemDef, ItemKind } from './inventory';
import type { Pickup } from './pickups';

/** The shovel as an item: a tool, owned once, carried in your right hand; it goes in your pocket as you get into a car. */
export const SHOVEL: ItemDef = { id: 'shovel', name: 'Shovel', kind: ItemKind.TOOL, holdable: true };

const ASH = '#d9c39a',
  GALVANISED = '#b7c0c4',
  TAPE = '#1c1c1c';
/** where the blade starts along the shaft (m), from the grip */
const BLADE_Z = -0.97;

/** Where along the shaft your hand holds it (m from the grip, along −z): the tape */
export const SHOVEL_HOLD_M = 0.45;

/** How long it is, grip to the blade's edge (m): the blade's far end */
export const SHOVEL_LENGTH_M = -(BLADE_Z - 0.26);

/** How far its top tips back onto the fence or wall it leans on as it waits (rad): enough to rest on it, not so much it slides */
export const SHOVEL_LEAN_RAD = 0.24;

/**
 * The shovel's boxes, in metres: lying along −z from its D-grip at the origin, the blade flat (thin in y). Square
 * sections, so the ink draws four clean edges on the shaft rather than a stripe per facet; the blade is thicker than a
 * real one so it doesn't vanish edge on.
 */
export const SHOVEL_PARTS: readonly BoxPart[] = [
  [0.11, 0.026, 0.026, 0, 0, 0, ASH], // the grip's bar, across for the hand
  [0.018, 0.022, 0.09, -0.046, 0, -0.045, ASH], // and its two cheeks down to the shaft
  [0.018, 0.022, 0.09, 0.046, 0, -0.045, ASH],
  [0.034, 0.034, 0.88, 0, 0, (-0.09 + BLADE_Z + 0.03) / 2, ASH], // the shaft
  [0.04, 0.04, 0.06, 0, 0, -SHOVEL_HOLD_M, TAPE], // a wrap of black tape where the hand goes
  [0.046, 0.046, 0.07, 0, 0, BLADE_Z + 0.03, GALVANISED], // the socket the shaft goes into
  [0.2, 0.012, 0.26, 0, 0, BLADE_Z - 0.13, GALVANISED], // the blade
];

/**
 * Where the shovel leans, waiting: on the north wall of Torggrillen, the house in the middle of Torget (GRILL_KIOSK in
 * src/world/landmarks.ts), beside its windows, facing the square, 20 m south of where you start. The wall stands at
 * z ≈ 47.87 here, running a little south of east; the foot is out from it by what the lean tips the top back.
 */
export const SHOVEL_PICKUP: Pickup = { item: SHOVEL.id, x: -18.03, z: 47.52, h: 0.19 };
