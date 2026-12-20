// The night heist at Gamla Bankgården (#1722), as data: the plan the heist rules in heist.ts step, where its vault
// stands, and the patrols' rounds. The buildings and roads are the real ones in data/vrigstad.json; the vault and the
// bookmark are invented. Plain data, no three.js, no DOM.
import type { HeistPlan } from './heist';
import type { PatrolRoute } from './patrol';

/**
 * The vault's hatch, on the back of Gamla Bankgården (building 9 in the data, Jönköpingsvägen 4), away from the road: the
 * player can't go inside a house, so the strongbox is set into the wall. (x, z) is the hatch's foot against the wall (m);
 * `h` is the way it faces, out of the wall (0 north, π/2 east), the normal of the wall from (−91.7, −33.1) to (−61.5, −30.8).
 */
export const VAULT = { x: -78, z: -32.3, h: 0.076 } as const;

/** how far in front of the hatch you stand to take the loot (m) */
const VAULT_REACH_FROM_M = 1.2;

/**
 * The crosser waiting by the roadside where Ägostigen meets its eastern half, about (104, −52): 3 m to the left of the road
 * as it heads east, facing along it (`h`, as VAULT's).
 */
export const BIKE = { x: 102.8, z: -54.8, h: 1.157 } as const;

/** The heist: from beside the kiosk, to the vault, out to the crosser on Ägostigen. */
export const BANK_HEIST: HeistPlan = {
  id: 'bank',
  start: { x: -13, z: 40, reachM: 4 },
  loot: {
    x: VAULT.x + Math.sin(VAULT.h) * VAULT_REACH_FROM_M,
    z: VAULT.z - Math.cos(VAULT.h) * VAULT_REACH_FROM_M,
    reachM: 1.8,
    name: 'Ängeln',
  },
  exit: { x: BIKE.x, z: BIKE.z, reachM: 3 },
  nightOnly: true,
};

/** The way you face at the start (rad, 0 north, π/2 east): towards the bank. */
export const START_HEADING = Math.atan2(-67 - BANK_HEIST.start.x, -(-25 - BANK_HEIST.start.z));

/** A patrol: its round, and the point of it the car starts from. */
export interface PatrolPlan {
  readonly route: PatrolRoute;
  readonly startLeg: number;
}

/**
 * Two rounds, along the roads' own points. One round the bank's block: Jönköpingsvägen past its front, Kristina Nilssons
 * väg and the lane behind it, then Gerda Wigströms väg back. The other round Torget's square, with the kiosk inside it.
 * Each starts where its car is furthest from the player's start, so the first minute is yours.
 */
export const PATROLS: readonly PatrolPlan[] = [
  {
    route: [
      [-143, -20],
      [-132, -19],
      [-54, -10],
      [-52, -21],
      [-57, -22],
      [-58, -26],
      [-61, -35],
      [-64, -47],
      [-68, -57],
      [-78, -64],
      [-86, -65],
      [-98, -63],
      [-137, -58],
      [-141, -29],
    ],
    startLeg: 10,
  },
  {
    route: [
      [-19, 1],
      [-14, 1],
      [-7, 4],
      [1, 9],
      [6, 13],
      [9, 18],
      [12, 23],
      [14, 30],
      [16, 38],
      [14, 56],
      [11, 71],
      [-38, 65],
      [-39, 54],
      [-23, 42],
      [-18, 32],
      [-19, 21],
      [-25, 1],
    ],
    startLeg: 0,
  },
];
