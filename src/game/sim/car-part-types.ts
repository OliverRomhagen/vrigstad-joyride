// The shapes of the car parts catalogue (#454), apart from the catalogue itself (car-parts.ts) so that each part's file (sim/parts/)
// can import them while the catalogue imports the parts. Plain data; no three.js, no DOM.
import type { ShowroomView } from './showroom-views';
import type { CarType } from './vehicle-spec';

/** The places on a car that take a part. Extended by each part's PR. */
export const PART_SLOTS = {
  RIMS: 'rims',
  LGF: 'lgf',
  DICE: 'dice',
  FINISH: 'finish',
  VINYL: 'vinyl',
  STICKER: 'sticker',
  SPOILER: 'spoiler',
  ROOF: 'roof',
  FRONT_BUMPER: 'front-bumper',
  REAR_BUMPER: 'rear-bumper',
  MOOSE_BAR: 'moose-bar',
  SKIRTS: 'skirts',
  DIFFUSER: 'diffuser',
  HOOD: 'hood',
  ARCHES: 'arches',
  EXHAUST: 'exhaust',
  TINT: 'tint',
  HEADLIGHTS: 'headlights',
  TAIL_LIGHTS: 'tail-lights',
  TURBO: 'turbo',
  GEARBOX: 'gearbox',
  BRAKES: 'brakes',
  TYRES: 'tyres',
  TUNE_SPRINGS: 'tune-springs',
  TUNE_GEARING: 'tune-gearing',
  TUNE_BRAKES: 'tune-brakes',
  TUNE_STEERING: 'tune-steering',
  TUNE_PRESET: 'tune-preset', // stores nothing: a pick sets the four above (PartOption.sets)
  BIKE_SUSPENSION: 'bike-suspension',
  SPROCKET: 'sprocket',
  BIKE_TYRES: 'bike-tyres',
  PIPE: 'pipe',
  SMOKE: 'smoke',
  UNDERHOOD: 'underhood',
  SUSPENSION: 'suspension',
  NEON: 'neon',
  HORN: 'horn',
  BASS_BOX: 'bass-box',
  BIKE_PLASTICS: 'plastics',
  BIKE_GRAPHICS: 'graphics',
  BIKE_NUMBER: 'number',
  BIKE_RIMS: 'bike-rims',
} as const;
export type PartSlot = (typeof PART_SLOTS)[keyof typeof PART_SLOTS];

/** The civilian types whose models have the meshes and anchors parts need: what a shelf that fits "every car" fits. */
export const PART_FITTING_TYPES: readonly CarType[] = ['volvo', 'saab', 'epa'];

/** What a car wears: slot to option id. A slot that is missing wears the stock part. A new object whenever it changes, so the renderer can compare by reference. */
export type CarParts = Partial<Record<PartSlot, string>>;
export const noParts = (): CarParts => ({});

/** The garage's tabs that parts sit in. 'work' and 'paint' are the old ones; the garage shows a tab only when a part on it fits the car. */
export const PART_TABS = { WORK: 'work', PAINT: 'paint', BODY: 'body', SPECIAL: 'special', TUNING: 'tuning' } as const;
export type PartTab = (typeof PART_TABS)[keyof typeof PART_TABS];

/** What an option does to the car's numbers: a multiplier on one of them (1 = no change). */
export const PART_EFFECTS = {
  TOP_SPEED: 'top-speed',
  ACCEL: 'accel',
  GRIP: 'grip',
  DAMAGE: 'damage',
  BRAKE: 'brake', // the braking deceleration
  DIRT_GRIP: 'dirt-grip', // the share of its grip a car keeps on the raceway's dirt
  STEER_RESPONSE: 'steer-response', // how long the steering takes to follow the stick: below 1 is quicker
  OFFROAD_GRIP: 'offroad-grip', // the share of its grip a vehicle keeps off the road, on grass and dirt both
  LANDING: 'landing', // the share of a landing's downward speed that is felt: under 1, a landing that would crash holds
} as const;
export type PartEffect = (typeof PART_EFFECTS)[keyof typeof PART_EFFECTS];

/** Slots to set at once: an option id, or null for the stock part. */
export type PartSets = Partial<Record<PartSlot, string | null>>;

/** One thing he sells on a shelf. */
export interface PartOption {
  id: string; // kebab-case; stored on the car and named by its drawer
  name: string;
  help: string;
  kr: number;
  raggar: 0 | 1 | 2 | 3; // style points for the Raggarpoäng (#464)
  effects?: Partial<Record<PartEffect, number>>;
  roofRiseM?: number; // how much higher the car's roof is to stand on with it fitted (m): a roof box (#451, #456)
  done?: string; // what he says after fitting it, when it differs from the shelf's
  sets?: PartSets; // a preset: picking it sets these slots (the bench's, #463) instead of storing itself
}

/** A shelf of options for one slot. */
export interface PartShelf {
  slot: PartSlot;
  label: string; // the shelf's name in the garage
  tab: PartTab;
  view: ShowroomView; // what the garage turns the car to while the shelf is open (#1786)
  pelle: string; // what he says over the shelf
  stock: { name: string; help: string };
  options: readonly PartOption[];
  fits(type: CarType): boolean;
  done?: string; // what he says after fitting any of its options
  stockAt?: number; // where the stock part sits among the choices (default first): the bench's steps have it in the middle
  stockSets?: PartSets; // for a preset shelf: what picking the stock entry sets
  free?: boolean; // its options cost nothing (kr 0), the tuning bench's
}
