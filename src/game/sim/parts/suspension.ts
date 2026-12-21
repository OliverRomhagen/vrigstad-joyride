// Suspension (#459): how low the car sits, and hydraulics that hop it. Looks only: the body drops on its springs and the wheels stay
// (render/body-motion.ts), the driving numbers don't change. The Volvo and the Saab, not the EPA-traktor: its tuned engine can already
// bring a Limiter button to the touch pad, and View, Brake and Use with it fill the three that fit beside the joystick before a fourth
// (a hop button would make five).
import { type CarParts, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

const SUSPENSION_TYPES = ['volvo', 'saab'];

/** The option ids, named once for the shelf, the drawing of the drop and the hop's rule. */
export const SUSPENSION_OPTIONS = { LOWERED: 'lowered', HYDRAULICS: 'hydraulics' } as const;

export const SUSPENSION: PartShelf = {
  slot: PART_SLOTS.SUSPENSION,
  label: 'Höjd',
  tab: PART_TABS.BODY,
  view: SHOWROOM_VIEWS.THREE_QUARTER,
  pelle: '”Sänkt? Då går kärran lågt som en orm. Hydraulik hoppar dessutom, om du trycker på J.”',
  stock: { name: 'Original', help: 'The height it left the factory at' },
  options: [
    { id: SUSPENSION_OPTIONS.LOWERED, name: 'Sänkt', help: 'Sits low on its wheels', kr: 300, raggar: 2 },
    {
      id: SUSPENSION_OPTIONS.HYDRAULICS,
      name: 'Hydraulik',
      help: 'Sits a little low, and J hops it',
      kr: 1100,
      raggar: 3,
      done: '”Hydrauliken sitter! Tryck på J så hoppar hon som en gräshoppa.”',
    },
  ],
  fits: type => SUSPENSION_TYPES.includes(type),
};

/** How far the body sits below the stock ride height for each option (m); the wheels stay where they are. */
export const RIDE_OFFSET_M: Readonly<Record<string, number>> = {
  [SUSPENSION_OPTIONS.LOWERED]: -0.09,
  [SUSPENSION_OPTIONS.HYDRAULICS]: -0.05,
};

export const rideOffsetM = (parts: CarParts | undefined) => RIDE_OFFSET_M[parts?.suspension ?? ''] ?? 0;
export const hasHydraulics = (parts: CarParts | undefined) => parts?.suspension === SUSPENSION_OPTIONS.HYDRAULICS;

// The hop: a bouncing ball's arcs, each lower than the last, from the moment of the press.
const HOP_BOUNCE_HZ = 2.5; // arcs per second: the first lasts 0.2 s
const HOP_DECAY_PER_S = 4;
/** How long a hop lasts (s): three arcs, ending on the ground. */
export const HOP_S = 0.6;
/** How high the first arc lifts the body at its top (m). */
export const HOP_PEAK_M = 0.28;
/** How far the first arc tips the nose or the tail, at its top (rad): the front and the back take turns. */
export const HOP_PITCH_RAD = 0.05;
const OMEGA = 2 * Math.PI * HOP_BOUNCE_HZ,
  FIRST_PEAK_S = Math.atan(OMEGA / HOP_DECAY_PER_S) / OMEGA; // where the decay's slope meets the sine's: a little before the sine's own top
const HOP_SHAPE_PEAK = Math.sin(OMEGA * FIRST_PEAK_S) * Math.exp(-HOP_DECAY_PER_S * FIRST_PEAK_S);

/** The hop's shape from 0 to 1 `t` seconds after the press: 0 at the start and at the end, 1 at the first arc's top. */
export function hopShape(t: number) {
  if (t <= 0 || t >= HOP_S) return 0;
  return (Math.abs(Math.sin(OMEGA * t)) * Math.exp(-HOP_DECAY_PER_S * t)) / HOP_SHAPE_PEAK;
}
