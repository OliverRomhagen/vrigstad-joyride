// Janne Vegas's first game (#2999): a three-reel one-armed bandit with Håll and Dubbla, as the 90s Swedish restaurant and
// ferry machines played. Only the game: what a spin, a hold and a double do to a credit at a stake. The machine around
// it (putting money in, the stake, picking a game, the screen, leaving) is slot-machine.svelte.ts's, the same for
// every game on it, and the vinstplan is economy.ts's.
// Plain data and functions: no three.js, no DOM.
//
// Every result is drawn before anything is shown: a spin draws its win from SLOT_PLAN, then picks reels that show it;
// a double draws win or lose as a fair coin, then picks a card that shows it. Nothing the player sees or does changes
// the odds, so the return is the plan's whatever they hold, and a card shown before a guess tells them nothing.
//
// Håll: a held reel always stays, as a player holding it expects. A win is three of one symbol on the line, so under a
// hold the only win there is is the held symbol's, and only reels showing one symbol can be held together. A spin with
// a hold draws from its own plan instead: the held symbol's three, or a loss, as often as gives back the vinstplan's
// return. So holding a cherry wins the stake back most spins and holding a seven rarely hits 777, and either way the
// return is the plan's (the unit tests check it).
import { earn, pay, SLOT_DOUBLE_CAP, SLOT_PLAN, SLOT_SPINS, slotTimes, type Wallet } from '#game/economy';
import type { Rnd } from '#world/random';

/** What a reel can show. */
export const BanditSymbol = {
  SEVEN: 'seven',
  BAR: 'bar',
  BELL: 'bell',
  LINGON: 'lingon',
  PLUM: 'plum',
  LEMON: 'lemon',
  CHERRY: 'cherry',
} as const;
export type BanditSymbol = (typeof BanditSymbol)[keyof typeof BanditSymbol];

/**
 * The win table, best first: three of `symbol` on the line pays `times` the stake. The multipliers are exactly
 * SLOT_PLAN's, one symbol each, so a drawn win has one way to show (a unit test checks). The top four are what the
 * machine in the room prints on its screen (render/pizzeria.ts).
 */
export const BANDIT_PAYS: readonly { readonly symbol: BanditSymbol; readonly times: number }[] = [
  { symbol: BanditSymbol.SEVEN, times: 100 },
  { symbol: BanditSymbol.BAR, times: 50 },
  { symbol: BanditSymbol.BELL, times: 25 },
  { symbol: BanditSymbol.LINGON, times: 10 },
  { symbol: BanditSymbol.PLUM, times: 5 },
  { symbol: BanditSymbol.LEMON, times: 2 },
  { symbol: BanditSymbol.CHERRY, times: 1 },
];

const S = BanditSymbol;
/** The symbols round each reel, in order: the reel stops with one of them on the line, its neighbours above and below.
 * Every symbol is on it, and no two the same side by side. */
export const REEL_STRIP: readonly BanditSymbol[] = [
  S.SEVEN,
  S.CHERRY,
  S.LEMON,
  S.BELL,
  S.PLUM,
  S.BAR,
  S.LINGON,
  S.CHERRY,
  S.LEMON,
  S.PLUM,
  S.BELL,
  S.LINGON,
  S.LEMON,
  S.CHERRY,
  S.PLUM,
  S.BAR,
];

/** How many reels: the line is one symbol from each. */
export const REELS = 3;
/** How many reels can be held at once: holding all three would only show the same loss again. */
export const MAX_HELD = 2;
/** Dubbla's cards run from ace (1) to king (13). */
export const CARD = { MIN: 1, MAX: 13 } as const;

/** What the player guesses the next card is, against the card shown. */
export const DoubleGuess = { HIGH: 'high', LOW: 'low' } as const;
export type DoubleGuess = (typeof DoubleGuess)[keyof typeof DoubleGuess];

/** Why the game refused a press: the machine greys the button that would do it. */
export const BanditRefusal = {
  /** less credit than the stake */
  NO_CREDIT: 'no-credit',
  /** a win waits to be taken or doubled first */
  WIN_WAITING: 'win-waiting',
  /** no win to take or double */
  NO_WIN: 'no-win',
  /** doubling would win more than SLOT_DOUBLE_CAP times the stake */
  OVER_CAP: 'over-cap',
  /** Dubbla is under way: guess first */
  DOUBLING: 'doubling',
  /** no Dubbla under way to guess in */
  NOT_DOUBLING: 'not-doubling',
  /** Håll isn't offered: the last spin won, or nothing has been spun */
  NO_HOLD: 'no-hold',
  /** MAX_HELD reels are held already */
  HOLD_LIMIT: 'hold-limit',
  /** a held reel shows another symbol: held together, no three could ever land */
  HOLD_MISMATCH: 'hold-mismatch',
} as const;
export type BanditRefusal = (typeof BanditRefusal)[keyof typeof BanditRefusal];

/** A double under way: the card shown, which the player guesses the next one against. */
export interface DoubleRound {
  readonly ref: number;
}

/** The game's state: plain data, changed only by the functions below. The stake is the machine's, passed in. */
export interface Bandit {
  /** the stake the waiting win was played at (kr): Dubbla's cap counts in it */
  winStake: number;
  /** the index in REEL_STRIP each reel shows on the line */
  stops: number[];
  /** the reels held for the next spin */
  held: boolean[];
  /** Håll is offered for the next spin: the last one lost */
  canHold: boolean;
  /** a win not yet taken (kr): Ta vinst puts it in the credit, Dubbla plays it */
  winKr: number;
  /** a double under way, or null */
  double: DoubleRound | null;
  /** spins played */
  spins: number;
}

/** A new game, its reels on a losing line: the seven, the lingon and the bell its screen shows in the room. */
export const newBandit = (): Bandit => ({
  winStake: 0,
  stops: [0, 6, 3],
  held: [false, false, false],
  canHold: false,
  winKr: 0,
  double: null,
  spins: 0,
});

/** The symbol reel `i` shows on the line. */
export const symbolOn = (b: Pick<Bandit, 'stops'>, i: number) => REEL_STRIP[b.stops[i]];

/** What the vinstplan gives back of every krona staked: about 0.87. */
const PLAN_RETURN = SLOT_PLAN.reduce((sum, [times, spins]) => sum + times * spins, 0) / SLOT_SPINS;

/**
 * A held spin's win, in multiples of the stake, from a roll in [0, 1): the held symbol's three as often as gives back
 * PLAN_RETURN (a cherry's stake back 87 % of the time, a seven's 100× under 1 %), else a loss.
 */
export function heldTimes(symbol: BanditSymbol, r: number): number {
  const times = BANDIT_PAYS.find(p => p.symbol === symbol)?.times ?? 0;
  return times > 0 && r < Math.min(1, PLAN_RETURN / times) ? times : 0;
}

/** The symbol whose three pay `times` the stake, or null for a losing spin. */
const symbolPaying = (times: number): BanditSymbol | null => BANDIT_PAYS.find(p => p.times === times)?.symbol ?? null;

/** What the line pays, in multiples of the stake: 0 unless all three reels show one symbol. */
export function lineTimes(symbols: readonly BanditSymbol[]): number {
  const [first] = symbols;
  if (!symbols.every(s => s === first)) return 0;
  return BANDIT_PAYS.find(p => p.symbol === first)?.times ?? 0;
}

// the strip's indices that show `symbol`, and those that don't
const stopsOf = (symbol: BanditSymbol) => REEL_STRIP.flatMap((s, i) => (s === symbol ? [i] : []));
const stopsNotOf = (symbol: BanditSymbol) => REEL_STRIP.flatMap((s, i) => (s === symbol ? [] : [i]));
const pickFrom = (a: readonly number[], rnd: Rnd) => a[Math.floor(rnd() * a.length)];

/** Whether the game is between rounds, where the machine may change the stake or go back to its menu: no win waiting,
 * no double under way. */
export const betweenSpins = (b: Bandit) => b.winKr === 0 && !b.double;

/** Why reel `i` can't be held now, or null when it can: a reel already held can always be let go. */
export function holdRefusal(b: Bandit, i: number): BanditRefusal | null {
  if (!betweenSpins(b)) return b.double ? BanditRefusal.DOUBLING : BanditRefusal.WIN_WAITING;
  if (!b.canHold) return BanditRefusal.NO_HOLD;
  if (b.held[i]) return null;
  if (b.held.filter(Boolean).length >= MAX_HELD) return BanditRefusal.HOLD_LIMIT;
  if (b.held.some((h, k) => h && symbolOn(b, k) !== symbolOn(b, i))) return BanditRefusal.HOLD_MISMATCH;
  return null;
}

/** HÅLL on reel `i`: held for the next spin only, or let go again. */
export function toggleHold(b: Bandit, i: number): BanditRefusal | null {
  const why = holdRefusal(b, i);
  if (why) return why;
  b.held[i] = !b.held[i];
  return null;
}

/** What a spin came to. */
export interface SpinResult {
  /** what it won, in multiples of the stake: 0 for a loss */
  readonly times: number;
  /** what it won (kr): it waits in `winKr` */
  readonly winKr: number;
  /** the reels that were held, which stayed where they were */
  readonly kept: readonly boolean[];
}

/** Why a spin can't start now, or null when it can. */
export function spinRefusal(b: Bandit, credit: Readonly<Wallet>, stake: number): BanditRefusal | null {
  if (b.double) return BanditRefusal.DOUBLING;
  if (b.winKr > 0) return BanditRefusal.WIN_WAITING;
  if (credit.kr < stake) return BanditRefusal.NO_CREDIT;
  return null;
}

/**
 * SPELA: takes `stake` from `credit`, draws the result from the plan (or with a hold, from heldTimes), then stops the
 * reels that weren't held on a line that shows it (see the top of the file). A win waits in `winKr`.
 */
export function spinBandit(b: Bandit, credit: Wallet, stake: number, rnd: Rnd): SpinResult | BanditRefusal {
  const why = spinRefusal(b, credit, stake);
  if (why) return why;
  pay(credit, stake);
  const kept = b.canHold ? b.held.slice() : b.held.map(() => false);
  const heldAt = kept.indexOf(true);
  // first, before anything about the reels is picked
  const times = heldAt < 0 ? slotTimes(rnd()) : heldTimes(symbolOn(b, heldAt), rnd());
  const symbol = symbolPaying(times);
  const stops = b.stops.slice();
  for (let i = 0; i < REELS; i++) {
    if (kept[i]) continue;
    stops[i] = symbol ? pickFrom(stopsOf(symbol), rnd) : Math.floor(rnd() * REEL_STRIP.length);
  }
  // a loss that landed on three of a kind: the last reel that spun moves off it. At most MAX_HELD are kept, so one spun
  if (!symbol && lineTimes(stops.map(s => REEL_STRIP[s])) > 0) {
    const last = kept.lastIndexOf(false);
    stops[last] = pickFrom(stopsNotOf(REEL_STRIP[stops[last]]), rnd);
  }
  b.stops = stops;
  b.held = b.held.map(() => false);
  b.canHold = times === 0;
  b.winKr = times * stake;
  b.winStake = stake;
  b.spins++;
  return { times, winKr: b.winKr, kept };
}

/** TA VINST: the waiting win into the credit. */
export function takeWin(b: Bandit, credit: Wallet): BanditRefusal | null {
  if (b.winKr <= 0) return BanditRefusal.NO_WIN;
  earn(credit, b.winKr);
  b.winKr = 0;
  b.double = null;
  return null;
}

/** Why the waiting win can't be doubled now, or null when it can. */
export function doubleRefusal(b: Bandit): BanditRefusal | null {
  if (b.double) return BanditRefusal.DOUBLING;
  if (b.winKr <= 0) return BanditRefusal.NO_WIN;
  if (b.winKr * 2 > SLOT_DOUBLE_CAP * b.winStake) return BanditRefusal.OVER_CAP;
  return null;
}

/** DUBBLA: shows a card, from 2 to queen, so the next can always be higher or lower; the player then guesses. */
export function startDouble(b: Bandit, rnd: Rnd): BanditRefusal | null {
  const why = doubleRefusal(b);
  if (why) return why;
  b.double = { ref: CARD.MIN + 1 + Math.floor(rnd() * (CARD.MAX - CARD.MIN - 1)) };
  return null;
}

/** What a guess came to. */
export interface DoubleResult {
  /** the card shown before the guess */
  readonly ref: number;
  /** the card turned: never the same as `ref` */
  readonly card: number;
  readonly won: boolean;
  /** the win now waiting (kr): doubled, or 0 */
  readonly winKr: number;
}

/**
 * HÖG or LÅG: draws win or lose as a fair coin first, then turns a card higher or lower than the one shown as that
 * needs. A won double waits to be taken or doubled again; a lost one is gone.
 */
export function guessDouble(b: Bandit, guess: DoubleGuess, rnd: Rnd): DoubleResult | BanditRefusal {
  const round = b.double;
  if (!round) return BanditRefusal.NOT_DOUBLING;
  const won = rnd() < 0.5; // first, before the card
  const higher = won === (guess === DoubleGuess.HIGH);
  const { ref } = round;
  const card = higher
    ? ref + 1 + Math.floor(rnd() * (CARD.MAX - ref))
    : CARD.MIN + Math.floor(rnd() * (ref - CARD.MIN));
  b.double = null;
  b.winKr = won ? b.winKr * 2 : 0;
  return { ref, card, won, winKr: b.winKr };
}

/** The salt the game's stream mixes into the trisslott's seed (trisslottSeed): `?seed=` pins both, yet they differ. */
export const BANDIT_SEED_SALT = 0x2999;
