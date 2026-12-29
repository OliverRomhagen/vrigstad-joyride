// Empty cans (tomburkar): where people leave them about the village, which of those spots have one today, and walking
// over one to put it in your bag, for the pantmaskin at Hemköp (pant.ts). Plain data and functions: no three.js, no DOM.
//
// Its reach rule still lives here, in pickUpCan, beside the drops' own (sim/drops.ts) until a can becomes one of their
// walk-over kinds (#2829): CAN_SPOTS and the day's roll stay here then, and the reach and full-bag rule move there.
import { command, described, group, num, optional } from '#game/command-args';
import type { Commands } from '#game/commands';
import type { RealDate } from '#game/day-cycle';
import { DROP_REACH_UP_M } from '#game/sim/drops';
import { give, type Inventory, type ItemDef, ItemKind, type Items, roomFor } from '#game/sim/inventory';
import { makeRnd } from '#world/random';

/** The empty can (tomburk) as an item: counted, a bagful at most. */
export const TOMBURK: ItemDef = { id: 'tomburk', name: 'Empty can', kind: ItemKind.COUNTED, max: 20 };

/** A spot where people leave a can. `h` is the way a can lying there points (rad; 0 north, π/2 east). */
export interface CanSpot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly h: number;
}

/**
 * Where cans are left: by benches, bus stops, the pizzerias, the sports ground, the lake, Hagabanan's paddock, the EPA
 * gang's bay behind Hemköp and Qstar on the way out. Each is on open ground you can walk to, out of the houses, the
 * solids and the water, off the road and the motocross track, and out in front of a bench, where a sitter's feet are,
 * not under its seat (tests/unit/game/sim/cans.test.ts checks them against the village's data).
 */
export const CAN_SPOTS: readonly CanSpot[] = [
  { id: 'torget-north', x: -3.5, z: 22, h: 0.4 },
  { id: 'torget-south', x: -12, z: 38.5, h: 2.1 },
  { id: 'behind-the-kiosk', x: -25.6, z: 51.5, h: 1.2 },
  { id: 'hemkop-trolleys', x: 36.1, z: 69.4, h: -0.7 },
  { id: 'bench-by-the-museum', x: -59.6, z: -5.3, h: 2.8 },
  { id: 'bench-by-the-bank', x: -129.7, z: -11.2, h: 0.9 },
  { id: 'circle-k', x: -158.3, z: -38.1, h: -1.9 },
  { id: 'bus-stop-east', x: 109.2, z: -48.5, h: 1.6 },
  { id: 'bus-stop-far-east', x: 250.2, z: -113.2, h: -2.4 },
  { id: 'bus-stop-west', x: -583.8, z: -113.4, h: 0.2 },
  { id: 'bus-stop-south', x: -103.8, z: 605.5, h: 2.5 },
  { id: 'church-bench', x: -348.6, z: 75.1, h: -0.5 },
  { id: 'library', x: -237.7, z: -103, h: 1.9 },
  { id: 'school', x: -334.7, z: -86.7, h: -1.1 },
  { id: 'pizzeria-napoli', x: -7.4, z: 71.8, h: 0.6 },
  { id: 'vrigstads-pizzeria', x: 25.3, z: 101, h: -2.9 },
  { id: 'pingstkyrkan', x: 169.1, z: 78.1, h: 1.4 },
  { id: 'anglastugan', x: 160.6, z: -80.2, h: -0.3 },
  { id: 'bench-north', x: -154.4, z: 273.8, h: 2.2 },
  { id: 'bench-east', x: 208, z: 292.8, h: -1.6 },
  { id: 'tallasen-touchline', x: 449.3, z: 213.2, h: 0.1 },
  { id: 'tallasen-boules', x: 483.8, z: 300, h: 3 },
  { id: 'camping', x: -459.2, z: -615, h: -2.2 },
  { id: 'slattsjon-shore', x: -437, z: -800.5, h: 1 },
  { id: 'epa-bay', x: 78, z: 48.5, h: 1.1 },
  { id: 'hagabanan-depa', x: 1365, z: 450, h: -1.3 },
  { id: 'hagabanan-klubbstuga', x: 1330, z: 420, h: 2.6 },
  { id: 'qstar', x: -96.6, z: 741.3, h: -0.4 },
];

/**
 * how many of the spots have a can on a day: enough to fill the bag (TOMBURK.max), on a run out to the edges, Hagabanan
 * and the lake, not round Torget alone
 */
export const CANS_A_DAY = 20;
/** how near (m) you walk to a can to pick it up: a step onto it */
export const CAN_REACH_M = 0.9;
/** the share of the day's cans that lie crushed flat */
const CRUSHED_SHARE = 0.3;
// mixed into the day's number, so the cans' roll is a stream of its own
const CANS_SEED = 0x7a6b;

/** The cans lying about today: by spot, whether one lies there and whether it's crushed. */
export interface CanField {
  /** the day they were rolled for (canDayOf) */
  day: number;
  /** by spot (CAN_SPOTS' order): a can lies there now */
  lyingBySpot: boolean[];
  /** by spot: the can there is crushed flat, which only changes how it looks */
  crushedBySpot: boolean[];
  /** raised whenever a can is taken or laid or the day turns, so what draws the cans knows to lay them again */
  version: number;
}

/** The day a clock is on, as one number for the roll: the real date's, or 0 for the game's own day, which has no date. */
export const canDayOf = (real: RealDate | undefined) => (real ? real.year * 1000 + real.day : 0);

/** The cans of `day`: CANS_A_DAY spots picked by a stream seeded by the day, so every visit on a day finds the same. */
export function rollCans(day: number): CanField {
  const rnd = makeRnd(CANS_SEED ^ Math.imul(day, 0x9e3779b1)),
    order = CAN_SPOTS.map((_, i) => i);
  // a seeded shuffle, the first CANS_A_DAY of it
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const lyingBySpot = CAN_SPOTS.map(() => false),
    crushedBySpot = CAN_SPOTS.map(() => false);
  for (const i of order.slice(0, CANS_A_DAY)) lyingBySpot[i] = true;
  for (let i = 0; i < CAN_SPOTS.length; i++) crushedBySpot[i] = rnd() < CRUSHED_SHARE;
  return { day, lyingBySpot, crushedBySpot, version: 0 };
}

/** Rolls the field again on a new day, the taken cans back with the rest; returns whether it did. */
export function keepDay(field: CanField, day: number): boolean {
  if (field.day === day) return false;
  const { version } = field;
  Object.assign(field, rollCans(day));
  field.version = version + 1;
  return true;
}

/** The spot (its index in CAN_SPOTS) of a can within reach of (x, z), the nearest; -1 when none is. */
export function canNear(field: CanField, x: number, z: number, reachM = CAN_REACH_M): number {
  let best = -1,
    bestD = reachM;
  for (let i = 0; i < CAN_SPOTS.length; i++) {
    if (!field.lyingBySpot[i]) continue;
    const s = CAN_SPOTS[i]!,
      d = Math.hypot(s.x - x, s.z - z);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  }
  return best;
}

/** Takes the can at a spot off the ground, till the next day; false when none lies there. */
export function takeCan(field: CanField, spot: number): boolean {
  if (!field.lyingBySpot[spot]) return false;
  field.lyingBySpot[spot] = false;
  field.version++;
  return true;
}

/** How many cans lie about now. */
export function cansLying(field: CanField): number {
  let n = 0;
  for (const lying of field.lyingBySpot) if (lying) n++;
  return n;
}

/** What walking over a can did. */
export const CanPickup = {
  /** no can in reach */
  NONE: 'none',
  /** it went in your bag */
  TAKEN: 'taken',
  /** your bag is full: it stays lying */
  FULL: 'full',
} as const;
export type CanPickup = (typeof CanPickup)[keyof typeof CanPickup];

// what pickUpCan returns, one for the page: it's asked every step
const _pickup: { result: CanPickup; spot: number } = { result: CanPickup.NONE, spot: -1 };

/**
 * Walking at (x, z), your feet `aboveM` over the ground there (m): a can in reach goes into your bag, unless the bag is
 * full of them, and then it stays lying; none is in reach from a roof or a bridge over it, as with the drops. Returns
 * what happened and the spot it was at (-1 with none), in an object it reuses: read it before the next call.
 */
export function pickUpCan(
  field: CanField,
  items: Items,
  inv: Inventory,
  x: number,
  z: number,
  aboveM = 0,
): { result: CanPickup; spot: number } {
  const spot = Math.abs(aboveM) < DROP_REACH_UP_M ? canNear(field, x, z) : -1;
  _pickup.spot = spot;
  if (spot < 0) _pickup.result = CanPickup.NONE;
  else if (roomFor(items, inv, TOMBURK.id) < 1) _pickup.result = CanPickup.FULL;
  else {
    takeCan(field, spot);
    give(items, inv, TOMBURK.id);
    _pickup.result = CanPickup.TAKEN;
  }
  return _pickup;
}

/** Lays a can at every spot within `radiusM` of (x, z) that has none, for a mode or a test; returns how many it laid. */
export function layCansNear(field: CanField, x: number, z: number, radiusM: number): number {
  let laid = 0;
  for (let i = 0; i < CAN_SPOTS.length; i++) {
    const s = CAN_SPOTS[i]!;
    if (field.lyingBySpot[i] || Math.hypot(s.x - x, s.z - z) > radiusM) continue;
    field.lyingBySpot[i] = true;
    laid++;
  }
  if (laid) field.version++;
  return laid;
}

/** how far (m) round you `cans here` lays cans by default: Torget and Hemköp's door from the middle of the square */
const LAY_RADIUS_M = 80;

/** `cans`: how many lie about and where the nearest is; `cans here [m]` lays one at every spot near you (the pant mode's setup). */
export function registerCanCommands(
  commands: Pick<Commands, 'register'>,
  field: CanField,
  you: { readonly x: number; readonly z: number },
) {
  commands.register(
    'cans',
    group({
      help: 'the empty cans lying about the village today',
      examples: ['cans', 'cans here', 'cans here 200'],
      subcommands: {
        here: command({
          help: 'lay a can at every spot near you that has none',
          args: [optional(described(num('metres', { min: 1, max: 3000 }), 'how far round you (m)'))],
          run: ({ metres }) => {
            const laid = layCansNear(field, you.x, you.z, metres ?? LAY_RADIUS_M);
            return `Laid ${laid} ${laid === 1 ? 'can' : 'cans'}; ${cansLying(field)} lie about now.`;
          },
        }),
      },
      args: [],
      run: () => `${cansLying(field)} of ${CAN_SPOTS.length} spots have a can today.`,
    }),
  );
}
