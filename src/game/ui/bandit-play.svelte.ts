// FRUKT, the one-armed bandit on Janne Vegas (#2999), playing on the machine: the rules of sim/bandit.ts with the
// machine's credit and stake (slot-machine.svelte.ts), the reels' stops timed for the eye, and the keys. BanditView.svelte
// draws it. Page code: it takes keys and runs timers.
import { fmtKr } from '#game/economy';
import {
  BANDIT_PAYS,
  type Bandit,
  BanditSymbol,
  betweenSpins,
  DoubleGuess,
  type DoubleResult,
  doubleRefusal,
  guessDouble,
  holdRefusal,
  newBandit,
  REELS,
  type SpinResult,
  spinBandit,
  spinRefusal,
  startDouble,
  symbolOn,
  takeWin,
  toggleHold,
} from '#game/sim/bandit';
import type { SlotCabinet, SlotGameSession } from './slot-machine.svelte';

/** The game's keys, as its buttons name them. The machine's own (Esc, C, I, M) are slot-machine.svelte.ts's. */
export const BANDIT_KEYS = {
  HOLD: { CODES: ['Digit1', 'Digit2', 'Digit3'], LABELS: ['1', '2', '3'] },
  /** SPELA, and again while the reels turn to stop them at once */
  SPIN: { CODES: ['Space', 'Enter', 'NumpadEnter'], LABEL: 'Space' },
  TAKE: { CODE: 'KeyT', LABEL: 'T' },
  DOUBLE: { CODE: 'KeyD', LABEL: 'D' },
  HIGH: { CODES: ['ArrowUp', 'KeyH'], LABEL: 'H' },
  LOW: { CODES: ['ArrowDown', 'KeyL'], LABEL: 'L' },
} as const;
const HOLD_CODES: readonly string[] = BANDIT_KEYS.HOLD.CODES,
  SPIN_CODES: readonly string[] = BANDIT_KEYS.SPIN.CODES,
  HIGH_CODES: readonly string[] = BANDIT_KEYS.HIGH.CODES,
  LOW_CODES: readonly string[] = BANDIT_KEYS.LOW.CODES;

/** When each reel stops after SPELA (ms), left to right. */
const REEL_STOP_MS = [900, 1150, 1400] as const;
/** With less motion asked for, every reel shows its result at once, after this short fade (ms). */
const CALM_STOP_MS = 250;
/** How long a win blinks (ms): at 2 Hz, four blinks, then it holds still. */
const WIN_BLINK_MS = 2000;

/** Each symbol's name as spoken to a screen reader: three of them. */
/** A Dubbla card's suit: only its look, as the rules play on rank alone. */
export const Suit = { HEARTS: 'hearts', DIAMONDS: 'diamonds', CLUBS: 'clubs', SPADES: 'spades' } as const;
export type Suit = (typeof Suit)[keyof typeof Suit];
const SUITS: readonly Suit[] = Object.values(Suit);
/** The hearts and diamonds are red, the clubs and spades black. */
export const isRedSuit = (suit: Suit) => suit === Suit.HEARTS || suit === Suit.DIAMONDS;
/** What a card's corner shows for its rank, aces low as the rules count them (CARD.MIN). */
export const rankPrinted = (rank: number) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[rank] ?? String(rank);
const RANK_SPOKEN: Record<number, string> = { 1: 'ace', 11: 'jack', 12: 'queen', 13: 'king' };
/** A card as a screen reader says it: "the queen of spades". */
export const cardSpoken = (rank: number, suit: Suit) => `the ${RANK_SPOKEN[rank] ?? rank} of ${suit}`;

export const SYMBOL_SPOKEN: Record<BanditSymbol, string> = {
  [BanditSymbol.SEVEN]: 'sevens',
  [BanditSymbol.BAR]: 'bars',
  [BanditSymbol.BELL]: 'bells',
  [BanditSymbol.LINGON]: 'lingonberries',
  [BanditSymbol.PLUM]: 'plums',
  [BanditSymbol.LEMON]: 'lemons',
  [BanditSymbol.CHERRY]: 'cherries',
};

export class BanditPlay implements SlotGameSession {
  readonly bandit: Bandit = $state(newBandit());
  /** reels stopped since the last SPELA: fewer than REELS while they turn */
  stopped = $state<number>(REELS);
  /** the last spin's result, shown once the reels stop */
  result = $state.raw<SpinResult | null>(null);
  /** the last guess in Dubbla, its card shown until the next press */
  lastDouble = $state.raw<DoubleResult | null>(null);
  /** the win blinks: only just after the reels stop, and never with less motion asked for */
  blinking = $state(false);
  /** what the last spin won (kr), before any double: for the test hook */
  lastWinKr = $state(0);
  private readonly m: SlotCabinet;
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor(m: SlotCabinet) {
    this.m = m;
  }

  get rounds() {
    return this.bandit.spins;
  }
  get spinning() {
    return this.stopped < REELS;
  }
  get betweenRounds() {
    return !this.spinning && betweenSpins(this.bandit);
  }
  /** the win waiting to be taken or doubled (kr), once the reels show it */
  get winKr() {
    return this.spinning ? 0 : this.bandit.winKr;
  }
  get canSpin() {
    return !this.spinning && spinRefusal(this.bandit, this.m.credit, this.m.stake) === null;
  }
  canHold(i: number) {
    return !this.spinning && holdRefusal(this.bandit, i) === null;
  }
  get canDouble() {
    return !this.spinning && doubleRefusal(this.bandit) === null;
  }
  get doubling() {
    return this.bandit.double;
  }
  /** the player asked for less motion: a win jumps into VINST rather than counting up */
  get calm() {
    return this.m.calm;
  }
  /** the win table's rows, best first, each paying at the current stake */
  get pays() {
    return BANDIT_PAYS.map(p => ({ ...p, kr: p.times * this.m.stake }));
  }

  /** Whether reel `i` is still turning: a held reel never turns, it stays where it was. */
  turning(i: number) {
    return i >= this.stopped && !this.keeps(i);
  }
  /** Whether reel `i` was held for the spin under way, and so stays still through it. */
  keeps(i: number) {
    return this.spinning && !!this.result?.kept[i];
  }

  hold = (i: number) => {
    if (!this.spinning && toggleHold(this.bandit, i) === null)
      this.m.say(`Reel ${i + 1} ${this.bandit.held[i] ? 'held' : 'let go'}.`);
  };

  /** SPELA: the stake goes, the result is drawn, and the reels stop one by one; pressed again, they stop at once. */
  spin = () => {
    if (this.spinning) return this.stopNow();
    const r = spinBandit(this.bandit, this.m.credit, this.m.stake, this.m.rnd);
    if (typeof r === 'string') return;
    this.result = r;
    this.lastDouble = null;
    this.blinking = false;
    this.lastWinKr = r.winKr;
    this.clearTimers();
    this.stopped = 0;
    const stops = this.m.calm ? REEL_STOP_MS.map(() => CALM_STOP_MS) : REEL_STOP_MS;
    for (let i = 0; i < REELS; i++) {
      const timer = setTimeout(() => {
        this.stopped = Math.max(this.stopped, i + 1);
        if (this.stopped === REELS) this.landed();
      }, stops[i]);
      this.timers.push(timer);
    }
  };

  private stopNow() {
    this.clearTimers();
    this.stopped = REELS;
    this.landed();
  }

  // the reels are still: say what they show, and blink a win
  private landed() {
    const r = this.result;
    if (!r) return;
    if (r.times > 0) {
      this.m.say(`Three ${SYMBOL_SPOKEN[symbolOn(this.bandit, 0)]}, win ${fmtKr(r.winKr)}.`);
      if (!this.m.calm) {
        this.blinking = true;
        this.timers.push(setTimeout(() => (this.blinking = false), WIN_BLINK_MS));
      }
    } else this.m.say('No win.');
  }

  /** TA VINST: the win into the credit. */
  take = () => {
    if (this.spinning) return;
    const kr = this.bandit.winKr;
    if (takeWin(this.bandit, this.m.credit) === null) {
      this.blinking = false;
      this.lastDouble = null;
      this.m.say(`${fmtKr(kr)} to your credit.`);
    }
  };

  /**
   * The suit Dubbla's card of `rank` is drawn in: your card (`turned` false) or the one you guess. Picked from the
   * rank and the spin, not from the machine's stream, as it changes nothing, so the same card keeps its suit as it
   * turns and a double's odds draw nothing extra.
   */
  suitOf(rank: number, turned: boolean) {
    return SUITS[(rank * 5 + this.bandit.spins * 3 + (turned ? 1 : 0)) % SUITS.length];
  }

  /** DUBBLA: a card is shown, and HÖG or LÅG is guessed against it. */
  double = () => {
    if (this.spinning || startDouble(this.bandit, this.m.rnd) !== null) return;
    this.blinking = false;
    this.lastDouble = null;
    const ref = this.bandit.double?.ref ?? 0;
    this.m.say(
      `Double ${fmtKr(this.bandit.winKr)}: the card is ${cardSpoken(ref, this.suitOf(ref, false))}. Higher or lower?`,
    );
  };

  guess = (g: DoubleGuess) => {
    const r = guessDouble(this.bandit, g, this.m.rnd);
    if (typeof r === 'string') return;
    this.lastDouble = r;
    this.m.say(
      `The card is ${cardSpoken(r.card, this.suitOf(r.card, true))}: ${r.card > r.ref ? 'higher' : 'lower'}. ${r.won ? `You win ${fmtKr(r.winKr)}.` : 'You lose the win.'}`,
    );
  };

  takeKey(e: KeyboardEvent): boolean {
    const code = e.code,
      hold = HOLD_CODES.indexOf(code);
    if (this.bandit.double) {
      if (HIGH_CODES.includes(code)) this.guess(DoubleGuess.HIGH);
      else if (LOW_CODES.includes(code)) this.guess(DoubleGuess.LOW);
      else return false;
    } else if (hold >= 0) this.hold(hold);
    else if (SPIN_CODES.includes(code)) this.spin();
    else if (code === BANDIT_KEYS.TAKE.CODE) this.take();
    else if (code === BANDIT_KEYS.DOUBLE.CODE) this.double();
    else return false;
    return true;
  }

  settle() {
    // only reels still turning land: landing again would say the last spin's result over again
    if (this.spinning) this.stopNow();
    if (this.bandit.winKr > 0) {
      this.bandit.double = null;
      takeWin(this.bandit, this.m.credit);
    }
  }

  stop() {
    this.clearTimers();
  }

  private clearTimers() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
  }
}
