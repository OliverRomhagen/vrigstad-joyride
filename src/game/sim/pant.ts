// The pantmaskin at Hemköp (#pant): you feed it your empty cans one at a time, it counts them on its screen, now and
// then spits a crushed one back, and at the end prints a pantkvitto worth the deposit, or gives the sum to the club.
// Plain data and functions: no three.js, no DOM. The machine's place, its offer and its commands are pant.ts's.
import { earn, type Wallet } from '#game/economy';
import { countOf, type Inventory, take } from '#game/sim/inventory';
import type { Rnd } from '#world/random';
import { TOMBURK } from './cans';

/** what the machine pays for a can (riksdaler): a can's real deposit in Sweden, 1 krona */
export const PANT_KR = 1;
/** how long the machine takes over each can (s): in through the hole, read, and down with a clunk */
export const FEED_S = 0.4;
/** the odds of a can being spat back out unread: a crushed one now and then */
export const SPIT_ODDS = 1 / 12;
/** the club a donation goes to: Vrigstads IF, whose ground is Tallåsen */
export const PANT_CLUB = 'Vrigstads IF';
/** the seed of the machine's own stream for the spit-back roll, so it shifts no other rolls */
export const PANT_SEED = 5227;

/** What the machine is doing with your cans. */
export interface PantRun {
  /** cans still to feed in this go: those in your bag when you started */
  left: number;
  /** cans it has read and kept this go, which the receipt pays for */
  fed: number;
  /** cans it spat back this go: they're still in your bag */
  spat: number;
  /** time until the next can goes in (s) */
  nextS: number;
}

export const newPantRun = (): PantRun => ({ left: 0, fed: 0, spat: 0, nextS: 0 });

/** Whether the machine is still taking cans in. */
export const isFeeding = (run: PantRun) => run.left > 0;
/** What the receipt would be worth now (riksdaler). */
export const owedKr = (run: PantRun) => run.fed * PANT_KR;

/** Starts feeding every can in your bag; false with none in it, or while it is still feeding. */
export function startFeeding(run: PantRun, inv: Inventory): boolean {
  if (isFeeding(run)) return false;
  const cans = countOf(inv, TOMBURK.id);
  if (cans < 1) return false;
  run.left = cans;
  run.spat = 0;
  run.nextS = FEED_S;
  return true;
}

/** What happened to one can as it went in. */
export const FeedResult = {
  /** read, and down into the machine: it counts */
  FED: 'fed',
  /** spat back out: it stays in your bag */
  SPAT: 'spat',
} as const;
export type FeedResult = (typeof FeedResult)[keyof typeof FeedResult];

/** Feeds the next can: out of your bag and counted, or spat back by the seeded roll. Null with none left to feed. */
export function feedOne(run: PantRun, inv: Inventory, rnd: Rnd): FeedResult | null {
  if (!isFeeding(run)) return null;
  run.left--;
  if (rnd() < SPIT_ODDS) {
    run.spat++;
    return FeedResult.SPAT;
  }
  if (!take(inv, TOMBURK.id)) {
    run.left = 0; // your bag emptied under it (the console's give took them): nothing more to feed
    return null;
  }
  run.fed++;
  return FeedResult.FED;
}

/**
 * Steps the feeding `dt` s on: a can goes in every FEED_S, and `heard` hears what became of it. Returns true on the step
 * the last one went in, when the receipt is ready to choose.
 */
export function stepFeeding(
  run: PantRun,
  inv: Inventory,
  dt: number,
  rnd: Rnd,
  heard: (r: FeedResult) => void,
): boolean {
  if (!isFeeding(run)) return false;
  run.nextS -= dt;
  while (run.nextS <= 0 && isFeeding(run)) {
    run.nextS += FEED_S;
    const r = feedOne(run, inv, rnd);
    if (r) heard(r);
  }
  return !isFeeding(run);
}

/** Prints the pantkvitto: what the cans fed are worth goes into your wallet. Returns the sum, 0 with nothing fed. */
export function payOut(run: PantRun, wallet: Wallet): number {
  if (isFeeding(run)) return 0;
  const kr = owedKr(run);
  if (kr > 0) earn(wallet, kr);
  run.fed = 0;
  return kr;
}

/** Gives what the cans fed are worth to the club instead: nothing for you. Returns the sum given, 0 with nothing fed. */
export function donate(run: PantRun): number {
  if (isFeeding(run)) return 0;
  const kr = owedKr(run);
  run.fed = 0;
  return kr;
}
