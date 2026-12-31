// What the start screen says while the game loads (#542): a plain line for each part the game registers with the loader
// (./loader.ts), and the jokes shown one at a time under it. Lines by the writer agent; English, as UI text is.
import { LoadNeed, type LoadPartInfo } from './loader';

/** The parts the game registers, by id. */
export const LoadPartId = {
  HEIGHTS: 'heights',
  RENDERER: 'renderer',
  GROUND_TEXTURE: 'ground-texture',
  ROADS: 'roads',
  WATER: 'water',
  BUILDINGS: 'buildings',
  STREETS: 'streets',
  VILLAGE: 'village',
  FURNITURE: 'furniture',
  FINISHING: 'finishing',
  COLLISION: 'collision',
  CAR_MODELS: 'car-models',
  BUILDING_MODELS: 'building-models',
  LAB: 'lab',
  TOYS: 'toys',
} as const;
export type LoadPartId = (typeof LoadPartId)[keyof typeof LoadPartId];

/**
 * The game's setup before Start, in the order src/game/main.ts runs it. Weights are each step's rough time in ms on a laptop
 * (M3, a built page, measured 2026-12-24), so the bar moves with the time and not the count. The renderer's start takes
 * about 15 ms on a return visit and longer on a first, when it waits on the GPU's driver: 100 is between the two.
 */
export const SETUP_STEPS: readonly (LoadPartInfo & { id: LoadPartId })[] = [
  { id: LoadPartId.HEIGHTS, line: 'Shaping the terrain…', need: LoadNeed.START, weight: 100 },
  { id: LoadPartId.RENDERER, line: 'Starting the graphics…', need: LoadNeed.START, weight: 100 },
  { id: LoadPartId.GROUND_TEXTURE, line: 'Painting the ground…', need: LoadNeed.START, weight: 110 },
  { id: LoadPartId.ROADS, line: 'Laying the roads…', need: LoadNeed.START, weight: 50 },
  { id: LoadPartId.WATER, line: 'Filling the lake and rivers…', need: LoadNeed.START, weight: 40 },
  { id: LoadPartId.BUILDINGS, line: 'Raising the houses…', need: LoadNeed.START, weight: 200 },
  { id: LoadPartId.STREETS, line: 'Lining the streets…', need: LoadNeed.START, weight: 450 },
  { id: LoadPartId.VILLAGE, line: 'Waking up the village…', need: LoadNeed.START, weight: 150 },
  { id: LoadPartId.FURNITURE, line: 'Placing lamps and benches…', need: LoadNeed.START, weight: 400 },
  { id: LoadPartId.FINISHING, line: 'Finishing up…', need: LoadNeed.START, weight: 700 },
];

/** Rapier's world, fetched after the page has loaded (1.65 MB compressed); the game plays on its own collisions without it. */
export const COLLISION_PART: LoadPartInfo = { line: 'Building the collision layer…', need: LoadNeed.OPTIONAL };
export const COLLISION_FAILED = 'Playing with simpler collisions';

/** The cars' models, each loaded the first time its kind of car comes near; a car is drawn as simple shapes until then. */
export const CAR_MODELS_PART: LoadPartInfo = { line: 'Loading car models…', need: LoadNeed.OPTIONAL };
export const CAR_MODELS_FAILED = 'Some cars are drawn as simple shapes';

/**
 * The two churches modelled in Blender (src/game/render/landmark-glb.ts), fetched while the setup runs and waited for at the
 * landmarks; a church that fails is drawn as its plain masses. Weighed as a quick download, 250 kB in all.
 */
export const BUILDING_MODELS_PART: LoadPartInfo = {
  line: 'Loading the church models…',
  need: LoadNeed.START,
  weight: 50,
};
export const BUILDING_MODELS_FAILED = 'A church is drawn as a plain building';

/** The RC toys' code by Lillebror (#703), files of their own fetched after the page; the game plays on without them. */
export const TOYS_PART: LoadPartInfo = { line: 'Loading the RC toys…', need: LoadNeed.OPTIONAL };
export const TOYS_FAILED = 'The RC toys failed to load';

/** The code of the lab experiments switched on, files of their own fetched after the page (#1267), counted by file, not by experiment; one that fails is left out. */
export const LAB_PART: LoadPartInfo = { line: 'Loading lab files…', need: LoadNeed.OPTIONAL };
export const LAB_FAILED = 'A lab experiment failed to load';

/** The jokes under the line, a new one every JOKE_S, shuffled, none again until all have shown. */
export const LOADING_JOKES: readonly string[] = [
  'Creating bananas…',
  'Counting the moose twice…',
  'Warming up the EPA-traktor…',
  'Restocking the snus…',
  'Putting the coffee on…',
  'Baking kanelbullar for fika…',
  'Herding the cats…',
  'Waxing the Volvos…',
  'Scratching a trisslott…',
  'Teaching moose to look both ways…',
  'Polishing the raggare chrome…',
  'Sweeping Torget…',
  'Checking Slättsjön is still wet…',
  'Pouring länsman a coffee…',
  'Grilling the korv…',
  'Mowing the verges…',
  'Ironing the gardiner…',
  'Lining up the mailboxes…',
  'Feeding the cats (again)…',
  'Pumping up the bike tyres…',
  'Asking a moose for directions…',
  'Measuring 30 km/h very carefully…',
  'Stacking the firewood…',
  'Painting it all Falu red…',
  'Reticulating Småland…',
  'Picking lingon…',
  'Tuning the dansband…',
  'Agreeing it is lagom…',
];
/** How long each joke shows (s): a fast load shows one or two, so they don't read as canned. */
export const JOKE_S = 2.5;

/** The jokes in a shuffled order (Fisher–Yates), from `rnd`: one round of the pool, none twice. */
export function shuffledJokes(rnd: () => number, jokes: readonly string[] = LOADING_JOKES): string[] {
  const order = [...jokes];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}
