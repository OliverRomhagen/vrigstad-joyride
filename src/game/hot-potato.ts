// Het potatis, the kiosk's second game: a bomb goes round the village folk until its secret fuse runs out, and whoever holds it then is out. The last one left wins.
// The others are names in toasts for now, with no bodies yet. main.ts passes in the rolls, the toasts, the wallet and the win effects. No three.js or DOM here.
import { brokeLine, earn, fmtKr, pay, type Wallet } from './economy';

/** The players; index 0 is you. Fictional names, in the village's own voices. */
export const POTATO_NAMES = ['Du', 'Birgitta', 'Gunnar', 'Lasse', 'Ingrid'] as const;

export const POTATO_KR = 20; // what a round costs at the kiosk
// the pot: everyone's fee. With the hold below you win about 1 round in 5 passing at once (0.3 s), 1 in 7 at 1 s, so a
// round pays back at most what it costs
export const POTATO_PRIZE_KR = POTATO_KR * POTATO_NAMES.length;
const FUSE_MIN_S = 6, // each round's fuse is secret: it's this long, drawn between the two
  FUSE_MAX_S = 14;
const HOLD_MIN_S = 1.5, // how long a village player keeps it before passing it on
  HOLD_MAX_S = 4;
// you keep it at least this long, about a village player's average, before you can pass it: passing at once won 4
// rounds in 5
export const YOUR_HOLD_S = 2.5;
const PASS_LINES = ['Här, ta dä!', 'Fy, dä ä varmt!', 'Ta dä, va snäll.', 'Nä, dä ä din!', 'Här kommer dä!'];

/** What a round reads from the rest of the game. */
export interface HotPotatoDeps {
  random(): number; // the round's own seeded stream
  toast(msg: string, secs?: number, cls?: string): void;
  holdsIt(): void; // you can pass the potato on now: main opens the menu to pass it
  atKiosk(): boolean; // you're still at the kiosk; leaving it (or driving off) loses the round
  wallet: Wallet;
  celebrate(kr: number): void; // a win's effects
}

/** One round of het potatis. Not running until start(). */
export class HotPotato {
  playing = false;
  holder = -1; // index into POTATO_NAMES; only means something while playing
  fuse = 0; // s until the bomb goes off, secret
  hold = 0; // s until the village player holding it passes it on, or until you can
  aliveByPlayer: boolean[] = [];
  private readonly g: HotPotatoDeps;

  constructor(g: HotPotatoDeps) {
    this.g = g;
  }

  /** You hold the potato now. */
  get holding(): boolean {
    return this.playing && this.holder === 0;
  }

  /** You've held it long enough to pass it, so the pass menu should be up. */
  get canPass(): boolean {
    return this.holding && this.hold <= 0;
  }

  /** Pays for a round and starts it, unless one is running. */
  start(): boolean {
    if (this.playing) {
      this.g.toast('Potatisen ä redan igång!', 2);
      return false;
    }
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

  /** You pass the potato to player `to`. Ignored unless you can pass it and they are still in. */
  pass(to: number) {
    if (!this.canPass || to === 0 || !this.aliveByPlayer[to]) return;
    this.g.toast('”' + this.line() + ' ' + POTATO_NAMES[to] + '.”', 2);
    this.land(to);
  }

  update(dt: number) {
    if (!this.playing) return;
    if (!this.g.atKiosk()) {
      this.aliveByPlayer[0] = false;
      this.playing = false;
      this.g.toast('Du gick därifrån. Du ä ute ur potatisen.', 3);
      return;
    }
    this.fuse -= dt;
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold <= 0) {
        if (this.holder === 0) this.g.holdsIt();
        else this.passOn();
      }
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
    if (to === 0) {
      this.hold = YOUR_HOLD_S;
      this.g.toast('Potatisen ä din! Håll i den en stund…', YOUR_HOLD_S);
    } else this.hold = HOLD_MIN_S + this.g.random() * (HOLD_MAX_S - HOLD_MIN_S);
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
