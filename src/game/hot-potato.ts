// Het potatis, the kiosk's second game: a bomb goes round the village folk until its secret fuse runs out, and whoever holds it then is out. The last one left wins.
// The others are names in toasts for now, with no bodies yet. main.ts passes in the rolls, the toasts, the wallet and the win effects. No three.js or DOM here.
import { brokeLine, earn, fmtKr, pay, type Wallet } from './economy';

export const POTATO_KR = 20; // what a round costs at the kiosk
export const POTATO_PRIZE_KR = 300; // for the last one standing
const FUSE_MIN_S = 6, // each round's fuse is secret: it's this long, drawn between the two
  FUSE_MAX_S = 14;
const HOLD_MIN_S = 1.5, // how long a village player keeps it before passing it on
  HOLD_MAX_S = 4;

/** The players; index 0 is you. Fictional names, in the village's own voices. */
export const POTATO_NAMES = ['Du', 'Birgitta', 'Gunnar', 'Lasse', 'Ingrid'] as const;
const PASS_LINES = ['Här, ta dä!', 'Fy, dä ä varmt!', 'Ta dä, va snäll.', 'Nä, dä ä din!', 'Här kommer dä!'];

/** What a round reads from the rest of the game. */
export interface HotPotatoDeps {
  random(): number; // the round's own seeded stream
  toast(msg: string, secs?: number, cls?: string): void;
  holdsIt(): void; // the potato is yours: main opens the menu to pass it on
  wallet: Wallet;
  celebrate(kr: number): void; // a win's effects
}

/** One round of het potatis. Not running until start(). */
export class HotPotato {
  playing = false;
  holder = -1; // index into POTATO_NAMES; -1 between rounds
  fuse = 0; // s until the bomb goes off, secret
  hold = 0; // s until the village player holding it passes it on
  aliveByPlayer: boolean[] = [];
  private readonly g: HotPotatoDeps;

  constructor(g: HotPotatoDeps) {
    this.g = g;
  }

  /** You hold the potato now, so the pass menu should be up. */
  get holding(): boolean {
    return this.playing && this.holder === 0;
  }

  /** Pays for a round and starts it, unless one is running. */
  start(): boolean {
    if (this.playing) return false;
    if (!pay(this.g.wallet, POTATO_KR)) {
      this.g.toast(brokeLine(POTATO_KR), 3);
      return false;
    }
    this.aliveByPlayer = POTATO_NAMES.map(() => true);
    this.playing = true;
    this.g.toast('Het potatis! Skicka vidare innan dä smäller.', 3);
    this.round(this.pick(this.living(-1)));
    return true;
  }

  /** The players you can pass to: everyone still in but you. */
  targets(): number[] {
    return this.living(0);
  }

  /** You pass the potato to player `to`. Ignored unless you hold it and they are still in. */
  pass(to: number) {
    if (!this.holding || to === 0 || !this.aliveByPlayer[to]) return;
    this.g.toast('”' + this.line() + ' ' + POTATO_NAMES[to] + '.”', 2);
    this.land(to);
  }

  update(dt: number) {
    if (!this.playing) return;
    this.fuse -= dt;
    if (this.holder > 0) {
      this.hold -= dt;
      if (this.hold <= 0) this.passOn();
    }
    if (this.fuse <= 0) this.boom();
  }

  // a village player passes it to someone else still in
  private passOn() {
    const from = this.holder;
    const to = this.pick(this.living(from));
    this.g.toast(POTATO_NAMES[from] + ': ”' + this.line() + '”', 2);
    this.land(to);
  }

  // the bomb goes off in whoever holds it: that one is out, and a new fuse starts unless the game is over
  private boom() {
    const out = this.holder;
    this.aliveByPlayer[out] = false;
    if (out === 0) {
      this.playing = false;
      this.g.toast('”Å nä, dä smällde ju i händerna på mej!” Du ä ute.', 4);
      return;
    }
    if (this.living(-1).length === 1) {
      this.playing = false;
      earn(this.g.wallet, POTATO_PRIZE_KR);
      this.g.celebrate(POTATO_PRIZE_KR);
      this.g.toast('”Vinst! Du ä kvar sist!” +' + fmtKr(POTATO_PRIZE_KR), 4, 'win');
      return;
    }
    this.g.toast('BOM! ' + POTATO_NAMES[out] + ' ä ute.', 3);
    this.round(this.pick(this.living(-1)));
  }

  private round(to: number) {
    this.fuse = FUSE_MIN_S + this.g.random() * (FUSE_MAX_S - FUSE_MIN_S);
    this.land(to);
  }

  private land(to: number) {
    this.holder = to;
    if (to === 0) this.g.holdsIt();
    else this.hold = HOLD_MIN_S + this.g.random() * (HOLD_MAX_S - HOLD_MIN_S);
  }

  // the players still in, except `not` (-1 leaves none out)
  private living(not: number): number[] {
    return this.aliveByPlayer.flatMap((a, i) => (a && i !== not ? [i] : []));
  }

  private line(): string {
    return PASS_LINES[Math.floor(this.g.random() * PASS_LINES.length)];
  }

  private pick(from: number[]): number {
    return from[Math.floor(this.g.random() * from.length)];
  }
}
